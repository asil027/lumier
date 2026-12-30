'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Headphones, RotateCcw, ShieldCheck, Truck } from 'lucide-react';
import type { Category, HomepageContent, OpeningHour, Product, StoreSettings } from '@/lib/types';
import { formatPKR } from '@/lib/format';
import { subscribeCatalogChanged } from '@/lib/live-sync';
import { StorefrontShell } from '@/components/StorefrontShell';
import { BestsellersCarousel } from '@/components/BestsellersCarousel';
import { VideoShowcase } from '@/components/VideoShowcase';
import { ProductCard } from '@/components/ProductCard';

export function HomeLiveClient({
  initialSettings,
  initialOpeningHours,
  initialHomepage,
  initialCategories,
  initialBestsellers,
  initialNewArrivals,
  initialAllProducts,
}: {
  initialSettings: StoreSettings;
  initialOpeningHours: OpeningHour[];
  initialHomepage: HomepageContent;
  initialCategories: Category[];
  initialBestsellers: Product[];
  initialNewArrivals: Product[];
  initialAllProducts: Product[];
}) {
  const [settings, setSettings] = useState<StoreSettings>(initialSettings);
  const [openingHours, setOpeningHours] = useState<OpeningHour[]>(initialOpeningHours);
  const [homepage, setHomepage] = useState<HomepageContent>(initialHomepage);
  const [categories, setCategories] = useState<Category[]>(initialCategories);
  const [bestsellers, setBestsellers] = useState<Product[]>(initialBestsellers);
  const [newArrivals, setNewArrivals] = useState<Product[]>(initialNewArrivals);
  const [allProducts, setAllProducts] = useState<Product[]>(initialAllProducts);

  const syncStorefront = useCallback(async () => {
    try {
      const res = await fetch(`/api/storefront?_ts=${Date.now()}`, { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      if (data.settings) setSettings(data.settings);
      if (Array.isArray(data.openingHours)) setOpeningHours(data.openingHours);
      if (data.homepage) setHomepage(data.homepage);
      if (Array.isArray(data.categories)) setCategories(data.categories);
      if (Array.isArray(data.bestsellers)) setBestsellers(data.bestsellers);
      if (Array.isArray(data.newArrivals)) setNewArrivals(data.newArrivals);
      if (Array.isArray(data.allProducts)) setAllProducts(data.allProducts);
    } catch {
      // ignore transient network errors
    }
  }, []);

  useEffect(() => {
    syncStorefront();
    return subscribeCatalogChanged(() => {
      syncStorefront();
    }, 4000);
  }, [syncStorefront]);

  const fallbackProducts =
    bestsellers.length === 0 ? allProducts.slice(0, 12) : bestsellers;
  const recentProducts =
    newArrivals.length === 0 ? allProducts.slice(0, 8) : newArrivals.slice(0, 8);

  const shownIds = new Set<number>([
    ...fallbackProducts.map((p) => p.id),
    ...recentProducts.map((p) => p.id),
  ]);
  const extraProducts = allProducts.filter((p) => !shownIds.has(p.id));

  return (
    <StorefrontShell
      settings={settings}
      homepage={homepage}
      openingHours={openingHours}
      categories={categories}
    >
      {/* C. Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#F9E3E3] via-[#F4D5D5] to-[#E9B7B8]">
        <div className="mx-auto grid max-w-7xl items-center lg:grid-cols-12">
          {/* Hero Typography Overlay */}
          <div className="relative z-10 px-4 py-8 sm:px-8 sm:py-12 lg:col-span-6 lg:px-10 lg:py-20">
            <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#7D4B49] sm:text-xs sm:tracking-[0.28em]">
              {homepage.hero_eyebrow}
            </p>
            <h1 className="mt-3 font-serif-luxury text-[clamp(2rem,1.4rem+3vw,4rem)] font-semibold leading-[1.06] text-[#292020] sm:mt-4">
              {homepage.hero_heading}
            </h1>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-[#4C3939] sm:mt-4 sm:text-lg">
              {homepage.hero_subtitle}
            </p>
            <div className="mt-6 flex flex-col gap-3 min-[420px]:flex-row min-[420px]:flex-wrap min-[420px]:items-center sm:mt-7 sm:gap-3.5">
              <Link href={homepage.hero_cta_link || '/shop'} className="btn-luxury-dark w-full min-[420px]:w-auto">
                <span>{homepage.hero_cta_text || 'Shop Now'}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/shop?bestseller=1"
                className="inline-flex min-h-[46px] w-full items-center justify-center rounded-full border border-[#292020]/25 bg-white/75 px-6 text-sm font-semibold text-[#292020] backdrop-blur transition hover:bg-white min-[420px]:w-auto"
              >
                Explore Bestsellers
              </Link>
            </div>
          </div>

          {/* Hero Model & Cosmetics Composition */}
          <div className="relative lg:col-span-6">
            <div className="relative aspect-[4/3] w-full overflow-hidden sm:aspect-[16/10] lg:aspect-[5/4] lg:rounded-l-[2.5rem]">
              <img
                src={homepage.hero_image_url || '/images/hero-lumiere.jpg'}
                alt="Lumière Makeup luxury collection and model"
                fetchPriority="high"
                loading="eager"
                className="h-full w-full object-cover object-right"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-0 hidden w-24 bg-gradient-to-r from-[#F4D5D5] to-transparent lg:block"
              />
            </div>
          </div>
        </div>
      </section>

      {/* D. Benefits Section */}
      <section aria-label="Store Benefits" className="border-b border-[#F1DFDF] bg-white">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-3.5 px-4 py-5 min-[420px]:grid-cols-2 sm:gap-4 sm:px-6 sm:py-6 lg:grid-cols-4">
          <div className="flex items-center gap-3 rounded-xl px-2 py-1">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#FBF0F0] text-[#965C59]">
              <Truck className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-sm font-semibold text-[#292020]">Free Shipping</p>
              <p className="text-xs text-[#6B5757]">
                On orders over {formatPKR(settings.free_shipping_threshold_pkr, settings.currency_symbol)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-xl px-2 py-1">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#FBF0F0] text-[#965C59]">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-sm font-semibold text-[#292020]">Secure Payments</p>
              <p className="text-xs text-[#6B5757]">Cash on Delivery & Online Pay</p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-xl px-2 py-1">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#FBF0F0] text-[#965C59]">
              <RotateCcw className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-sm font-semibold text-[#292020]">Easy Returns</p>
              <p className="text-xs text-[#6B5757]">Hassle-free within 7 days</p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-xl px-2 py-1">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#FBF0F0] text-[#965C59]">
              <Headphones className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-sm font-semibold text-[#292020]">Customer Support</p>
              <p className="text-xs text-[#6B5757]">Beauty shade advice & care</p>
            </div>
          </div>
        </div>
      </section>

      {/* E. Shop by Category */}
      <section aria-labelledby="categories-heading" className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
        <div className="text-center">
          <h2
            id="categories-heading"
            className="section-divider-heading font-serif-luxury text-2xl font-semibold uppercase tracking-[0.14em] text-[#292020] sm:text-3xl sm:tracking-[0.18em]"
          >
            Shop by Category
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-xs text-[#6B5757] sm:mt-2.5 sm:text-sm">
            Curated beauty essentials crafted for effortless everyday glam and bridal radiance.
          </p>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:mt-8 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 lg:gap-5">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/shop?category=${cat.slug}`}
              className="group overflow-hidden rounded-2xl border border-[#F1DFDF] bg-white p-2.5 shadow-xs transition duration-200 hover:-translate-y-1 hover:border-[#E9B7B8] hover:shadow-[0_12px_28px_-12px_rgba(183,123,120,0.35)] sm:p-3"
            >
              <div className="aspect-[4/3] w-full overflow-hidden rounded-xl bg-[#FBF0F0]">
                <img
                  src={cat.image_url}
                  alt={cat.name}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </div>
              <div className="pt-2.5 text-center sm:pt-3">
                <h3 className="font-serif-luxury text-base font-semibold text-[#292020] sm:text-lg">
                  {cat.name}
                </h3>
                <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-medium text-[#965C59] sm:text-xs">
                  Shop Now <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* G. Professional Makeup Model Video Section */}
      <VideoShowcase homepage={homepage} />

      {/* F. Best Sellers */}
      {fallbackProducts.length > 0 && (
        <BestsellersCarousel
          products={fallbackProducts}
          currencySymbol={settings.currency_symbol}
          title={homepage.bestsellers_title || 'Bestsellers'}
          subtitle={homepage.bestsellers_subtitle}
        />
      )}

      {/* H. New Arrivals */}
      {recentProducts.length > 0 && (
        <section aria-labelledby="new-arrivals-heading" className="border-y border-[#F1DFDF] bg-[#FBF0F0]/70">
          <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
            <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <h2
                  id="new-arrivals-heading"
                  className="font-serif-luxury text-2xl font-semibold uppercase tracking-[0.14em] text-[#292020] sm:text-3xl sm:tracking-[0.16em]"
                >
                  {homepage.new_arrivals_title || 'New Arrivals'}
                </h2>
                <p className="mt-1 text-xs text-[#6B5757] sm:text-sm">
                  {homepage.new_arrivals_subtitle}
                </p>
              </div>
              <Link
                href="/shop?newArrival=1"
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#B77B78] bg-white px-5 py-2 text-xs font-semibold uppercase tracking-wider text-[#965C59] transition hover:bg-[#B77B78] hover:text-white"
              >
                View All New Arrivals <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-3 sm:mt-8 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
              {recentProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  currencySymbol={settings.currency_symbol}
                />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Extra Storefront Collection (shows any published products not marked Bestseller/New Arrival) */}
      {extraProducts.length > 0 && (
        <section aria-labelledby="collection-heading" className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2
                id="collection-heading"
                className="font-serif-luxury text-2xl font-semibold uppercase tracking-[0.14em] text-[#292020] sm:text-3xl sm:tracking-[0.16em]"
              >
                Signature Collection
              </h2>
              <p className="mt-1 text-xs text-[#6B5757] sm:text-sm">
                More luxury essentials available now across Pakistan.
              </p>
            </div>
            <Link
              href="/shop"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#B77B78] bg-white px-5 py-2 text-xs font-semibold uppercase tracking-wider text-[#965C59] transition hover:bg-[#B77B78] hover:text-white"
            >
              Browse Full Catalog <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3 sm:mt-8 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
            {extraProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                currencySymbol={settings.currency_symbol}
              />
            ))}
          </div>
        </section>
      )}

      {/* I. Promotional Banner */}
      <section aria-labelledby="promo-banner-heading" className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
        <div className="relative overflow-hidden rounded-3xl border border-[#EEDBDB] bg-[#FFF9F5] shadow-[0_16px_40px_-20px_rgba(41,32,32,0.22)] sm:rounded-[2rem]">
          <img
            src={homepage.promo_image_url || '/images/promo-banner.png'}
            alt={homepage.promo_heading}
            loading="lazy"
            className="hidden h-full w-full object-cover object-right lg:absolute lg:inset-0 lg:block"
          />
          <div className="relative z-10 grid items-center lg:grid-cols-12">
            <div className="bg-gradient-to-r from-[#FFF9F5]/95 via-[#FFF9F5]/90 to-transparent p-5 sm:p-10 lg:col-span-6 lg:p-12 lg:py-16">
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#965C59] sm:text-xs sm:tracking-[0.24em]">
                {homepage.promo_eyebrow}
              </p>
              <h2
                id="promo-banner-heading"
                className="mt-2.5 font-serif-luxury text-[clamp(1.65rem,1.2rem+2vw,2.5rem)] font-semibold leading-tight text-[#292020] sm:mt-3"
              >
                {homepage.promo_heading}
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-[#574545] sm:mt-3 sm:text-base">
                {homepage.promo_description}
              </p>
              <div className="mt-5 flex flex-col gap-3 min-[420px]:flex-row min-[420px]:flex-wrap sm:mt-6">
                <Link href={homepage.promo_cta_link || '/shop'} className="btn-luxury-dark w-full min-[420px]:w-auto">
                  <span>{homepage.promo_cta_text || 'Explore Collection'}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/reviews"
                  className="inline-flex min-h-[46px] w-full items-center justify-center rounded-full border border-[#B77B78] bg-white/85 px-6 text-sm font-semibold text-[#292020] transition hover:bg-white min-[420px]:w-auto"
                >
                  Share Your Review
                </Link>
              </div>
            </div>
            <div className="aspect-[16/10] w-full overflow-hidden lg:hidden">
              <img
                src={homepage.promo_image_url || '/images/promo-banner.png'}
                alt={homepage.promo_heading}
                loading="lazy"
                className="h-full w-full object-cover object-right"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Private Feedback CTA (No reviews displayed on homepage) */}
      <section aria-labelledby="feedback-cta-heading" className="mx-auto max-w-7xl px-4 pb-10 sm:px-6 sm:pb-14">
        <div className="flex flex-col items-center justify-between gap-5 rounded-3xl border border-[#EEDBDB] bg-[#FBF0F0] px-5 py-6 text-center sm:flex-row sm:gap-6 sm:px-8 sm:py-8 sm:text-left">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#965C59] sm:text-xs">
              Customer Care & Feedback
            </p>
            <h2
              id="feedback-cta-heading"
              className="mt-1 font-serif-luxury text-xl font-semibold text-[#292020] sm:text-3xl"
            >
              Tried Lumière Makeup? Share Your Review
            </h2>
            <p className="mt-1 text-xs text-[#5D4B4B] sm:text-sm">
              Submit your star rating and feedback directly to our beauty team. All submissions remain private during moderation.
            </p>
          </div>
          <Link href="/reviews" className="btn-luxury-rose w-full shrink-0 sm:w-auto">
            <span>Write a Review</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>
    </StorefrontShell>
  );
}
