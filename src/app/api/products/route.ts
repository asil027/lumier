import { NextRequest, NextResponse } from 'next/server';
import { getProducts, getProductBySlug, getApprovedReviewsForProduct, getStoreBundle } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const slug = url.searchParams.get('slug');
  if (slug) {
    const product = getProductBySlug(slug);
    if (!product) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    }
    const { settings } = getStoreBundle();
    const approvedReviews = settings.show_approved_reviews_on_product
      ? getApprovedReviewsForProduct(product.id)
      : [];
    return NextResponse.json({ product, reviews: approvedReviews });
  }

  const categorySlug = url.searchParams.get('category') || undefined;
  const search = url.searchParams.get('q') || undefined;
  const bestseller = url.searchParams.get('bestseller') === '1';
  const newArrival = url.searchParams.get('newArrival') === '1';
  const sort = url.searchParams.get('sort') || undefined;

  const products = getProducts({ categorySlug, search, bestseller, newArrival, sort });
  return NextResponse.json({ products });
}
