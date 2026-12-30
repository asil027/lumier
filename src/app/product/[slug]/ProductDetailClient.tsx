'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Check, Heart, Minus, Plus, ShieldCheck, ShoppingBag, Star, Truck } from 'lucide-react';
import type { Product, Review, StoreSettings } from '@/lib/types';
import { discountPercent, effectivePrice, formatDatePKT, formatPKR } from '@/lib/format';
import { useStore } from '@/components/StoreContext';

export function ProductDetailClient({
  product,
  reviews,
  settings,
  relatedProducts,
}: {
  product: Product;
  reviews: Review[];
  settings: StoreSettings;
  relatedProducts: Product[];
}) {
  const { addToCart, toggleWishlist, wishlistIds } = useStore();
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [selectedVariantId, setSelectedVariantId] = useState<number | null>(
    product.variants[0]?.id ?? null
  );
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);

  const images =
    product.images.length > 0
      ? product.images
      : [{ id: 0, product_id: product.id, image_url: '/images/products/foundation.jpg', alt_text: product.name, sort_order: 0 }];
  const selectedVariant = product.variants.find((v) => v.id === selectedVariantId) ?? null;
  const availableStock = selectedVariant ? selectedVariant.stock : product.stock;
  const currentPrice = effectivePrice(
    product.price_pkr,
    product.discount_price_pkr,
    selectedVariant?.price_adjustment_pkr || 0
  );
  const pct = discountPercent(product.price_pkr, product.discount_price_pkr);
  const isSaved = wishlistIds.includes(product.id);

  const handleAddToCart = async () => {
    setAdding(true);
    await addToCart(product.id, selectedVariantId, quantity);
    setAdding(false);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-10">
      <nav aria-label="Breadcrumb" className="mb-4 text-xs text-[#6B5757] sm:mb-6">
        <Link href="/" className="hover:text-[#965C59]">
          Home
        </Link>
        <span className="mx-2">/</span>
        {product.category_slug && (
          <>
            <Link href={`/shop?category=${product.category_slug}`} className="hover:text-[#965C59]">
              {product.category_name}
            </Link>
            <span className="mx-2">/</span>
          </>
        )}
        <span className="font-semibold text-[#292020]">{product.name}</span>
      </nav>

      <div className="grid gap-6 sm:gap-8 lg:grid-cols-12 lg:gap-10">
        {/* Product Image Gallery */}
        <div className="lg:col-span-6">
          <div className="overflow-hidden rounded-2xl border border-[#F1DFDF] bg-gradient-to-b from-[#FCEBEB] to-[#F7DCDC] sm:rounded-3xl">
            <img
              src={images[activeImageIdx]?.image_url}
              alt={images[activeImageIdx]?.alt_text || product.name}
              className="aspect-square w-full object-cover"
            />
          </div>
          {images.length > 1 && (
            <div className="mt-3 flex gap-2.5 overflow-x-auto pb-1 sm:mt-4 sm:gap-3">
              {images.map((img, idx) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setActiveImageIdx(idx)}
                  aria-label={`View image ${idx + 1} of ${product.name}`}
                  className={`h-16 w-16 shrink-0 overflow-hidden rounded-xl border-2 transition sm:h-20 sm:w-20 ${
                    idx === activeImageIdx ? 'border-[#B77B78]' : 'border-transparent opacity-70 hover:opacity-100'
                  }`}
                >
                  <img src={img.image_url} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Product Purchase Info */}
        <div className="lg:col-span-6">
          <div className="flex flex-wrap items-center gap-2">
            {product.category_name && (
              <span className="rounded-full bg-[#FBF0F0] px-3 py-1 text-xs font-semibold uppercase tracking-wider text-[#965C59]">
                {product.category_name}
              </span>
            )}
            {product.is_bestseller === 1 && (
              <span className="rounded-full bg-[#292020] px-3 py-1 text-xs font-semibold text-white">
                Best Seller
              </span>
            )}
            {pct && (
              <span className="rounded-full bg-[#B77B78] px-3 py-1 text-xs font-semibold text-white">
                Save {pct}%
              </span>
            )}
          </div>

          <h1 className="mt-3 font-serif-luxury text-3xl font-semibold text-[#292020] sm:text-4xl">
            {product.name}
          </h1>

          {/* Rating & SKU */}
          <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-[#6B5757]">
            <div className="flex items-center gap-1.5">
              <div className="flex text-[#D99B52]">
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star
                    key={s}
                    className={`h-4 w-4 ${
                      s <= Math.round(product.rating_avg) ? 'fill-[#D99B52] text-[#D99B52]' : 'text-[#E5D3D3]'
                    }`}
                    aria-hidden="true"
                  />
                ))}
              </div>
              <span className="font-medium text-[#292020]">{product.rating_avg}</span>
              <span>({product.rating_count} ratings)</span>
            </div>
            {product.sku && <span className="text-xs">SKU: {product.sku}</span>}
          </div>

          {/* Price */}
          <div className="mt-5 flex items-baseline gap-3">
            <span className="text-2xl font-bold text-[#292020] sm:text-3xl">
              {formatPKR(currentPrice, settings.currency_symbol)}
            </span>
            {pct && (
              <span className="text-base text-[#8D7878] line-through">
                {formatPKR(product.price_pkr, settings.currency_symbol)}
              </span>
            )}
          </div>

          <p className="mt-4 text-sm leading-relaxed text-[#4E3E3E] sm:text-base">
            {product.short_description}
          </p>

          {/* Shade / Variant Selector */}
          {product.variants.length > 0 && (
            <div className="mt-6 border-t border-[#F1DFDF] pt-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#6B5757]">
                Select Shade:{' '}
                <span className="text-[#292020]">{selectedVariant?.shade_name}</span>
              </p>
              <div className="mt-3 flex flex-wrap gap-2.5">
                {product.variants.map((v) => {
                  const active = v.id === selectedVariantId;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => {
                        setSelectedVariantId(v.id);
                        setQuantity(1);
                      }}
                      className={`inline-flex min-h-[42px] items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                        active
                          ? 'border-[#292020] bg-[#292020] text-white'
                          : 'border-[#EEDBDB] bg-white text-[#292020] hover:border-[#B77B78]'
                      }`}
                    >
                      <span
                        className="h-4 w-4 rounded-full border border-white/60 shadow-xs"
                        style={{ backgroundColor: v.hex_color }}
                      />
                      <span>{v.shade_name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Stock & Quantity */}
          <div className="mt-6 flex flex-wrap items-center gap-4">
            <div className="inline-flex items-center rounded-full border border-[#DFC4C3] bg-white">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
                className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-[#FBF0F0]"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="min-w-9 text-center text-sm font-semibold">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(Math.max(1, availableStock), q + 1))}
                aria-label="Increase quantity"
                className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-[#FBF0F0]"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <p className="text-xs font-medium">
              {availableStock > 0 ? (
                <span className="inline-flex items-center gap-1 text-[#2E6F40]">
                  <Check className="h-4 w-4" aria-hidden="true" /> In Stock ({availableStock} available)
                </span>
              ) : (
                <span className="text-[#B42318]">Currently Out of Stock</span>
              )}
            </p>
          </div>

          {/* Add to Cart + Wishlist */}
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              disabled={adding || availableStock <= 0}
              onClick={handleAddToCart}
              className="btn-luxury-rose w-full flex-1 !py-3.5 !text-sm disabled:opacity-50 sm:w-auto"
            >
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              {availableStock <= 0 ? 'Out of Stock' : adding ? 'Adding to Bag...' : 'Add to Cart'}
            </button>
            <button
              type="button"
              onClick={() => toggleWishlist(product.id)}
              aria-pressed={isSaved}
              className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full border border-[#DFC4C3] bg-white px-5 text-sm font-semibold text-[#292020] transition hover:border-[#B77B78] hover:bg-[#FBF0F0] sm:w-auto"
            >
              <Heart
                className={`h-4 w-4 ${isSaved ? 'fill-[#B77B78] text-[#B77B78]' : ''}`}
                aria-hidden="true"
              />
              {isSaved ? 'Saved' : 'Wishlist'}
            </button>
          </div>

          {/* Shipping & Description */}
          <div className="mt-7 space-y-3 rounded-2xl border border-[#F1DFDF] bg-white p-5 text-xs text-[#4E3E3E]">
            <p className="flex items-center gap-2">
              <Truck className="h-4 w-4 text-[#965C59]" aria-hidden="true" />
              Free nationwide delivery above{' '}
              {formatPKR(settings.free_shipping_threshold_pkr, settings.currency_symbol)} (flat{' '}
              {formatPKR(settings.shipping_charge_pkr, settings.currency_symbol)} otherwise).
            </p>
            <p className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[#965C59]" aria-hidden="true" />
              Dermatologically tested • Cruelty-free • Cash on Delivery & Secure Online Payments.
            </p>
          </div>

          <div className="mt-6">
            <h2 className="font-serif-luxury text-xl font-semibold text-[#292020]">
              Formula & Details
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#4E3E3E]">{product.description}</p>
          </div>
        </div>
      </div>

      {/* Approved Customer Reviews (Controlled by Admin Setting) */}
      {settings.show_approved_reviews_on_product === 1 && (
        <section aria-labelledby="product-reviews-heading" className="mt-16 border-t border-[#F1DFDF] pt-12">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 id="product-reviews-heading" className="font-serif-luxury text-2xl font-semibold text-[#292020]">
                Verified Customer Feedback
              </h2>
              <p className="mt-1 text-sm text-[#6B5757]">
                All submitted reviews are moderated by our beauty team before appearing here.
              </p>
            </div>
            <Link href={`/reviews?productId=${product.id}`} className="btn-luxury-dark">
              Write a Review
            </Link>
          </div>

          {reviews.length === 0 ? (
            <p className="mt-6 rounded-2xl border border-[#F1DFDF] bg-white p-6 text-sm text-[#6B5757]">
              No approved reviews published for this product yet. Share your experience!
            </p>
          ) : (
            <div className="mt-6 grid gap-4 md:grid-cols-2">
              {reviews.map((r) => (
                <article
                  key={r.id}
                  className="rounded-2xl border border-[#F1DFDF] bg-white p-5 shadow-xs"
                >
                  <div className="flex items-center justify-between">
                    <p className="font-semibold text-[#292020]">{r.customer_name}</p>
                    <span className="text-xs text-[#8D7878]">{formatDatePKT(r.created_at)}</span>
                  </div>
                  <div className="mt-1.5 flex text-[#D99B52]">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        className={`h-3.5 w-3.5 ${s <= r.rating ? 'fill-[#D99B52]' : 'text-[#E5D3D3]'}`}
                        aria-hidden="true"
                      />
                    ))}
                  </div>
                  {r.title && <h3 className="mt-2 font-semibold text-sm text-[#292020]">{r.title}</h3>}
                  <p className="mt-1 text-sm text-[#4E3E3E]">{r.comment}</p>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section className="mt-16 border-t border-[#F1DFDF] pt-12">
          <h2 className="font-serif-luxury text-2xl font-semibold text-[#292020]">
            Pair With Your Routine
          </h2>
          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {relatedProducts.map((rp) => (
              <Link
                key={rp.id}
                href={`/product/${rp.slug}`}
                className="group rounded-2xl border border-[#F1DFDF] bg-white p-3 transition hover:border-[#B77B78]"
              >
                <div className="aspect-square overflow-hidden rounded-xl bg-[#FBF0F0]">
                  <img
                    src={rp.images[0]?.image_url || '/images/products/foundation.jpg'}
                    alt={rp.name}
                    className="h-full w-full object-cover transition group-hover:scale-105"
                  />
                </div>
                <p className="mt-2.5 line-clamp-1 font-serif-luxury text-base font-semibold text-[#292020]">
                  {rp.name}
                </p>
                <p className="text-xs font-bold text-[#965C59]">
                  {formatPKR(rp.discount_price_pkr ?? rp.price_pkr, settings.currency_symbol)}
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
