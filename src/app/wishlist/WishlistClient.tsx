'use client';

import React from 'react';
import Link from 'next/link';
import { Heart } from 'lucide-react';
import type { StoreSettings } from '@/lib/types';
import { useStore } from '@/components/StoreContext';
import { ProductCard } from '@/components/ProductCard';

export function WishlistClient({ settings }: { settings: StoreSettings }) {
  const { wishlistProducts } = useStore();

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#F1DFDF] pb-5">
        <div>
          <h1 className="font-serif-luxury text-3xl font-semibold text-[#292020] sm:text-4xl">
            My Wishlist
          </h1>
          <p className="mt-1 text-sm text-[#6B5757]">
            Your saved Lumière shades and beauty favorites.
          </p>
        </div>
        <Link href="/shop" className="btn-luxury-dark w-full sm:w-auto">
          Continue Shopping
        </Link>
      </div>

      {wishlistProducts.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-[#F1DFDF] bg-white p-8 text-center sm:p-12">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#FBF0F0] text-[#965C59]">
            <Heart className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="mt-4 font-serif-luxury text-2xl font-semibold text-[#292020]">
            Your Wishlist is Empty
          </h2>
          <p className="mt-1.5 text-sm text-[#6B5757]">
            Tap the heart icon on any product card to save it here.
          </p>
          <Link href="/shop" className="btn-luxury-rose mt-6">
            Explore Collection
          </Link>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-2 gap-3 sm:mt-8 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
          {wishlistProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              currencySymbol={settings.currency_symbol}
            />
          ))}
        </div>
      )}
    </div>
  );
}
