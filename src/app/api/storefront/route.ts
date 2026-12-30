import { NextRequest, NextResponse } from 'next/server';
import { getStoreBundle, getProducts } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const bundle = getStoreBundle();
  const url = new URL(req.url);
  const category = url.searchParams.get('category') || undefined;
  const search = url.searchParams.get('q') || undefined;
  const bestseller = url.searchParams.get('bestseller') === '1';
  const newArrival = url.searchParams.get('newArrival') === '1';
  const sort = url.searchParams.get('sort') || undefined;

  const products = getProducts({
    categorySlug: category,
    search,
    bestseller,
    newArrival,
    sort,
  });

  const bestsellers = getProducts({ bestseller: true, limit: 24 });
  const newArrivals = getProducts({ newArrival: true, limit: 12 });
  const allProducts = getProducts({ limit: 50 });

  return NextResponse.json(
    {
      ...bundle,
      products,
      bestsellers,
      newArrivals,
      allProducts,
    },
    {
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate',
      },
    }
  );
}
