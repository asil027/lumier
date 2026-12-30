import { getProducts, getStoreBundle } from '@/lib/queries';
import { HomeLiveClient } from '@/components/HomeLiveClient';

export const dynamic = 'force-dynamic';

export default function HomePage() {
  const { settings, openingHours, homepage, categories } = getStoreBundle();
  const bestsellers = getProducts({ bestseller: true, limit: 24 });
  const newArrivals = getProducts({ newArrival: true, limit: 12 });
  const allProducts = getProducts({ limit: 50 });

  return (
    <HomeLiveClient
      initialSettings={settings}
      initialOpeningHours={openingHours}
      initialHomepage={homepage}
      initialCategories={categories}
      initialBestsellers={bestsellers}
      initialNewArrivals={newArrivals}
      initialAllProducts={allProducts}
    />
  );
}
