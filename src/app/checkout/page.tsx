import { getStoreBundle } from '@/lib/queries';
import { StorefrontShell } from '@/components/StorefrontShell';
import { CheckoutClient } from './CheckoutClient';

export const dynamic = 'force-dynamic';

export default function CheckoutPage() {
  const { settings, openingHours, homepage, categories } = getStoreBundle();
  return (
    <StorefrontShell
      settings={settings}
      homepage={homepage}
      openingHours={openingHours}
      categories={categories}
    >
      <CheckoutClient settings={settings} />
    </StorefrontShell>
  );
}
