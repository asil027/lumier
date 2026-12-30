'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import type { StoreSettings } from '@/lib/types';
import { formatPKR } from '@/lib/format';
import { useStore } from '@/components/StoreContext';

export function CartClient({ settings }: { settings: StoreSettings }) {
  const { cartItems, cartSubtotal, updateCartQty, removeFromCart } = useStore();
  const shipping =
    cartItems.length === 0
      ? 0
      : cartSubtotal >= settings.free_shipping_threshold_pkr
        ? 0
        : settings.shipping_charge_pkr;
  const total = cartSubtotal + shipping;

  if (cartItems.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6">
        <div className="rounded-3xl border border-[#F1DFDF] bg-white p-12 shadow-xs">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#FBF0F0] text-[#965C59]">
            <ShoppingBag className="h-7 w-7" aria-hidden="true" />
          </div>
          <h1 className="mt-4 font-serif-luxury text-3xl font-semibold text-[#292020]">
            Your Shopping Bag is Empty
          </h1>
          <p className="mt-2 text-sm text-[#6B5757]">
            Discover our long-wear silk foundations, velvet lipsticks, and luxury brush sets.
          </p>
          <Link href="/shop" className="btn-luxury-dark mt-6">
            Start Shopping
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12">
      <h1 className="font-serif-luxury text-3xl font-semibold text-[#292020] sm:text-4xl">
        Shopping Bag
      </h1>
      <div className="mt-6 grid gap-6 sm:mt-8 sm:gap-8 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-8">
          {cartItems.map((item) => (
            <div
              key={item.id}
              className="flex flex-col gap-3.5 rounded-2xl border border-[#F1DFDF] bg-white p-3.5 sm:flex-row sm:items-center sm:gap-4 sm:p-4"
            >
              <div className="flex items-start gap-3.5 sm:flex-1 sm:items-center">
                <img
                  src={item.image_url}
                  alt={item.product_name}
                  className="h-20 w-20 shrink-0 rounded-xl border border-[#F1DFDF] bg-[#FBF0F0] object-cover sm:h-24 sm:w-24"
                />
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/product/${item.product_slug}`}
                    className="font-serif-luxury text-lg font-semibold text-[#292020] hover:text-[#965C59] sm:text-xl"
                  >
                    {item.product_name}
                  </Link>
                  {item.shade_name && (
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-[#6B5757]">
                      {item.hex_color && (
                        <span
                          className="inline-block h-3.5 w-3.5 rounded-full border border-black/15"
                          style={{ backgroundColor: item.hex_color }}
                        />
                      )}
                      Shade: {item.shade_name}
                    </p>
                  )}
                  <p className="mt-1 text-sm font-medium text-[#965C59]">
                    {formatPKR(item.unit_price_pkr, settings.currency_symbol)} each
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-between gap-3 border-t border-[#F7EAEA] pt-3 sm:justify-end sm:border-t-0 sm:pt-0">
                <div className="inline-flex items-center rounded-full border border-[#DFC4C3] bg-[#FFF9F5]">
                  <button
                    type="button"
                    onClick={() => updateCartQty(item.id, item.quantity - 1)}
                    aria-label={`Decrease quantity for ${item.product_name}`}
                    className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-[#F4D5D5]/50"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="min-w-8 text-center text-sm font-semibold">{item.quantity}</span>
                  <button
                    type="button"
                    onClick={() => updateCartQty(item.id, item.quantity + 1)}
                    aria-label={`Increase quantity for ${item.product_name}`}
                    className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-[#F4D5D5]/50"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
                <p className="min-w-20 text-right font-bold text-[#292020] sm:min-w-24">
                  {formatPKR(item.unit_price_pkr * item.quantity, settings.currency_symbol)}
                </p>
                <button
                  type="button"
                  onClick={() => removeFromCart(item.id)}
                  aria-label={`Remove ${item.product_name}`}
                  className="rounded-full p-2 text-[#8D7878] hover:bg-[#FBF0F0] hover:text-[#B42318]"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <aside className="rounded-3xl border border-[#F1DFDF] bg-white p-6 shadow-xs lg:col-span-4 lg:self-start">
          <h2 className="font-serif-luxury text-2xl font-semibold text-[#292020]">
            Order Summary
          </h2>
          <dl className="mt-5 space-y-3 border-b border-[#F1DFDF] pb-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-[#6B5757]">Subtotal</dt>
              <dd className="font-semibold">{formatPKR(cartSubtotal, settings.currency_symbol)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[#6B5757]">Shipping</dt>
              <dd className="font-semibold">
                {shipping === 0 ? (
                  <span className="text-[#2E6F40]">Free</span>
                ) : (
                  formatPKR(shipping, settings.currency_symbol)
                )}
              </dd>
            </div>
          </dl>
          <div className="mt-4 flex justify-between text-lg font-bold text-[#292020]">
            <span>Total</span>
            <span>{formatPKR(total, settings.currency_symbol)}</span>
          </div>
          <Link href="/checkout" className="btn-luxury-dark mt-6 w-full">
            <span>Proceed to Checkout</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </aside>
      </div>
    </div>
  );
}
