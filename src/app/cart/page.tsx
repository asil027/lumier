import { getStoreBundle } from '@/lib/queries';
import { StorefrontShell } from '@/components/StorefrontShell';
import { CartClient } from './CartClient';

export const dynamic = 'force-dynamic';

export default function CartPage() {
  const { settings, openingHours, homepage, categories } = getStoreBundle();
  return (
    <StorefrontShell
      settings={settings}
      homepage={homepage}
      openingHours={openingHours}
      categories={categories}
    >
      <CartClient settings={settings} />
    </StorefrontShell>
  );
}
