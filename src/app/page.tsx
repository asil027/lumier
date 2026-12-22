import Link from 'next/link';
import { ArrowRight, Headphones, RotateCcw, ShieldCheck, Truck } from 'lucide-react';
import { getProducts, getStoreBundle } from '@/lib/queries';
import { formatPKR } from '@/lib/format';
import { StorefrontShell } from '@/components/StorefrontShell';
import { BestsellersCarousel } from '@/components/BestsellersCarousel';
import { VideoShowcase } from '@/components/VideoShowcase';
import { ProductCard } from '@/components/ProductCard';

export const dynamic = 'force-dynamic';

export default function HomePage() {
  const { settings, openingHours, homepage, categories } = getStoreBundle();
  const bestsellers = getProducts({ bestseller: true, limit: 8 });
  const newArrivals = getProducts({ newArrival: true, limit: 8 });
  const fallbackProducts = bestsellers.length === 0 ? getProducts({ limit: 8 }) : bestsellers;
  const recentProducts = newArrivals.length === 0 ? getProducts({ limit: 4 }) : newArrivals;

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
          <div className="relative z-10 px-6 py-12 sm:px-10 lg:col-span-6 lg:py-20">
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#7D4B49]">
              {homepage.hero_eyebrow}
            </p>
            <h1 className="mt-4 font-serif-luxury text-[clamp(2.35rem,4.4vw,4rem)] font-semibold leading-[1.06] text-[#292020]">
              {homepage.hero_heading}
            </h1>
            <p className="mt-4 max-w-md text-base leading-relaxed text-[#4C3939] sm:text-lg">
              {homepage.hero_subtitle}
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3.5">
              <Link href={homepage.hero_cta_link || '/shop'} className="btn-luxury-dark">
                <span>{homepage.hero_cta_text || 'Shop Now'}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/shop?bestseller=1"
                className="inline-flex min-h-[46px] items-center justify-center rounded-full border border-[#292020]/25 bg-white/70 px-6 text-sm font-semibold text-[#292020] backdrop-blur transition hover:bg-white"
              >
                Explore Bestsellers
              </Link>
            </div>
          </div>

          {/* Hero Model & Cosmetics Composition */}
          <div className="relative lg:col-span-6">
            <div className="relative aspect-[16/10] w-full overflow-hidden lg:aspect-[5/4] lg:rounded-l-[2.5rem]">
              <img
                src={homepage.hero_image_url || '/images/hero-lumiere.jpg'}
                alt="Lumière Makeup luxury collection and model"
                fetchPriority="high"
                loading="eager"
                className="h-full w-full object-cover object-right"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-[#F4D5D5] to-transparent hidden lg:block"
              />
            </div>
          </div>
        </div>
      </section>

      {/* D. Benefits Section */}
      <section aria-label="Store Benefits" className="border-b border-[#F1DFDF] bg-white">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-4 px-4 py-6 sm:px-6 lg:grid-cols-4">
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
      <section aria-labelledby="categories-heading" className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="text-center">
          <h2
            id="categories-heading"
            className="section-divider-heading font-serif-luxury text-2xl font-semibold uppercase tracking-[0.18em] text-[#292020] sm:text-3xl"
          >
            Shop by Category
          </h2>
          <p className="mx-auto mt-2.5 max-w-xl text-sm text-[#6B5757]">
            Curated beauty essentials crafted for effortless everyday glam and bridal radiance.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/shop?category=${cat.slug}`}
              className="group overflow-hidden rounded-2xl border border-[#F1DFDF] bg-white p-3 shadow-xs transition duration-200 hover:-translate-y-1 hover:border-[#E9B7B8] hover:shadow-[0_12px_28px_-12px_rgba(183,123,120,0.35)]"
            >
              <div className="aspect-[4/3] w-full overflow-hidden rounded-xl bg-[#FBF0F0]">
                <img
                  src={cat.image_url}
                  alt={cat.name}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </div>
              <div className="pt-3 text-center">
                <h3 className="font-serif-luxury text-lg font-semibold text-[#292020]">
                  {cat.name}
                </h3>
                <p className="mt-0.5 inline-flex items-center gap-1 text-xs font-medium text-[#965C59]">
                  Shop Now <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* G. Professional Makeup Model Video Section */}
      <VideoShowcase homepage={homepage} />

      {/* F. Best Sellers */}
      <BestsellersCarousel
        products={fallbackProducts}
        currencySymbol={settings.currency_symbol}
        title={homepage.bestsellers_title || 'Bestsellers'}
        subtitle={homepage.bestsellers_subtitle}
      />

      {/* H. New Arrivals */}
      <section aria-labelledby="new-arrivals-heading" className="border-y border-[#F1DFDF] bg-[#FBF0F0]/70">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
          <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
            <div>
              <h2
                id="new-arrivals-heading"
                className="font-serif-luxury text-2xl font-semibold uppercase tracking-[0.16em] text-[#292020] sm:text-3xl"
              >
                {homepage.new_arrivals_title || 'New Arrivals'}
              </h2>
              <p className="mt-1 text-sm text-[#6B5757]">
                {homepage.new_arrivals_subtitle}
              </p>
            </div>
            <Link
              href="/shop?newArrival=1"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#B77B78] bg-white px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#965C59] transition hover:bg-[#B77B78] hover:text-white"
            >
              View All New Arrivals <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {recentProducts.slice(0, 4).map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                currencySymbol={settings.currency_symbol}
              />
            ))}
          </div>
        </div>
      </section>

      {/* I. Promotional Banner */}
      <section aria-labelledby="promo-banner-heading" className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="relative overflow-hidden rounded-[2rem] border border-[#EEDBDB] bg-[#FFF9F5] shadow-[0_16px_40px_-20px_rgba(41,32,32,0.22)]">
          <img
            src={homepage.promo_image_url || '/images/promo-banner.png'}
            alt={homepage.promo_heading}
            loading="lazy"
            className="hidden h-full w-full object-cover object-right lg:absolute lg:inset-0 lg:block"
          />
          <div className="relative z-10 grid items-center lg:grid-cols-12">
            <div className="bg-gradient-to-r from-[#FFF9F5]/95 via-[#FFF9F5]/90 to-transparent p-8 sm:p-12 lg:col-span-6 lg:py-16">
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#965C59]">
                {homepage.promo_eyebrow}
              </p>
              <h2
                id="promo-banner-heading"
                className="mt-3 font-serif-luxury text-3xl font-semibold leading-tight text-[#292020] sm:text-4xl"
              >
                {homepage.promo_heading}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#574545] sm:text-base">
                {homepage.promo_description}
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link href={homepage.promo_cta_link || '/shop'} className="btn-luxury-dark">
                  <span>{homepage.promo_cta_text || 'Explore Collection'}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/reviews"
                  className="inline-flex min-h-[46px] items-center justify-center rounded-full border border-[#B77B78] bg-white/85 px-6 text-sm font-semibold text-[#292020] transition hover:bg-white"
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
      <section aria-labelledby="feedback-cta-heading" className="mx-auto max-w-7xl px-4 pb-14 sm:px-6">
        <div className="flex flex-col items-center justify-between gap-6 rounded-3xl border border-[#EEDBDB] bg-[#FBF0F0] px-8 py-8 text-center sm:flex-row sm:text-left">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#965C59]">
              Customer Care & Feedback
            </p>
            <h2
              id="feedback-cta-heading"
              className="mt-1 font-serif-luxury text-2xl font-semibold text-[#292020] sm:text-3xl"
            >
              Tried Lumière Makeup? Share Your Review
            </h2>
            <p className="mt-1 text-sm text-[#5D4B4B]">
              Submit your star rating and feedback directly to our beauty team. All submissions remain private during moderation.
            </p>
          </div>
          <Link href="/reviews" className="btn-luxury-rose shrink-0">
            <span>Write a Review</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>
    </StorefrontShell>
  );
}
