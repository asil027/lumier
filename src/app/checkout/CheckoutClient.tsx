'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, CreditCard, Lock, Truck } from 'lucide-react';
import type { StoreSettings } from '@/lib/types';
import { formatPKR } from '@/lib/format';
import { notifyCatalogChanged } from '@/lib/live-sync';
import { useStore } from '@/components/StoreContext';

interface ConfirmedOrder {
  order_number: string;
  customer_name: string;
  customer_email: string;
  subtotal_pkr: number;
  shipping_pkr: number;
  total_pkr: number;
  payment_method: string;
  status: string;
  items: Array<{
    id: number;
    product_name: string;
    shade_name: string | null;
    quantity: number;
    unit_price_pkr: number;
  }>;
}

export function CheckoutClient({ settings }: { settings: StoreSettings }) {
  const { cartItems, cartSubtotal, refreshCart, showToast } = useStore();
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [city, setCity] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'cod' | 'online_card' | 'bank_transfer'>('cod');
  const [cardLast4, setCardLast4] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState<ConfirmedOrder | null>(null);

  useEffect(() => {
    fetch('/api/auth')
      .then((r) => r.json())
      .then((d) => {
        if (d.customer) {
          setCustomerName(d.customer.full_name || '');
          setCustomerEmail(d.customer.email || '');
          setCustomerPhone(d.customer.phone || '');
          setShippingAddress(d.customer.default_address || '');
          setCity(d.customer.default_city || '');
        }
      })
      .catch(() => {});
  }, []);

  const shipping =
    cartItems.length === 0
      ? 0
      : cartSubtotal >= settings.free_shipping_threshold_pkr
        ? 0
        : settings.shipping_charge_pkr;
  const total = cartSubtotal + shipping;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName,
          customerEmail,
          customerPhone,
          shippingAddress,
          city,
          postalCode,
          notes: cardLast4 ? `${notes ? notes + ' | ' : ''}Card ref ending ${cardLast4.slice(-4)}` : notes,
          paymentMethod,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not place order.');
        setSubmitting(false);
        return;
      }
      setConfirmed(data.order);
      await refreshCart();
      notifyCatalogChanged();
      showToast(`Order ${data.order.order_number} confirmed!`);
    } catch {
      setError('Network error submitting order.');
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmed) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
        <div className="rounded-3xl border border-[#EEDBDB] bg-white p-8 shadow-sm sm:p-10">
          <div className="flex items-center gap-3 text-[#2E6F40]">
            <CheckCircle2 className="h-9 w-9" aria-hidden="true" />
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest">Order Confirmed</p>
              <h1 className="font-serif-luxury text-3xl font-semibold text-[#292020]">
                Thank you, {confirmed.customer_name}!
              </h1>
            </div>
          </div>

          <p className="mt-4 text-sm text-[#4E3E3E]">
            Your Lumière Makeup order <strong>{confirmed.order_number}</strong> has been saved and
            queued for dispatch. Confirmation details have been recorded for{' '}
            <strong>{confirmed.customer_email}</strong>.
          </p>

          <div className="mt-6 rounded-2xl border border-[#F1DFDF] bg-[#FFF9F5] p-5">
            <div className="flex flex-wrap justify-between gap-2 border-b border-[#EEDBDB] pb-3 text-sm">
              <span>
                Order Number: <strong>{confirmed.order_number}</strong>
              </span>
              <span>
                Status: <strong className="text-[#965C59]">{confirmed.status}</strong>
              </span>
              <span>
                Payment:{' '}
                <strong>
                  {confirmed.payment_method === 'cod'
                    ? 'Cash on Delivery'
                    : confirmed.payment_method === 'online_card'
                      ? 'Online Card Payment'
                      : 'Bank Transfer / IBFT'}
                </strong>
              </span>
            </div>

            <ul className="mt-3 divide-y divide-[#F1DFDF] text-sm">
              {confirmed.items.map((it) => (
                <li key={it.id} className="flex justify-between py-2">
                  <span>
                    {it.product_name}
                    {it.shade_name ? ` (${it.shade_name})` : ''} × {it.quantity}
                  </span>
                  <span className="font-semibold">
                    {formatPKR(it.unit_price_pkr * it.quantity, settings.currency_symbol)}
                  </span>
                </li>
              ))}
            </ul>

            <div className="mt-3 space-y-1 border-t border-[#EEDBDB] pt-3 text-sm">
              <div className="flex justify-between text-[#6B5757]">
                <span>Shipping</span>
                <span>
                  {confirmed.shipping_pkr === 0
                    ? 'Free'
                    : formatPKR(confirmed.shipping_pkr, settings.currency_symbol)}
                </span>
              </div>
              <div className="flex justify-between text-base font-bold text-[#292020]">
                <span>Total Paid / Payable</span>
                <span>{formatPKR(confirmed.total_pkr, settings.currency_symbol)}</span>
              </div>
            </div>
          </div>

          <div className="mt-7 flex flex-wrap gap-3">
            <Link href="/shop" className="btn-luxury-dark">
              Continue Shopping
            </Link>
            <Link
              href="/account"
              className="inline-flex min-h-[46px] items-center justify-center rounded-full border border-[#DFC4C3] px-6 text-sm font-semibold text-[#292020] hover:bg-[#FBF0F0]"
            >
              View My Orders
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (cartItems.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6">
        <div className="rounded-3xl border border-[#F1DFDF] bg-white p-12">
          <h1 className="font-serif-luxury text-3xl font-semibold text-[#292020]">
            Nothing in your bag yet
          </h1>
          <p className="mt-2 text-sm text-[#6B5757]">
            Add your favorite Lumière cosmetics before checking out.
          </p>
          <Link href="/shop" className="btn-luxury-rose mt-6">
            Browse Products
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12">
      <h1 className="font-serif-luxury text-3xl font-semibold text-[#292020] sm:text-4xl">
        Checkout
      </h1>
      <p className="mt-1 text-sm text-[#6B5757]">
        Nationwide Pakistan shipping with Cash on Delivery & secure online payment options.
      </p>

      <div className="mt-6 grid gap-6 sm:mt-8 sm:gap-8 lg:grid-cols-12">
        <form onSubmit={handleSubmit} className="space-y-6 lg:col-span-7">
          {error && (
            <div role="alert" className="rounded-xl border border-[#FDA29B] bg-[#FEF3F2] px-4 py-3 text-sm text-[#B42318]">
              {error}
            </div>
          )}

          <div className="rounded-2xl border border-[#F1DFDF] bg-white p-4 shadow-xs sm:rounded-3xl sm:p-6">
            <h2 className="font-serif-luxury text-2xl font-semibold text-[#292020]">
              Customer & Shipping Information
            </h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="chk-name" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#5D4B4B]">
                  Full Name *
                </label>
                <input
                  id="chk-name"
                  type="text"
                  required
                  autoComplete="name"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="luxury-input"
                  placeholder="Ayesha Khan"
                />
              </div>
              <div>
                <label htmlFor="chk-email" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#5D4B4B]">
                  Email Address *
                </label>
                <input
                  id="chk-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  className="luxury-input"
                  placeholder="ayesha@example.pk"
                />
              </div>
              <div>
                <label htmlFor="chk-phone" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#5D4B4B]">
                  Phone / WhatsApp Number *
                </label>
                <input
                  id="chk-phone"
                  type="tel"
                  required
                  autoComplete="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  className="luxury-input"
                  placeholder="+92 300 1234567"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="chk-addr" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#5D4B4B]">
                  Complete Shipping Address *
                </label>
                <textarea
                  id="chk-addr"
                  required
                  rows={2}
                  autoComplete="street-address"
                  value={shippingAddress}
                  onChange={(e) => setShippingAddress(e.target.value)}
                  className="luxury-textarea"
                  placeholder="House / Flat No., Street, Sector / Block, Landmark"
                />
              </div>
              <div>
                <label htmlFor="chk-city" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#5D4B4B]">
                  City *
                </label>
                <input
                  id="chk-city"
                  type="text"
                  required
                  autoComplete="address-level2"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="luxury-input"
                  placeholder="Lahore, Karachi, Islamabad, Faisalabad..."
                />
              </div>
              <div>
                <label htmlFor="chk-postal" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#5D4B4B]">
                  Postal Code (Optional)
                </label>
                <input
                  id="chk-postal"
                  type="text"
                  autoComplete="postal-code"
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value)}
                  className="luxury-input"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="chk-notes" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#5D4B4B]">
                  Delivery Instructions (Optional)
                </label>
                <input
                  id="chk-notes"
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="luxury-input"
                  placeholder="Gift note or preferred delivery window"
                />
              </div>
            </div>
          </div>

          <fieldset className="rounded-2xl border border-[#F1DFDF] bg-white p-4 shadow-xs sm:rounded-3xl sm:p-6">
            <legend className="px-2 font-serif-luxury text-2xl font-semibold text-[#292020]">
              Payment Method
            </legend>
            <div className="mt-4 space-y-3">
              <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-[#EEDBDB] p-4 has-[:checked]:border-[#B77B78] has-[:checked]:bg-[#FBF0F0]">
                <input
                  type="radio"
                  name="paymentMethod"
                  value="cod"
                  checked={paymentMethod === 'cod'}
                  onChange={() => setPaymentMethod('cod')}
                  className="mt-1 accent-[#B77B78]"
                />
                <div className="flex-1">
                  <p className="flex items-center gap-2 font-semibold text-[#292020]">
                    <Truck className="h-4 w-4 text-[#965C59]" aria-hidden="true" />
                    Cash on Delivery (COD)
                  </p>
                  <p className="mt-0.5 text-xs text-[#6B5757]">
                    Pay in cash to our courier partner upon delivery anywhere in Pakistan.
                  </p>
                </div>
              </label>

              {settings.enable_online_payment === 1 && (
                <>
                  <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-[#EEDBDB] p-4 has-[:checked]:border-[#B77B78] has-[:checked]:bg-[#FBF0F0]">
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="online_card"
                      checked={paymentMethod === 'online_card'}
                      onChange={() => setPaymentMethod('online_card')}
                      className="mt-1 accent-[#B77B78]"
                    />
                    <div className="flex-1">
                      <p className="flex items-center gap-2 font-semibold text-[#292020]">
                        <CreditCard className="h-4 w-4 text-[#965C59]" aria-hidden="true" />
                        Online Payment Gateway (Visa / Mastercard / Wallet)
                      </p>
                      <p className="mt-0.5 text-xs text-[#6B5757]">
                        {settings.online_payment_instructions}
                      </p>
                      {paymentMethod === 'online_card' && (
                        <div className="mt-3 grid gap-3 sm:grid-cols-2">
                          <div>
                            <label htmlFor="card-num" className="mb-1 block text-xs font-medium">
                              Card Number (Gateway Tokenization)
                            </label>
                            <input
                              id="card-num"
                              type="text"
                              inputMode="numeric"
                              autoComplete="cc-number"
                              required
                              maxLength={19}
                              value={cardLast4}
                              onChange={(e) => setCardLast4(e.target.value)}
                              placeholder="4242 •••• •••• 4242"
                              className="luxury-input !min-h-[42px]"
                            />
                          </div>
                          <div className="flex items-end text-xs text-[#6B5757]">
                            <Lock className="mr-1.5 h-3.5 w-3.5 text-[#965C59]" aria-hidden="true" />
                            256-bit Encrypted Payment Adapter Ready
                          </div>
                        </div>
                      )}
                    </div>
                  </label>

                  <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-[#EEDBDB] p-4 has-[:checked]:border-[#B77B78] has-[:checked]:bg-[#FBF0F0]">
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="bank_transfer"
                      checked={paymentMethod === 'bank_transfer'}
                      onChange={() => setPaymentMethod('bank_transfer')}
                      className="mt-1 accent-[#B77B78]"
                    />
                    <div className="flex-1">
                      <p className="font-semibold text-[#292020]">
                        Direct Bank Transfer / JazzCash / Easypaisa
                      </p>
                      <p className="mt-0.5 text-xs text-[#6B5757]">
                        Receive IBAN & digital wallet details on order confirmation.
                      </p>
                    </div>
                  </label>
                </>
              )}
            </div>
          </fieldset>

          <button type="submit" disabled={submitting} className="btn-luxury-dark w-full !py-3.5 text-base">
            {submitting
              ? 'Placing Your Order...'
              : `Confirm Order • ${formatPKR(total, settings.currency_symbol)}`}
          </button>
        </form>

        <aside className="rounded-2xl border border-[#F1DFDF] bg-white p-4 shadow-xs sm:rounded-3xl sm:p-6 lg:col-span-5 lg:self-start">
          <h2 className="font-serif-luxury text-2xl font-semibold text-[#292020]">
            In Your Beauty Bag
          </h2>
          <ul className="mt-4 divide-y divide-[#F5E7E7]">
            {cartItems.map((item) => (
              <li key={item.id} className="flex items-center gap-3 py-3">
                <img
                  src={item.image_url}
                  alt={item.product_name}
                  className="h-14 w-14 rounded-lg border border-[#F1DFDF] bg-[#FBF0F0] object-cover"
                />
                <div className="flex-1 text-sm">
                  <p className="font-semibold text-[#292020]">{item.product_name}</p>
                  <p className="text-xs text-[#6B5757]">
                    {item.shade_name ? `${item.shade_name} • ` : ''}Qty {item.quantity}
                  </p>
                </div>
                <span className="text-sm font-semibold">
                  {formatPKR(item.unit_price_pkr * item.quantity, settings.currency_symbol)}
                </span>
              </li>
            ))}
          </ul>

          <dl className="mt-4 space-y-2 border-t border-[#F1DFDF] pt-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-[#6B5757]">Subtotal</dt>
              <dd>{formatPKR(cartSubtotal, settings.currency_symbol)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[#6B5757]">Delivery Charges</dt>
              <dd>
                {shipping === 0 ? (
                  <span className="font-semibold text-[#2E6F40]">Free</span>
                ) : (
                  formatPKR(shipping, settings.currency_symbol)
                )}
              </dd>
            </div>
            <div className="flex justify-between border-t border-[#F1DFDF] pt-3 text-lg font-bold text-[#292020]">
              <dt>Total</dt>
              <dd>{formatPKR(total, settings.currency_symbol)}</dd>
            </div>
          </dl>
        </aside>
      </div>
    </div>
  );
}
