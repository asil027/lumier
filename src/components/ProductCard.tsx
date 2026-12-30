'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Heart, ShoppingBag, Star, Sparkles } from 'lucide-react';
import type { Product } from '@/lib/types';
import { discountPercent, formatPKR } from '@/lib/format';
import { useStore } from './StoreContext';

export function ProductCard({
  product,
  currencySymbol = 'Rs.',
  compact = false,
}: {
  product: Product;
  currencySymbol?: string;
  compact?: boolean;
}) {
  const { addToCart, toggleWishlist, wishlistIds } = useStore();
  const [selectedVariantId, setSelectedVariantId] = useState<number | null>(
    product.variants[0]?.id ?? null
  );
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    setSelectedVariantId(product.variants[0]?.id ?? null);
  }, [product.id, product.variants]);

  const isSaved = wishlistIds.includes(product.id);
  const primaryImage = product.images[0]?.image_url || '/images/products/foundation.jpg';
  const pct = discountPercent(product.price_pkr, product.discount_price_pkr);
  const displayPrice =
    product.discount_price_pkr && product.discount_price_pkr < product.price_pkr
      ? product.discount_price_pkr
      : product.price_pkr;

  const badgeText = pct
    ? `-${pct}%`
    : product.is_bestseller
      ? 'Best Seller'
      : product.is_new_arrival
        ? 'New'
        : null;

  const handleAdd = async () => {
    setAdding(true);
    await addToCart(product.id, selectedVariantId, 1);
    setAdding(false);
  };

  return (
    <article className="group relative flex flex-col rounded-2xl border border-[#F1DFDF] bg-white p-2.5 shadow-[0_6px_22px_-12px_rgba(183,123,120,0.28)] transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_14px_32px_-12px_rgba(183,123,120,0.38)] sm:p-3.5">
      {/* Blush image frame matching reference */}
      <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-gradient-to-b from-[#FCEBEB] to-[#F7DCDC]">
        <Link href={`/product/${product.slug}`} className="block h-full w-full">
          <img
            src={primaryImage}
            alt={product.name}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        </Link>

        {badgeText && (
          <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-[#B77B78] px-2 py-0.5 text-[10px] font-semibold tracking-wide text-white shadow-sm sm:left-2.5 sm:top-2.5 sm:px-2.5 sm:py-1 sm:text-[11px]">
            {badgeText === 'Best Seller' && <Sparkles className="h-2.5 w-2.5 sm:h-3 sm:w-3" aria-hidden="true" />}
            {badgeText}
          </span>
        )}

        <button
          type="button"
          onClick={() => toggleWishlist(product.id)}
          aria-label={isSaved ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
          aria-pressed={isSaved}
          className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-[#292020] shadow-sm backdrop-blur transition hover:scale-105 hover:bg-white sm:right-2.5 sm:top-2.5 sm:h-9 sm:w-9"
        >
          <Heart
            className={`h-3.5 w-3.5 sm:h-4 sm:w-4 ${isSaved ? 'fill-[#B77B78] text-[#B77B78]' : 'text-[#6B5757]'}`}
            aria-hidden="true"
          />
        </button>
      </div>

      {/* Product Info */}
      <div className="mt-2.5 flex flex-1 flex-col text-center sm:mt-3">
        {product.category_name && !compact && (
          <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#965C59] sm:text-[11px] sm:tracking-[0.14em]">
            {product.category_name}
          </p>
        )}

        <h3 className="mt-0.5 line-clamp-2 min-h-[2.4rem] font-serif-luxury text-base font-semibold leading-snug text-[#292020] sm:line-clamp-1 sm:min-h-0 sm:text-lg">
          <Link href={`/product/${product.slug}`} className="hover:text-[#965C59]">
            {product.name}
          </Link>
        </h3>

        {/* Price in PKR */}
        <div className="mt-1 flex flex-wrap items-center justify-center gap-1.5 text-xs sm:gap-2 sm:text-sm">
          <span className="font-bold text-[#292020]">{formatPKR(displayPrice, currencySymbol)}</span>
          {pct && (
            <span className="text-[11px] text-[#8D7878] line-through sm:text-xs">
              {formatPKR(product.price_pkr, currencySymbol)}
            </span>
          )}
        </div>

        {/* Star Ratings */}
        <div className="mt-1 flex items-center justify-center gap-1 text-[11px] text-[#6B5757] sm:mt-1.5 sm:text-xs">
          <div className="flex items-center gap-0.5 text-[#D99B52]" aria-label={`Rated ${product.rating_avg} out of 5`}>
            {[1, 2, 3, 4, 5].map((star) => (
              <Star
                key={star}
                className={`h-3 w-3 sm:h-3.5 sm:w-3.5 ${
                  star <= Math.round(product.rating_avg) ? 'fill-[#D99B52] text-[#D99B52]' : 'text-[#E5D3D3]'
                }`}
                aria-hidden="true"
              />
            ))}
          </div>
          <span>({product.rating_count})</span>
        </div>

        {/* Shade dots preview */}
        {product.variants.length > 0 && !compact && (
          <div className="mt-2 flex items-center justify-center gap-2 sm:mt-2.5" role="group" aria-label="Select shade">
            {product.variants.slice(0, 4).map((v) => {
              const active = selectedVariantId === v.id;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setSelectedVariantId(v.id)}
                  aria-label={`Select shade ${v.shade_name}`}
                  aria-pressed={active}
                  title={v.shade_name}
                  className={`swatch-dot h-5 w-5 rounded-full border transition ${
                    active ? 'scale-110 ring-2 ring-[#292020] ring-offset-1' : 'border-white/80 opacity-85 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: v.hex_color }}
                />
              );
            })}
          </div>
        )}

        {/* Action buttons */}
        <div className="mt-auto flex flex-col gap-1.5 pt-2.5 sm:pt-3">
          <button
            type="button"
            disabled={adding || product.stock <= 0}
            onClick={handleAdd}
            className="inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-full bg-[#B77B78] px-3 py-1.5 text-[11px] font-semibold tracking-wide text-white transition hover:bg-[#965C59] disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-[40px] sm:px-4 sm:py-2 sm:text-xs"
          >
            <ShoppingBag className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{product.stock <= 0 ? 'Out of Stock' : adding ? 'Adding...' : 'Add to Cart'}</span>
          </button>
          <Link
            href={`/product/${product.slug}`}
            className="inline-flex min-h-[34px] w-full items-center justify-center rounded-full border border-[#EEDBDB] bg-[#FFF9F5] px-3 py-1 text-[11px] font-medium text-[#292020] transition hover:border-[#B77B78] hover:bg-[#FBF0F0] sm:text-xs"
          >
            View Details
          </Link>
        </div>
      </div>
    </article>
  );
}
