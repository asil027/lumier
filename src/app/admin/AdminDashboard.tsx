'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  CheckCircle2,
  ClipboardList,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareHeart,
  Package,
  RefreshCw,
  Settings,
  ShoppingBag,
  Sparkles,
  Star,
  Trash2,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import type {
  Category,
  Customer,
  HomepageContent,
  OpeningHour,
  Order,
  OrderStatus,
  Product,
  Review,
  StoreSettings,
} from '@/lib/types';
import { formatDatePKT, formatPKR } from '@/lib/format';
import { notifyCatalogChanged, subscribeCatalogChanged } from '@/lib/live-sync';
import { AdminProductsPanel } from './AdminProductsPanel';
import { AdminHomepagePanel, AdminSettingsPanel } from './AdminContentSettings';

type AdminTab = 'overview' | 'products' | 'orders' | 'customers' | 'reviews' | 'homepage' | 'settings';

interface SalesPoint {
  label: string;
  dateKey: string;
  revenue: number;
  orders: number;
}

interface OverviewStats {
  totalOrders: number;
  totalRevenue: number;
  pendingOrders: number;
  unseenOrders: number;
  totalProducts: number;
  totalCustomers: number;
  pendingReviews: number;
  unseenReviews: number;
  salesSeries: SalesPoint[];
  salesSeries30: SalesPoint[];
  recentOrders: Order[];
  recentReviews: Review[];
}

