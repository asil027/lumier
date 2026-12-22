import { getStoreBundle } from '@/lib/queries';
import { StorefrontShell } from '@/components/StorefrontShell';
import { WishlistClient } from './WishlistClient';

export const dynamic = 'force-dynamic';

export default function WishlistPage() {
  const { settings, openingHours, homepage, categories } = getStoreBundle();
  return (
    <StorefrontShell
      settings={settings}
      homepage={homepage}
      openingHours={openingHours}
      categories={categories}
    >
      <WishlistClient settings={settings} />
    </StorefrontShell>
  );
}
