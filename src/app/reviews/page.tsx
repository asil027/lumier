import { getProducts, getStoreBundle } from '@/lib/queries';
import { StorefrontShell } from '@/components/StorefrontShell';
import { ReviewsClient } from './ReviewsClient';

export const dynamic = 'force-dynamic';

export default async function ReviewsPage({
  searchParams,
}: {
  searchParams: Promise<{ productId?: string }>;
}) {
  const params = await searchParams;
  const { settings, openingHours, homepage, categories } = getStoreBundle();
  const products = getProducts();
  const initialProductId = params.productId ? Number(params.productId) : undefined;

  return (
    <StorefrontShell
      settings={settings}
      homepage={homepage}
      openingHours={openingHours}
      categories={categories}
    >
      <ReviewsClient products={products} initialProductId={initialProductId} />
    </StorefrontShell>
  );
}
