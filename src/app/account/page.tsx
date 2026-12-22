import { getStoreBundle } from '@/lib/queries';
import { StorefrontShell } from '@/components/StorefrontShell';
import { AccountClient } from './AccountClient';

export const dynamic = 'force-dynamic';

export default function AccountPage() {
  const { settings, openingHours, homepage, categories } = getStoreBundle();
  return (
    <StorefrontShell
      settings={settings}
      homepage={homepage}
      openingHours={openingHours}
      categories={categories}
    >
      <AccountClient settings={settings} />
    </StorefrontShell>
  );
}
