'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Eye, EyeOff, LogOut, Package, User } from 'lucide-react';
import type { Order, StoreSettings } from '@/lib/types';
import { formatDatePKT, formatPKR } from '@/lib/format';
import { notifyCatalogChanged } from '@/lib/live-sync';
import { useStore } from '@/components/StoreContext';

interface CustomerProfile {
  id: number;
  full_name: string;
  email: string;
  phone: string;
  default_address: string;
  default_city: string;
}

export function AccountClient({ settings }: { settings: StoreSettings }) {
  const { refreshCart, refreshWishlist, showToast } = useStore();
  const [loading, setLoading] = useState(true);
  const [customer, setCustomer] = useState<CustomerProfile | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const loadAccount = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/auth', { cache: 'no-store' });
      const data = await res.json();
      setCustomer(data.customer || null);
      setOrders(data.orders || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAccount();
  }, [loadAccount]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: mode,
          fullName,
          email,
          phone,
          password,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Authentication failed.');
        setSubmitting(false);
        return;
      }
      await loadAccount();
      await refreshCart();
      await refreshWishlist();
      notifyCatalogChanged();
      showToast(mode === 'register' ? 'Welcome to Lumière Makeup!' : 'Signed in successfully.');
    } catch {
      setError('Network error.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'logout' }),
    });
    setCustomer(null);
    setOrders([]);
    await refreshCart();
    await refreshWishlist();
    showToast('Signed out.');
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center text-sm text-[#6B5757]">
        Loading your account...
      </div>
    );
  }

  if (!customer) {
    return (
      <div className="mx-auto max-w-md px-4 py-14 sm:px-6">
        <div className="rounded-2xl border border-[#F1DFDF] bg-white p-8 shadow-sm">
          <div className="text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#FBF0F0] text-[#965C59]">
              <User className="h-6 w-6" aria-hidden="true" />
            </div>
            <h1 className="mt-3 font-serif-luxury text-3xl font-semibold text-[#292020]">
              {mode === 'login' ? 'Welcome Back' : 'Create Beauty Account'}
            </h1>
            <p className="mt-1 text-xs text-[#6B5757]">
              Track your orders, save shades, and enjoy faster checkout.
            </p>
          </div>

          <div className="mt-6 grid grid-cols-2 rounded-full border border-[#EEDBDB] bg-[#FFF9F5] p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`rounded-full py-2 transition ${
                mode === 'login' ? 'bg-[#292020] text-white' : 'text-[#6B5757]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`rounded-full py-2 transition ${
                mode === 'register' ? 'bg-[#292020] text-white' : 'text-[#6B5757]'
              }`}
            >
              Create Account
            </button>
          </div>

          {error && (
            <div role="alert" className="mt-4 rounded-xl border border-[#FDA29B] bg-[#FEF3F2] px-3.5 py-2.5 text-xs text-[#B42318]">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} autoComplete="off" className="mt-5 space-y-4">
            {mode === 'register' && (
              <>
                <div>
                  <label htmlFor="acc-name" className="mb-1 block text-xs font-semibold text-[#5D4B4B]">
                    Full Name *
                  </label>
                  <input
                    id="acc-name"
                    name="customer_full_name"
                    type="text"
                    required
                    autoComplete="section-customer name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="luxury-input"
                  />
                </div>
                <div>
                  <label htmlFor="acc-phone" className="mb-1 block text-xs font-semibold text-[#5D4B4B]">
                    Phone / WhatsApp
                  </label>
                  <input
                    id="acc-phone"
                    name="customer_phone"
                    type="tel"
                    autoComplete="section-customer tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="luxury-input"
                  />
                </div>
              </>
            )}

            <div>
              <label htmlFor="acc-email" className="mb-1 block text-xs font-semibold text-[#5D4B4B]">
                Email Address *
              </label>
              <input
                id="acc-email"
                name="customer_email_login"
                type="email"
                required
                autoComplete="section-customer email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="luxury-input"
              />
            </div>

            <div>
              <label htmlFor="acc-pw" className="mb-1 block text-xs font-semibold text-[#5D4B4B]">
                Password *
              </label>
              <div className="relative">
                <input
                  id="acc-pw"
                  name="customer_password_login"
                  type={showPw ? 'text' : 'password'}
                  required
                  minLength={6}
                  autoComplete={mode === 'login' ? 'section-customer current-password' : 'section-customer new-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="luxury-input pr-11"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  aria-label={showPw ? 'Hide password' : 'Show password'}
                  aria-pressed={showPw}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1.5 text-[#6B5757] hover:bg-[#FBF0F0]"
                >
                  {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button type="submit" disabled={submitting} className="btn-luxury-dark w-full">
              {submitting
                ? 'Please wait...'
                : mode === 'login'
                  ? 'Sign In'
                  : 'Create Beauty Account'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#F1DFDF] pb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#965C59]">
            Customer Profile
          </p>
          <h1 className="font-serif-luxury text-3xl font-semibold text-[#292020]">
            Hello, {customer.full_name}
          </h1>
          <p className="mt-1 text-sm text-[#6B5757]">
            {customer.email} {customer.phone ? `• ${customer.phone}` : ''}
          </p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-full border border-[#DFC4C3] bg-white px-5 text-sm font-semibold text-[#292020] hover:bg-[#FBF0F0]"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          Sign Out
        </button>
      </div>

      <div className="mt-8">
        <h2 className="flex items-center gap-2 font-serif-luxury text-2xl font-semibold text-[#292020]">
          <Package className="h-5 w-5 text-[#965C59]" aria-hidden="true" />
          Order History ({orders.length})
        </h2>

        {orders.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-[#F1DFDF] bg-white p-8 text-center">
            <p className="text-sm text-[#6B5757]">You have not placed any orders yet.</p>
            <Link href="/shop" className="btn-luxury-rose mt-4">
              Explore Cosmetics
            </Link>
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            {orders.map((order) => (
              <div
                key={order.id}
                className="rounded-2xl border border-[#F1DFDF] bg-white p-5 shadow-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F5E7E7] pb-3 text-sm">
                  <div>
                    <span className="font-bold text-[#292020]">{order.order_number}</span>
                    <span className="ml-3 text-xs text-[#6B5757]">
                      {formatDatePKT(order.created_at)}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="rounded-full bg-[#FBF0F0] px-3 py-1 text-xs font-semibold text-[#965C59]">
                      {order.status}
                    </span>
                    <span className="font-bold text-[#292020]">
                      {formatPKR(order.total_pkr, settings.currency_symbol)}
                    </span>
                  </div>
                </div>
                <ul className="mt-3 space-y-1.5 text-sm text-[#4E3E3E]">
                  {(order.items || []).map((item) => (
                    <li key={item.id} className="flex justify-between">
                      <span>
                        {item.product_name}
                        {item.shade_name ? ` (${item.shade_name})` : ''} × {item.quantity}
                      </span>
                      <span>{formatPKR(item.line_total_pkr, settings.currency_symbol)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
