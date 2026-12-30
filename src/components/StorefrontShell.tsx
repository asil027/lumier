'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import type { Category, HomepageContent, OpeningHour, StoreSettings } from '@/lib/types';
import { subscribeCatalogChanged } from '@/lib/live-sync';
import { StoreProvider } from './StoreContext';
import { SiteHeader } from './SiteHeader';
import { SiteFooter } from './SiteFooter';

export function StorefrontShell({
  settings,
  homepage,
  openingHours,
  categories,
  children,
}: {
  settings: StoreSettings;
  homepage: HomepageContent;
  openingHours: OpeningHour[];
  categories: Category[];
  children: React.ReactNode;
}) {
  const router = useRouter();

  useEffect(() => {
    return subscribeCatalogChanged(() => {
      router.refresh();
    }, 0);
  }, [router]);

  return (
    <StoreProvider>
      <div className="flex min-h-dvh flex-col">
        <SiteHeader
          settings={settings}
          homepage={homepage}
          openingHours={openingHours}
          categories={categories}
        />
        <main id="main-content" className="flex-1">
          {children}
        </main>
        <SiteFooter settings={settings} homepage={homepage} openingHours={openingHours} />
      </div>
    </StoreProvider>
  );
}
