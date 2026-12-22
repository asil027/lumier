'use client';

import React, { useState } from 'react';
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
  totalProducts: number;
  totalCustomers: number;
  pendingReviews: number;
  salesSeries: SalesPoint[];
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
  const [customers] = useState(initialCustomers);
  const [expandedCustomerId, setExpandedCustomerId] = useState<number | null>(null);
  const [reviews, setReviews] = useState<Review[]>(initialReviews);
  const [reviewFilter, setReviewFilter] = useState<string>('all');
  const [homepage, setHomepage] = useState<HomepageContent>(initialHomepage);
  const [settings, setSettings] = useState<StoreSettings>(initialSettings);
  const [hours, setHours] = useState<OpeningHour[]>(initialHours);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((prev) => (prev === msg ? null : prev)), 3200);
  };

  const refreshOverview = async () => {
    const res = await fetch('/api/admin/overview', { cache: 'no-store' });
    if (res.ok) setOverview(await res.json());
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
      notify(`Review ${status}.`);
    }
  };

  const handleDeleteReview = async (reviewId: number) => {
    const res = await fetch(`/api/admin/reviews?id=${reviewId}`, { method: 'DELETE' });
    if (res.ok) {
      const data = await res.json();
      setReviews(data.reviews || []);
      await refreshOverview();
      notify('Review deleted permanently.');
    }
  };

  const navItems: Array<{ id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }>; badge?: number }> = [
    { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'products', label: 'Products & Categories', icon: Package },
    { id: 'orders', label: 'Orders', icon: ClipboardList, badge: overview.pendingOrders },
    { id: 'customers', label: 'Customers', icon: Users },
    { id: 'reviews', label: 'Reviews', icon: MessageSquareHeart, badge: overview.pendingReviews },
    { id: 'homepage', label: 'Homepage CMS', icon: Sparkles },
    { id: 'settings', label: 'Store Settings', icon: Settings },
  ];

  // Build SVG Sales Chart polyline points
  const maxRev = Math.max(1000, ...overview.salesSeries.map((p) => p.revenue));
  const chartW = 540;
  const chartH = 160;
  const padX = 24;
  const padY = 18;
  const points = overview.salesSeries.map((pt, idx) => {
    const x =
      padX +
      (idx / Math.max(1, overview.salesSeries.length - 1)) * (chartW - padX * 2);
    const y = chartH - padY - (pt.revenue / maxRev) * (chartH - padY * 2);
    return { ...pt, x, y };
  });
  const polylinePts = points.map((p) => `${p.x},${p.y}`).join(' ');
  const areaPath =
    points.length > 0
      ? `M ${points[0].x},${chartH - padY} L ${points.map((p) => `${p.x},${p.y}`).join(' L ')} L ${points[points.length - 1].x},${chartH - padY} Z`
      : '';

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
                onClick={() => {
                  setTab(item.id);
                  setSidebarOpen(false);
                }}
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
        <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-[#F1DFDF] bg-white/95 px-4 py-3.5 backdrop-blur sm:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open admin menu"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-[#EEDBDB] lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <h1 className="font-serif-luxury text-2xl font-semibold text-[#292020]">
                {navItems.find((n) => n.id === tab)?.label}
              </h1>
              <p className="text-xs text-[#6B5757]">
                Welcome back, {adminUser.name}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden rounded-full bg-[#FBF0F0] px-3.5 py-1.5 text-xs font-semibold text-[#965C59] sm:inline-block">
              {adminUser.email}
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8">
          {/* A. OVERVIEW */}
          {tab === 'overview' && (
            <div className="space-y-6">
              {/* Top KPI Cards */}
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
                {[
                  { label: 'Total Orders', value: String(overview.totalOrders), icon: ShoppingBag },
                  { label: 'Total Revenue', value: formatPKR(overview.totalRevenue, sym), icon: Sparkles },
                  { label: 'Pending Orders', value: String(overview.pendingOrders), icon: ClipboardList },
                  { label: 'Total Products', value: String(overview.totalProducts), icon: Package },
                  { label: 'Total Customers', value: String(overview.totalCustomers), icon: Users },
                ].map((kpi) => (
                  <div
                    key={kpi.label}
                    className="rounded-2xl border border-[#F1DFDF] bg-gradient-to-br from-white to-[#FBF0F0] p-5 shadow-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold uppercase tracking-wider text-[#6B5757]">
                        {kpi.label}
                      </span>
                      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F4D5D5] text-[#292020]">
                        <kpi.icon className="h-4 w-4" aria-hidden="true" />
                      </div>
                    </div>
                    <p className="mt-3 font-serif-luxury text-3xl font-semibold text-[#292020]">
                      {kpi.value}
                    </p>
                  </div>
                ))}
              </div>

              {/* Sales Analytics & Recent Orders */}
              <div className="grid gap-6 lg:grid-cols-12">
                <section
                  aria-labelledby="sales-chart-title"
                  className="rounded-2xl border border-[#F1DFDF] bg-white p-6 shadow-xs lg:col-span-7"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 id="sales-chart-title" className="font-serif-luxury text-xl font-semibold">
                        Sales Overview (Last 7 Days)
                      </h2>
                      <p className="text-xs text-[#6B5757]">Daily revenue in {settings.currency_code}</p>
                    </div>
                  </div>

                  <div className="mt-4 overflow-x-auto">
                    <svg
                      role="img"
                      aria-label="7-day sales revenue chart"
                      viewBox={`0 0 ${chartW} ${chartH + 26}`}
                      className="w-full min-w-[420px]"
                    >
                      <defs>
                        <linearGradient id="salesFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#E9B7B8" stopOpacity="0.55" />
                          <stop offset="100%" stopColor="#FFF9F5" stopOpacity="0" />
                        </linearGradient>
                      </defs>
                      {areaPath && <path d={areaPath} fill="url(#salesFill)" />}
                      {polylinePts && (
                        <polyline
                          fill="none"
                          stroke="#B77B78"
                          strokeWidth="3"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          points={polylinePts}
                        />
                      )}
                      {points.map((pt) => (
                        <g key={pt.dateKey}>
                          <circle cx={pt.x} cy={pt.y} r="4.5" fill="#292020" stroke="#FFF9F5" strokeWidth="2" />
                          <text
                            x={pt.x}
                            y={chartH + 14}
                            textAnchor="middle"
                            fontSize="11"
                            fill="#6B5757"
                          >
                            {pt.label}
                          </text>
                        </g>
                      ))}
                    </svg>
                  </div>
                </section>

                <section
                  aria-labelledby="recent-orders-title"
                  className="rounded-2xl border border-[#F1DFDF] bg-white p-6 shadow-xs lg:col-span-5"
                >
                  <div className="flex items-center justify-between">
                    <h2 id="recent-orders-title" className="font-serif-luxury text-xl font-semibold">
                      Recent Orders
                    </h2>
                    <button
                      type="button"
                      onClick={() => setTab('orders')}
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
              <div className="grid gap-6 lg:grid-cols-12">
                <div className="rounded-2xl border border-[#F1DFDF] bg-white p-6 shadow-xs lg:col-span-7">
                  <div className="flex items-center justify-between">
                    <h2 className="font-serif-luxury text-xl font-semibold">Catalog Snapshot</h2>
                    <button
                      type="button"
                      onClick={() => setTab('products')}
                      className="btn-luxury-rose !min-h-[36px] !px-4 !text-xs"
                    >
                      Manage Products
                    </button>
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {products.slice(0, 4).map((p) => (
                      <div key={p.id} className="rounded-xl border border-[#F5E7E7] bg-[#FFF9F5] p-2.5 text-center">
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

                <div className="rounded-2xl border border-[#F1DFDF] bg-white p-6 shadow-xs lg:col-span-5">
                  <div className="flex items-center justify-between">
                    <h2 className="font-serif-luxury text-xl font-semibold">
                      Customer Reviews ({overview.pendingReviews} pending)
                    </h2>
                    <button
                      type="button"
                      onClick={() => setTab('reviews')}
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
              onProductsChange={(next) => {
                setProducts(next);
                refreshOverview();
              }}
              onCategoriesChange={setCategories}
              notify={notify}
            />
          )}

          {/* C. ORDERS */}
          {tab === 'orders' && (
            <div className="space-y-5">
              <div className="flex flex-wrap gap-2">
                {['All', ...ORDER_STATUSES].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setOrderFilter(st)}
                    className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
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
    </div>
  );
}