const ORDER_STATUSES: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Processing',
  'Shipped',
  'Delivered',
  'Cancelled',
];

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    Pending: 'bg-[#FFF5E5] text-[#B56A00]',
    Confirmed: 'bg-[#EEF4FF] text-[#1D4ED8]',
    Processing: 'bg-[#F5EEFF] text-[#6D28D9]',
    Shipped: 'bg-[#FBF0F0] text-[#965C59]',
    Delivered: 'bg-[#E8F6EC] text-[#226636]',
    Cancelled: 'bg-[#FEF3F2] text-[#B42318]',
    approved: 'bg-[#E8F6EC] text-[#226636]',
    rejected: 'bg-[#FEF3F2] text-[#B42318]',
    pending: 'bg-[#FFF5E5] text-[#B56A00]',
  };
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
        styles[status] || 'bg-[#F4ECEC] text-[#5D4B4B]'
      }`}
    >
      {status}
    </span>
  );
}

export function AdminDashboard({
  adminUser,
  initialOverview,
  initialProducts,
  initialCategories,
  initialOrders,
  initialCustomers,
  initialReviews,
  initialHomepage,
  initialSettings,
  initialHours,
}: {
  adminUser: { id: number; name: string; email: string; role: string };
  initialOverview: OverviewStats;
  initialProducts: Product[];
  initialCategories: Category[];
  initialOrders: Order[];
  initialCustomers: Array<Customer & { orders: Order[] }>;
  initialReviews: Review[];
  initialHomepage: HomepageContent;
  initialSettings: StoreSettings;
  initialHours: OpeningHour[];
}) {
  const router = useRouter();
  const [tab, setTab] = useState<AdminTab>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const [overview, setOverview] = useState<OverviewStats>(initialOverview);
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [categories, setCategories] = useState<Category[]>(initialCategories);
  const [orders, setOrders] = useState<Order[]>(initialOrders);
  const [orderFilter, setOrderFilter] = useState<string>('All');
  const [expandedOrderId, setExpandedOrderId] = useState<number | null>(null);
  const [customers, setCustomers] = useState<Array<Customer & { orders: Order[] }>>(initialCustomers);
  const [expandedCustomerId, setExpandedCustomerId] = useState<number | null>(null);
  const [reviews, setReviews] = useState<Review[]>(initialReviews);
  const [reviewFilter, setReviewFilter] = useState<string>('all');
  const [homepage, setHomepage] = useState<HomepageContent>(initialHomepage);
  const [settings, setSettings] = useState<StoreSettings>(initialSettings);
  const [hours, setHours] = useState<OpeningHour[]>(initialHours);

  const [salesRange, setSalesRange] = useState<'7d' | '30d'>(() => {
    const has7d = initialOverview.salesSeries.some((p) => p.revenue > 0);
    const has30d = (initialOverview.salesSeries30 || []).some((p) => p.revenue > 0);
    return !has7d && has30d ? '30d' : '7d';
  });
  const [activePointIdx, setActivePointIdx] = useState<number | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [lastSyncedLabel, setLastSyncedLabel] = useState<string>('Live');
  const [confirmDeleteProd, setConfirmDeleteProd] = useState<Product | null>(null);
  const [deletingProd, setDeletingProd] = useState(false);
  const deleteDialogRef = useRef<HTMLDialogElement>(null);

  const tabRef = useRef<AdminTab>(tab);
  const countsRef = useRef({
    totalOrders: initialOverview.totalOrders,
    totalCustomers: initialOverview.totalCustomers,
    pendingReviews: initialOverview.pendingReviews,
  });

  const notify = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((prev) => (prev === msg ? null : prev)), 3200);
  }, []);

  const markSectionSeen = useCallback(async (target: 'orders' | 'reviews') => {
    setOverview((prev) => ({
      ...prev,
      unseenOrders: target === 'orders' ? 0 : prev.unseenOrders,
      unseenReviews: target === 'reviews' ? 0 : prev.unseenReviews,
    }));
    try {
      await fetch('/api/admin/overview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'mark_seen', target }),
      });
    } catch {
      // ignore transient network errors
    }
  }, []);

  const syncDashboard = useCallback(
    async (announceChanges = false) => {
      setSyncing(true);
      try {
        const res = await fetch(`/api/admin/overview?sync=1&_ts=${Date.now()}`, { cache: 'no-store' });
        if (res.status === 401) {
          router.push('/admin/login');
          return;
        }
        if (!res.ok) return;
        const data = await res.json();

        const nextUnseenOrders = tabRef.current === 'orders' ? 0 : data.unseenOrders;
        const nextUnseenReviews = tabRef.current === 'reviews' ? 0 : data.unseenReviews;

        if (tabRef.current === 'orders' && data.unseenOrders > 0) {
          markSectionSeen('orders');
        }
        if (tabRef.current === 'reviews' && data.unseenReviews > 0) {
          markSectionSeen('reviews');
        }

        setOverview({
          totalOrders: data.totalOrders,
          totalRevenue: data.totalRevenue,
          pendingOrders: data.pendingOrders,
          unseenOrders: nextUnseenOrders,
          totalProducts: data.totalProducts,
          totalCustomers: data.totalCustomers,
          pendingReviews: data.pendingReviews,
          unseenReviews: nextUnseenReviews,
          salesSeries: data.salesSeries || [],
          salesSeries30: data.salesSeries30 || [],
          recentOrders: data.recentOrders || [],
          recentReviews: data.recentReviews || [],
        });

        if (Array.isArray(data.orders)) setOrders(data.orders);
        if (Array.isArray(data.customers)) setCustomers(data.customers);
        if (Array.isArray(data.reviews)) setReviews(data.reviews);
        if (Array.isArray(data.products)) setProducts(data.products);
        if (Array.isArray(data.categories)) setCategories(data.categories);

        if (announceChanges) {
          const newOrdersCount = data.totalOrders - countsRef.current.totalOrders;
          const newCustsCount = data.totalCustomers - countsRef.current.totalCustomers;
          if (newOrdersCount > 0) {
            notify(`New order received (${data.totalOrders} total orders).`);
          } else if (newCustsCount > 0) {
            notify(`New customer added (${data.totalCustomers} total customers).`);
          }
        }

        countsRef.current = {
          totalOrders: data.totalOrders,
          totalCustomers: data.totalCustomers,
          pendingReviews: data.pendingReviews,
        };
        setLastSyncedLabel(
          new Intl.DateTimeFormat('en-PK', {
            timeZone: 'Asia/Karachi',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          }).format(new Date())
        );
      } catch {
        // ignore transient network errors
      } finally {
        setSyncing(false);
      }
    },
    [markSectionSeen, notify]
  );

  const refreshOverview = useCallback(async () => {
    await syncDashboard(false);
  }, [syncDashboard]);

  useEffect(() => {
    tabRef.current = tab;
  }, [tab]);

  useEffect(() => {
    return subscribeCatalogChanged(() => {
      syncDashboard(true);
    }, 4000);
  }, [syncDashboard]);

  const openTab = (nextTab: AdminTab) => {
    setTab(nextTab);
    tabRef.current = nextTab;
    setSidebarOpen(false);
    if (nextTab === 'orders') {
      markSectionSeen('orders');
    } else if (nextTab === 'reviews') {
      markSectionSeen('reviews');
    }
    syncDashboard(false);
  };

  const requestSnapshotDelete = (prod: Product) => {
    setConfirmDeleteProd(prod);
    deleteDialogRef.current?.showModal();
  };

  const closeSnapshotDelete = () => {
    setConfirmDeleteProd(null);
    deleteDialogRef.current?.close();
  };

  const confirmSnapshotDelete = async () => {
    if (!confirmDeleteProd) return;
    setDeletingProd(true);
    try {
      const res = await fetch(`/api/admin/products/${confirmDeleteProd.id}`, { method: 'DELETE' });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) {
        notify('Admin session expired. Please sign in again.');
        router.push('/admin/login');
        return;
      }
      if (!res.ok) {
        notify(data.error || `Could not delete ${confirmDeleteProd.name}.`);
        return;
      }
      if (Array.isArray(data.products)) {
        setProducts(data.products);
      } else {
        setProducts((prev) => prev.filter((p) => p.id !== confirmDeleteProd.id));
      }
      if (Array.isArray(data.categories)) {
        setCategories(data.categories);
      }
      await syncDashboard(false);
      notifyCatalogChanged();
      router.refresh();
      notify(`Deleted ${confirmDeleteProd.name}.`);
      closeSnapshotDelete();
    } finally {
      setDeletingProd(false);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/admin/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'logout' }),
    });
    router.push('/admin/login');
    router.refresh();
  };

  const handleOrderStatusChange = async (orderId: number, status: OrderStatus) => {
    const res = await fetch('/api/admin/orders', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId, status }),
    });
    if (res.ok) {
      const data = await res.json();
      setOrders(data.orders || []);
      await refreshOverview();
      notifyCatalogChanged();
      router.refresh();
      notify(`Order updated to ${status}.`);
    }
  };

  const handleReviewAction = async (reviewId: number, status: 'approved' | 'rejected') => {
    const res = await fetch('/api/admin/reviews', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reviewId, status }),
    });
    if (res.ok) {
      const data = await res.json();
      setReviews(data.reviews || []);
      await refreshOverview();
      notifyCatalogChanged();
      router.refresh();
      notify(`Review ${status}.`);
    }
  };

  const handleDeleteReview = async (reviewId: number) => {
    const res = await fetch(`/api/admin/reviews?id=${reviewId}`, { method: 'DELETE' });
    if (res.ok) {
      const data = await res.json();
      setReviews(data.reviews || []);
      await refreshOverview();
      notifyCatalogChanged();
      router.refresh();
      notify('Review deleted permanently.');
    }
  };

  const navItems: Array<{ id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }>; badge?: number }> = [
    { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'products', label: 'Products & Categories', icon: Package },
    { id: 'orders', label: 'Orders', icon: ClipboardList, badge: overview.unseenOrders },
    { id: 'customers', label: 'Customers', icon: Users },
    { id: 'reviews', label: 'Reviews', icon: MessageSquareHeart, badge: overview.unseenReviews },
    { id: 'homepage', label: 'Homepage CMS', icon: Sparkles },
    { id: 'settings', label: 'Store Settings', icon: Settings },
  ];

  // Build SVG Sales Chart points & bars
  const activeSeries =
    salesRange === '30d' && overview.salesSeries30?.length > 0
      ? overview.salesSeries30
      : overview.salesSeries;
  const periodRevenue = activeSeries.reduce((sum, p) => sum + p.revenue, 0);
  const periodOrders = activeSeries.reduce((sum, p) => sum + p.orders, 0);
  const maxRaw = Math.max(0, ...activeSeries.map((p) => p.revenue));
  const maxRev = maxRaw > 0 ? Math.ceil(maxRaw / 500) * 500 : 1000;
  const chartW = 580;
  const chartH = 175;
  const padLeft = 64;
  const padRight = 18;
  const padTop = 18;
  const padBottom = 14;
  const plotW = chartW - padLeft - padRight;
  const plotH = chartH - padTop - padBottom;

  const points = activeSeries.map((pt, idx) => {
    const x =
      activeSeries.length <= 1
        ? padLeft + plotW / 2
        : padLeft + (idx / (activeSeries.length - 1)) * plotW;
    const y = padTop + plotH - (pt.revenue / maxRev) * plotH;
    return { ...pt, x, y, idx };
  });
  const barWidth = Math.max(4, Math.min(26, Math.floor((plotW / Math.max(1, activeSeries.length)) * 0.48)));
  const polylinePts = points.map((p) => `${p.x},${p.y}`).join(' ');
  const areaPath =
    points.length > 0
      ? `M ${points[0].x},${padTop + plotH} L ${points.map((p) => `${p.x},${p.y}`).join(' L ')} L ${points[points.length - 1].x},${padTop + plotH} Z`
      : '';
  const activePoint =
    activePointIdx !== null && points[activePointIdx] ? points[activePointIdx] : null;

  const filteredOrders =
    orderFilter === 'All' ? orders : orders.filter((o) => o.status === orderFilter);
  const filteredReviews =
    reviewFilter === 'all' ? reviews : reviews.filter((r) => r.status === reviewFilter);

  const sym = settings.currency_symbol;

  return (
    <div className="flex min-h-dvh bg-[#FFF9F5] text-[#292020]">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/45 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Dark Espresso Sidebar matching reference */}
      <aside
        aria-label="Admin Navigation"
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-[#292020] text-[#FFF9F5] transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between border-b border-[#3D2F2F] px-6 py-5">
          <div>
            <p className="font-serif-luxury text-xl font-semibold tracking-[0.16em] text-white">
              {settings.store_name.replace(/makeup/i, '').trim() || 'LUMIÈRE'}
            </p>
            <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-[#E9B7B8]">
              ADMIN STUDIO
            </p>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
            className="rounded-full p-1.5 text-[#E9B7B8] hover:bg-[#3D2F2F] lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {navItems.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => openTab(item.id)}
                className={`flex w-full items-center justify-between rounded-xl px-4 py-3 text-left text-sm font-medium transition ${
                  active
                    ? 'bg-[#B77B78] text-white shadow-sm'
                    : 'text-[#E4D3D3] hover:bg-[#3A2D2D] hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3">
                  <item.icon className="h-4 w-4" aria-hidden="true" />
                  <span>{item.label}</span>
                </span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="rounded-full bg-[#E9B7B8] px-2 py-0.5 text-[11px] font-bold text-[#292020]">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-[#3D2F2F] p-4 space-y-2">
          <Link
            href="/"
            target="_blank"
            className="flex w-full items-center justify-between rounded-xl border border-[#4E3C3C] px-4 py-2.5 text-xs font-semibold text-[#F4D5D5] hover:bg-[#3A2D2D]"
          >
            <span>View Live Storefront</span>
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-2.5 rounded-xl px-4 py-2.5 text-xs font-semibold text-[#E9B7B8] hover:bg-[#3A2D2D]"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-[#F1DFDF] bg-white/95 px-3 py-3 backdrop-blur sm:gap-4 sm:px-8 sm:py-3.5">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open admin menu"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#EEDBDB] lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate font-serif-luxury text-xl font-semibold text-[#292020] sm:text-2xl">
                {navItems.find((n) => n.id === tab)?.label}
              </h1>
              <p className="truncate text-[11px] text-[#6B5757] sm:text-xs">
                Welcome back, {adminUser.name}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
            <button
              type="button"
              onClick={() => syncDashboard(false)}
              aria-label="Refresh dashboard data"
              className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#EEDBDB] bg-[#FFF9F5] px-3 text-xs font-semibold text-[#5D4B4B] transition hover:border-[#B77B78] hover:bg-[#FBF0F0]"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} aria-hidden="true" />
              <span className="hidden sm:inline">{lastSyncedLabel}</span>
            </button>
            <span className="hidden rounded-full bg-[#FBF0F0] px-3.5 py-1.5 text-xs font-semibold text-[#965C59] md:inline-block">
              {adminUser.email}
            </span>
          </div>
        </header>

        <main className="flex-1 p-3.5 sm:p-6 lg:p-8">
          {/* A. OVERVIEW */}
          {tab === 'overview' && (
            <div className="space-y-5 sm:space-y-6">
              {/* Top KPI Cards */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-5">
                {[
                  { label: 'Total Orders', value: String(overview.totalOrders), icon: ShoppingBag, spanMobile: false },
                  { label: 'Pending Orders', value: String(overview.pendingOrders), icon: ClipboardList, spanMobile: false },
                  { label: 'Total Revenue', value: formatPKR(overview.totalRevenue, sym), icon: Sparkles, spanMobile: true },
                  { label: 'Total Products', value: String(overview.totalProducts), icon: Package, spanMobile: false },
                  { label: 'Total Customers', value: String(overview.totalCustomers), icon: Users, spanMobile: false },
                ].map((kpi) => (
                  <div
                    key={kpi.label}
                    className={`rounded-2xl border border-[#F1DFDF] bg-gradient-to-br from-white to-[#FBF0F0] p-3.5 shadow-xs sm:p-5 ${
                      kpi.spanMobile ? 'col-span-2 sm:col-span-1' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6B5757] sm:text-xs">
                        {kpi.label}
                      </span>
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F4D5D5] text-[#292020] sm:h-9 sm:w-9">
                        <kpi.icon className="h-4 w-4" aria-hidden="true" />
                      </div>
                    </div>
                    <p className="mt-2 font-serif-luxury text-2xl font-semibold text-[#292020] sm:mt-3 sm:text-3xl">
                      {kpi.value}
                    </p>
                  </div>
                ))}
              </div>

              {/* Sales Analytics & Recent Orders */}
              <div className="grid gap-5 sm:gap-6 lg:grid-cols-12">
                <section
                  aria-labelledby="sales-chart-title"
                  className="rounded-2xl border border-[#F1DFDF] bg-white p-4 shadow-xs sm:p-6 lg:col-span-7"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 id="sales-chart-title" className="font-serif-luxury text-xl font-semibold">
                        Sales Overview ({salesRange === '7d' ? 'Last 7 Days' : 'Last 30 Days'})
                      </h2>
                      <p className="text-xs text-[#6B5757]">
                        {activePoint ? (
                          <span>
                            <strong>{activePoint.dateKey}</strong>: {formatPKR(activePoint.revenue, sym)} ({activePoint.orders}{' '}
                            {activePoint.orders === 1 ? 'order' : 'orders'})
                          </span>
                        ) : (
                          <span>
                            Period Total: <strong>{formatPKR(periodRevenue, sym)}</strong> • {periodOrders}{' '}
                            {periodOrders === 1 ? 'order' : 'orders'} ({settings.currency_code})
                          </span>
                        )}
                      </p>
                    </div>

                    <div className="inline-flex rounded-full border border-[#EEDBDB] bg-[#FFF9F5] p-0.5 text-xs font-semibold">
                      <button
                        type="button"
                        onClick={() => {
                          setSalesRange('7d');
                          setActivePointIdx(null);
                        }}
                        className={`rounded-full px-3 py-1 transition ${
                          salesRange === '7d' ? 'bg-[#292020] text-white' : 'text-[#6B5757] hover:text-[#292020]'
                        }`}
                      >
                        7 Days
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSalesRange('30d');
                          setActivePointIdx(null);
                        }}
                        className={`rounded-full px-3 py-1 transition ${
                          salesRange === '30d' ? 'bg-[#292020] text-white' : 'text-[#6B5757] hover:text-[#292020]'
                        }`}
                      >
                        30 Days
                      </button>
                    </div>
                  </div>

                  <div className="mt-4">
                    <svg
                      role="img"
                      aria-label={`${salesRange === '7d' ? '7-day' : '30-day'} sales revenue chart`}
                      viewBox={`0 0 ${chartW} ${chartH + 26}`}
                      className="h-auto w-full"
                      onMouseLeave={() => setActivePointIdx(null)}
                    >
                      <defs>
                        <linearGradient id="salesFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#E9B7B8" stopOpacity="0.55" />
                          <stop offset="100%" stopColor="#FFF9F5" stopOpacity="0" />
                        </linearGradient>
                      </defs>

                      {/* Y-axis gridlines & labels */}
                      {[0, 0.5, 1].map((ratio) => {
                        const yVal = padTop + plotH - ratio * plotH;
                        const revVal = Math.round(maxRev * ratio);
                        return (
                          <g key={ratio}>
                            <line
                              x1={padLeft}
                              y1={yVal}
                              x2={chartW - padRight}
                              y2={yVal}
                              stroke="#F1DFDF"
                              strokeDasharray={ratio === 0 ? undefined : '4 4'}
                            />
                            <text
                              x={padLeft - 8}
                              y={yVal + 4}
                              textAnchor="end"
                              fontSize="10"
                              fill="#8D7878"
                            >
                              {formatPKR(revVal, sym)}
                            </text>
                          </g>
                        );
                      })}

                      {/* Daily bars */}
                      {points.map((pt) => {
                        const barH = (pt.revenue / maxRev) * plotH;
                        return (
                          <rect
                            key={`bar-${pt.dateKey}`}
                            x={pt.x - barWidth / 2}
                            y={padTop + plotH - barH}
                            width={barWidth}
                            height={Math.max(0, barH)}
                            rx={3}
                            fill={pt.idx === activePointIdx ? '#965C59' : '#F4D5D5'}
                            opacity={0.75}
                          />
                        );
                      })}

                      {areaPath && <path d={areaPath} fill="url(#salesFill)" />}
                      {polylinePts && (
                        <polyline
                          fill="none"
                          stroke="#B77B78"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          points={polylinePts}
                        />
                      )}

                      {points.map((pt) => {
                        const showLabel =
                          salesRange === '7d' ||
                          pt.idx % 5 === 0 ||
                          pt.idx === points.length - 1;
                        return (
                          <g
                            key={pt.dateKey}
                            tabIndex={0}
                            role="button"
                            aria-label={`${pt.dateKey}: ${formatPKR(pt.revenue, sym)}, ${pt.orders} orders`}
                            onMouseEnter={() => setActivePointIdx(pt.idx)}
                            onClick={() => setActivePointIdx((cur) => (cur === pt.idx ? null : pt.idx))}
                            onFocus={() => setActivePointIdx(pt.idx)}
                            onBlur={() => setActivePointIdx(null)}
                            className="cursor-pointer outline-none"
                          >
                            <circle cx={pt.x} cy={pt.y} r="10" fill="transparent" />
                            <circle
                              cx={pt.x}
                              cy={pt.y}
                              r={pt.idx === activePointIdx ? 5.5 : 3.5}
                              fill={pt.revenue > 0 ? '#292020' : '#B77B78'}
                              stroke="#FFF9F5"
                              strokeWidth="2"
                            />
                            {showLabel && (
                              <text
                                x={pt.x}
                                y={chartH + 14}
                                textAnchor="middle"
                                fontSize="10.5"
                                fill="#6B5757"
                              >
                                {pt.label}
                              </text>
                            )}
                          </g>
                        );
                      })}
                    </svg>

                    <table className="visually-hidden">
                      <caption>Daily sales breakdown</caption>
                      <thead>
                        <tr>
                          <th scope="col">Date</th>
                          <th scope="col">Orders</th>
                          <th scope="col">Revenue</th>
                        </tr>
                      </thead>
                      <tbody>
                        {activeSeries.map((pt) => (
                          <tr key={pt.dateKey}>
                            <td>{pt.dateKey}</td>
                            <td>{pt.orders}</td>
                            <td>{formatPKR(pt.revenue, sym)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>

                <section
                  aria-labelledby="recent-orders-title"
                  className="rounded-2xl border border-[#F1DFDF] bg-white p-4 shadow-xs sm:p-6 lg:col-span-5"
                >
                  <div className="flex items-center justify-between">
                    <h2 id="recent-orders-title" className="font-serif-luxury text-xl font-semibold">
                      Recent Orders
                    </h2>
                    <button
                      type="button"
                      onClick={() => openTab('orders')}
                      className="text-xs font-semibold text-[#965C59] hover:underline"
                    >
                      View All →
                    </button>
                  </div>
                  <ul className="mt-4 divide-y divide-[#F5E7E7]">
                    {overview.recentOrders.map((o) => (
                      <li key={o.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                        <div>
                          <p className="font-semibold text-[#292020]">{o.order_number}</p>
                          <p className="text-xs text-[#6B5757]">{o.customer_name}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold">{formatPKR(o.total_pkr, sym)}</p>
                          <StatusBadge status={o.status} />
                        </div>
                      </li>
                    ))}
                  </ul>
                </section>
              </div>

              {/* Quick Products & Reviews Preview */}
              <div className="grid gap-5 sm:gap-6 lg:grid-cols-12">
                <div className="rounded-2xl border border-[#F1DFDF] bg-white p-4 shadow-xs sm:p-6 lg:col-span-7">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-serif-luxury text-xl font-semibold">
                      Catalog Snapshot ({products.length} products)
                    </h2>
                    <button
                      type="button"
                      onClick={() => openTab('products')}
                      className="btn-luxury-rose !min-h-[36px] !px-4 !text-xs"
                    >
                      Manage Products
                    </button>
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 md:grid-cols-4">
                    {products.map((p) => (
                      <div
                        key={p.id}
                        className="group relative rounded-xl border border-[#F5E7E7] bg-[#FFF9F5] p-2 text-center sm:p-2.5"
                      >
                        <button
                          type="button"
                          onClick={() => requestSnapshotDelete(p)}
                          aria-label={`Delete ${p.name}`}
                          title={`Delete ${p.name}`}
                          className="absolute right-1.5 top-1.5 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-white/95 text-[#B42318] shadow-xs transition hover:bg-[#FEF3F2]"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <img
                          src={p.images[0]?.image_url || '/images/products/foundation.jpg'}
                          alt={p.name}
                          className="mx-auto aspect-square w-full rounded-lg object-cover"
                        />
                        <p className="mt-2 truncate text-xs font-semibold">{p.name}</p>
                        <p className="text-xs text-[#965C59]">{formatPKR(p.discount_price_pkr ?? p.price_pkr, sym)}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-2xl border border-[#F1DFDF] bg-white p-4 shadow-xs sm:p-6 lg:col-span-5">
                  <div className="flex items-center justify-between">
                    <h2 className="font-serif-luxury text-xl font-semibold">
                      Customer Reviews ({overview.pendingReviews} pending)
                    </h2>
                    <button
                      type="button"
                      onClick={() => openTab('reviews')}
                      className="text-xs font-semibold text-[#965C59] hover:underline"
                    >
                      Moderate →
                    </button>
                  </div>
                  <ul className="mt-4 space-y-3">
                    {overview.recentReviews.slice(0, 3).map((r) => (
                      <li key={r.id} className="rounded-xl border border-[#F5E7E7] bg-[#FFF9F5] p-3 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-[#292020]">{r.customer_name}</span>
                          <StatusBadge status={r.status} />
                        </div>
                        <p className="mt-1 line-clamp-2 text-[#5D4B4B]">{r.comment}</p>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* B. PRODUCTS & CATEGORIES */}
          {tab === 'products' && (
            <AdminProductsPanel
              products={products}
              categories={categories}
              currencySymbol={sym}
              onProductsChange={(next, nextCategories) => {
                setProducts(next);
                if (nextCategories) setCategories(nextCategories);
                refreshOverview();
              }}
              onCategoriesChange={setCategories}
              notify={notify}
            />
          )}

          {/* C. ORDERS */}
          {tab === 'orders' && (
            <div className="space-y-5">
              <div className="no-scrollbar flex flex-nowrap gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
                {['All', ...ORDER_STATUSES].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setOrderFilter(st)}
                    className={`shrink-0 whitespace-nowrap rounded-full px-4 py-2 text-xs font-semibold transition ${
                      orderFilter === st
                        ? 'bg-[#292020] text-white'
                        : 'border border-[#EEDBDB] bg-white text-[#292020] hover:border-[#B77B78]'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>

              <div className="table-wrapper" tabIndex={0} role="region" aria-label="Orders management">
                <table className="responsive-admin-table">
                  <caption className="visually-hidden">Store orders management</caption>
                  <thead>
                    <tr>
                      <th scope="col">Order</th>
                      <th scope="col">Customer</th>
                      <th scope="col">Payment</th>
                      <th scope="col">Total</th>
                      <th scope="col">Status</th>
                      <th scope="col">Details</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredOrders.map((order) => (
                      <React.Fragment key={order.id}>
                        <tr>
                          <th scope="row" data-label="Order">
                            <div>
                              <p className="font-bold text-[#292020]">{order.order_number}</p>
                              <p className="text-xs text-[#6B5757]">{formatDatePKT(order.created_at)}</p>
                            </div>
                          </th>
                          <td data-label="Customer">
                            <div>
                              <p className="font-semibold">{order.customer_name}</p>
                              <p className="text-xs text-[#6B5757]">
                                {order.city} • {order.customer_phone}
                              </p>
                            </div>
                          </td>
                          <td data-label="Payment" className="text-xs">
                            {order.payment_method === 'cod' ? 'Cash on Delivery' : order.payment_method}
                          </td>
                          <td data-label="Total" className="font-bold">
                            {formatPKR(order.total_pkr, sym)}
                          </td>
                          <td data-label="Status">
                            <select
                              aria-label={`Update status for ${order.order_number}`}
                              value={order.status}
                              onChange={(e) =>
                                handleOrderStatusChange(order.id, e.target.value as OrderStatus)
                              }
                              className="luxury-select !min-h-[38px] !w-auto !py-1 !text-xs"
                            >
                              {ORDER_STATUSES.map((st) => (
                                <option key={st} value={st}>
                                  {st}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td data-label="Details">
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedOrderId((cur) => (cur === order.id ? null : order.id))
                              }
                              className="rounded-full border border-[#EEDBDB] px-3 py-1.5 text-xs font-semibold hover:bg-[#FBF0F0]"
                            >
                              {expandedOrderId === order.id ? 'Hide Items' : 'View Order'}
                            </button>
                          </td>
                        </tr>
                        {expandedOrderId === order.id && (
                          <tr>
                            <td colSpan={6} className="bg-[#FFF9F5] !p-5">
                              <div className="grid gap-4 md:grid-cols-2">
                                <div className="text-xs">
                                  <p className="font-bold uppercase tracking-wider text-[#965C59]">
                                    Shipping Address
                                  </p>
                                  <p className="mt-1 font-medium text-[#292020]">
                                    {order.shipping_address}, {order.city} {order.postal_code}
                                  </p>
                                  <p className="mt-1 text-[#6B5757]">
                                    Email: {order.customer_email} • Phone: {order.customer_phone}
                                  </p>
                                  {order.notes && (
                                    <p className="mt-1 text-[#6B5757]">Notes: {order.notes}</p>
                                  )}
                                </div>
                                <div>
                                  <p className="text-xs font-bold uppercase tracking-wider text-[#965C59]">
                                    Ordered Products
                                  </p>
                                  <ul className="mt-1.5 space-y-1 text-xs">
                                    {(order.items || []).map((it) => (
                                      <li key={it.id} className="flex justify-between">
                                        <span>
                                          {it.product_name}
                                          {it.shade_name ? ` (${it.shade_name})` : ''} × {it.quantity}
                                        </span>
                                        <span className="font-semibold">
                                          {formatPKR(it.line_total_pkr, sym)}
                                        </span>
                                      </li>
                                    ))}
                                  </ul>
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* D. CUSTOMERS */}
          {tab === 'customers' && (
            <div className="space-y-4">
              {customers.map((c) => (
                <div key={c.id} className="rounded-2xl border border-[#EEDBDB] bg-white p-5 shadow-xs">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <h2 className="font-serif-luxury text-xl font-semibold text-[#292020]">
                        {c.full_name}
                        {c.is_guest === 1 && (
                          <span className="ml-2 inline-flex rounded-full bg-[#FBF0F0] px-2.5 py-0.5 font-sans text-[11px] font-semibold text-[#965C59]">
                            Checkout Customer
                          </span>
                        )}
                      </h2>
                      <p className="text-xs text-[#6B5757]">
                        {c.email} • {c.phone || 'No phone'} • {c.default_city || 'Pakistan'}
                      </p>
                    </div>
                    <div className="flex items-center gap-4 text-sm">
                      <div className="text-right">
                        <p className="font-bold text-[#292020]">
                          {formatPKR(c.total_spent_pkr || 0, sym)}
                        </p>
                        <p className="text-xs text-[#6B5757]">{c.order_count || 0} order(s)</p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedCustomerId((cur) => (cur === c.id ? null : c.id))
                        }
                        className="rounded-full border border-[#EEDBDB] px-3.5 py-1.5 text-xs font-semibold hover:bg-[#FBF0F0]"
                      >
                        {expandedCustomerId === c.id ? 'Hide History' : 'Order History'}
                      </button>
                    </div>
                  </div>

                  {expandedCustomerId === c.id && (
                    <div className="mt-4 border-t border-[#F5E7E7] pt-3">
                      {c.orders.length === 0 ? (
                        <p className="text-xs text-[#6B5757]">No orders placed yet.</p>
                      ) : (
                        <ul className="space-y-2 text-xs">
                          {c.orders.map((o) => (
                            <li
                              key={o.id}
                              className="flex flex-wrap items-center justify-between rounded-xl bg-[#FFF9F5] px-3.5 py-2.5"
                            >
                              <span>
                                <strong>{o.order_number}</strong> • {formatDatePKT(o.created_at)}
                              </span>
                              <span className="flex items-center gap-3">
                                <StatusBadge status={o.status} />
                                <strong>{formatPKR(o.total_pkr, sym)}</strong>
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* E. REVIEWS MODERATION */}
          {tab === 'reviews' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap gap-2">
                  {(['all', 'pending', 'approved', 'rejected'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setReviewFilter(st)}
                      className={`rounded-full px-4 py-2 text-xs font-semibold capitalize transition ${
                        reviewFilter === st
                          ? 'bg-[#292020] text-white'
                          : 'border border-[#EEDBDB] bg-white text-[#292020]'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
                <p className="text-xs text-[#6B5757]">
                  Reviews stay hidden from the homepage; approved reviews appear on product pages only if enabled in Store Settings.
                </p>
              </div>

              {filteredReviews.length === 0 ? (
                <div className="rounded-2xl border border-[#EEDBDB] bg-white p-10 text-center text-sm text-[#6B5757]">
                  No reviews in this filter.
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  {filteredReviews.map((r) => (
                    <article
                      key={r.id}
                      className="flex flex-col justify-between rounded-2xl border border-[#EEDBDB] bg-white p-5 shadow-xs"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="font-semibold text-[#292020]">{r.customer_name}</p>
                            <p className="text-xs text-[#965C59]">{r.product_name}</p>
                          </div>
                          <StatusBadge status={r.status} />
                        </div>
                        <div className="mt-2 flex items-center gap-1 text-[#D99B52]">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <Star
                              key={s}
                              className={`h-4 w-4 ${s <= r.rating ? 'fill-[#D99B52]' : 'text-[#E5D3D3]'}`}
                              aria-hidden="true"
                            />
                          ))}
                          <span className="ml-2 text-xs text-[#8D7878]">
                            {formatDatePKT(r.created_at)}
                          </span>
                        </div>
                        {r.title && (
                          <h3 className="mt-2 text-sm font-semibold text-[#292020]">{r.title}</h3>
                        )}
                        <p className="mt-1 text-sm text-[#4E3E3E]">{r.comment}</p>
                      </div>

                      <div className="mt-4 flex flex-wrap gap-2 border-t border-[#F5E7E7] pt-3">
                        <button
                          type="button"
                          onClick={() => handleReviewAction(r.id, 'approved')}
                          className="inline-flex items-center gap-1 rounded-full bg-[#E8F6EC] px-3 py-1.5 text-xs font-semibold text-[#226636] hover:bg-[#D4EEDB]"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => handleReviewAction(r.id, 'rejected')}
                          className="inline-flex items-center gap-1 rounded-full bg-[#FFF5E5] px-3 py-1.5 text-xs font-semibold text-[#B56A00] hover:bg-[#FFE8C7]"
                        >
                          <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          Reject
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteReview(r.id)}
                          className="ml-auto inline-flex items-center gap-1 rounded-full bg-[#FEF3F2] px-3 py-1.5 text-xs font-semibold text-[#B42318] hover:bg-[#FDE2E0]"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Delete
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* F. HOMEPAGE CMS */}
          {tab === 'homepage' && (
            <AdminHomepagePanel
              initialHomepage={homepage}
              onUpdated={setHomepage}
              notify={notify}
            />
          )}

          {/* G. STORE SETTINGS & OPENING HOURS */}
          {tab === 'settings' && (
            <AdminSettingsPanel
              initialSettings={settings}
              initialHours={hours}
              onUpdated={(s, h) => {
                setSettings(s);
                setHours(h);
              }}
              notify={notify}
            />
          )}
        </main>
      </div>

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 rounded-full border border-[#E9B7B8] bg-[#292020] px-5 py-3 text-sm font-medium text-[#FFF9F5] shadow-xl"
        >
          {toast}
        </div>
      )}

      {/* Quick Delete Confirmation Modal from Dashboard Catalog Snapshot */}
      <dialog
        ref={deleteDialogRef}
        aria-labelledby="snapshot-del-title"
        closedby="any"
        onClose={() => setConfirmDeleteProd(null)}
        className="w-full max-w-md"
      >
        {confirmDeleteProd && (
          <div className="p-6">
            <h1 id="snapshot-del-title" className="font-serif-luxury text-2xl font-semibold text-[#292020]">
              Delete Product?
            </h1>
            <p className="mt-2 text-sm text-[#5D4B4B]">
              Permanently delete <strong>{confirmDeleteProd.name}</strong> from the store, admin dashboard, and website homepage?
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                autoFocus
                onClick={closeSnapshotDelete}
                className="rounded-full border border-[#DFC4C3] px-5 py-2.5 text-sm font-semibold text-[#292020] hover:bg-[#FBF0F0]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletingProd}
                onClick={confirmSnapshotDelete}
                className="rounded-full bg-[#B42318] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#912018] disabled:opacity-60"
              >
                {deletingProd ? 'Deleting...' : 'Delete Permanently'}
              </button>
            </div>
          </div>
        )}
      </dialog>
    </div>
  );
}
