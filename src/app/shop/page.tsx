import Link from 'next/link';
import { getProducts, getStoreBundle } from '@/lib/queries';
import { StorefrontShell } from '@/components/StorefrontShell';
import { ProductCard } from '@/components/ProductCard';
import { ShopFilterBar } from './ShopFilterBar';

export const dynamic = 'force-dynamic';

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<{
    category?: string;
    q?: string;
    bestseller?: string;
    newArrival?: string;
    sort?: string;
  }>;
}) {
  const params = await searchParams;
  const { settings, openingHours, homepage, categories } = getStoreBundle();
  const categorySlug = params.category || undefined;
  const search = params.q || undefined;
  const bestseller = params.bestseller === '1';
  const newArrival = params.newArrival === '1';
  const sort = params.sort || 'featured';

  const products = getProducts({ categorySlug, search, bestseller, newArrival, sort });
  const activeCategory = categories.find((c) => c.slug === categorySlug);

  const pageHeading = activeCategory
    ? activeCategory.name
    : bestseller
      ? 'Bestsellers'
      : newArrival
        ? 'New Arrivals'
        : search
          ? `Search: "${search}"`
          : 'All Cosmetics';

  return (
    <StorefrontShell
      settings={settings}
      homepage={homepage}
      openingHours={openingHours}
      categories={categories}
    >
      <section className="border-b border-[#F1DFDF] bg-gradient-to-b from-[#FBF0F0] to-[#FFF9F5] px-4 py-8 sm:px-6 sm:py-10">
        <div className="mx-auto max-w-7xl">
          <nav aria-label="Breadcrumb" className="text-xs text-[#6B5757]">
            <Link href="/" className="hover:text-[#965C59]">
              Home
            </Link>
            <span className="mx-2">/</span>
            <span className="font-semibold text-[#292020]">{pageHeading}</span>
          </nav>

          <div className="mt-3 flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <h1 className="font-serif-luxury text-3xl font-semibold text-[#292020] sm:text-4xl">
                {pageHeading}
              </h1>
              <p className="mt-1.5 max-w-2xl text-sm text-[#6B5757]">
                {activeCategory?.description ||
                  'Browse luxury cruelty-free foundations, lipsticks, palettes, brushes, and setting sprays in PKR.'}
              </p>
            </div>
            <p className="text-xs font-medium text-[#6B5757]">
              Showing {products.length} {products.length === 1 ? 'product' : 'products'}
            </p>
          </div>

          {/* Filter pills & search */}
          <div className="mt-5 flex flex-col gap-4 md:mt-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="no-scrollbar flex flex-nowrap items-center gap-2 overflow-x-auto pb-1 md:flex-wrap md:overflow-visible md:pb-0">
              <Link
                href="/shop"
                className={`inline-flex shrink-0 whitespace-nowrap items-center rounded-full px-4 py-2 text-xs font-semibold transition ${
                  !categorySlug && !bestseller && !newArrival
                    ? 'bg-[#292020] text-white'
                    : 'border border-[#EEDBDB] bg-white text-[#292020] hover:border-[#B77B78]'
                }`}
              >
                All Products
              </Link>
              <Link
                href="/shop?bestseller=1"
                className={`inline-flex shrink-0 whitespace-nowrap items-center rounded-full px-4 py-2 text-xs font-semibold transition ${
                  bestseller
                    ? 'bg-[#292020] text-white'
                    : 'border border-[#EEDBDB] bg-white text-[#292020] hover:border-[#B77B78]'
                }`}
              >
                Best Sellers
              </Link>
              <Link
                href="/shop?newArrival=1"
                className={`inline-flex shrink-0 whitespace-nowrap items-center rounded-full px-4 py-2 text-xs font-semibold transition ${
                  newArrival
                    ? 'bg-[#292020] text-white'
                    : 'border border-[#EEDBDB] bg-white text-[#292020] hover:border-[#B77B78]'
                }`}
              >
                New Arrivals
              </Link>
              {categories.map((cat) => (
                <Link
                  key={cat.id}
                  href={`/shop?category=${cat.slug}`}
                  className={`inline-flex shrink-0 whitespace-nowrap items-center rounded-full px-4 py-2 text-xs font-semibold transition ${
                    categorySlug === cat.slug
                      ? 'bg-[#B77B78] text-white'
                      : 'border border-[#EEDBDB] bg-white text-[#292020] hover:border-[#B77B78]'
                  }`}
                >
                  {cat.name}
                </Link>
              ))}
            </div>

            <ShopFilterBar
              categorySlug={categorySlug}
              bestseller={bestseller}
              newArrival={newArrival}
              initialQuery={search || ''}
              initialSort={sort}
            />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12">
        {products.length === 0 ? (
          <div className="rounded-3xl border border-[#F1DFDF] bg-white p-10 text-center sm:p-12">
            <h2 className="font-serif-luxury text-2xl font-semibold text-[#292020]">
              No matching cosmetics found
            </h2>
            <p className="mt-2 text-sm text-[#6B5757]">
              Try clearing your filter or browsing our bestselling essentials.
            </p>
            <Link href="/shop" className="btn-luxury-rose mt-6">
              Browse Full Catalog
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
            {products.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                currencySymbol={settings.currency_symbol}
              />
            ))}
          </div>
        )}
      </section>
    </StorefrontShell>
  );
}
