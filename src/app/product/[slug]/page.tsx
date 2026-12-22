import { notFound } from 'next/navigation';
import {
  getApprovedReviewsForProduct,
  getProductBySlug,
  getProducts,
  getStoreBundle,
} from '@/lib/queries';
import { StorefrontShell } from '@/components/StorefrontShell';
import { ProductDetailClient } from './ProductDetailClient';

export const dynamic = 'force-dynamic';

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = getProductBySlug(slug);
  if (!product) {
    notFound();
  }

  const { settings, openingHours, homepage, categories } = getStoreBundle();
  const reviews = settings.show_approved_reviews_on_product
    ? getApprovedReviewsForProduct(product.id)
    : [];
  const related = getProducts({ limit: 5 })
    .filter((p) => p.id !== product.id)
    .slice(0, 4);

  return (
    <StorefrontShell
      settings={settings}
      homepage={homepage}
      openingHours={openingHours}
      categories={categories}
    >
      <ProductDetailClient
        product={product}
        reviews={reviews}
        settings={settings}
        relatedProducts={related}
      />
    </StorefrontShell>
  );
}
