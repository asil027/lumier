'use client';

const CHANNEL_NAME = 'lumiere-catalog-sync';
const STORAGE_KEY = 'lumiere_catalog_sync_ts';

/**
 * Broadcasts a storefront/catalog change across open tabs (same browser) so the
 * homepage, shop, cart, and admin dashboard stay immediately synchronized.
 */
export function notifyCatalogChanged() {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, String(Date.now()));
  } catch {
    // ignore storage errors in restricted contexts
  }
  if (typeof BroadcastChannel !== 'undefined') {
    try {
      const ch = new BroadcastChannel(CHANNEL_NAME);
      ch.postMessage({ type: 'refresh', ts: Date.now() });
      ch.close();
    } catch {
      // ignore BroadcastChannel errors
    }
  }
}

/**
 * Subscribes to cross-tab broadcasts, tab focus/visibility events, and an
 * optional polling interval while visible.
 */
export function subscribeCatalogChanged(onChange: () => void, pollMs = 5000): () => void {
  if (typeof window === 'undefined') return () => {};

  let channel: BroadcastChannel | null = null;
  if (typeof BroadcastChannel !== 'undefined') {
    try {
      channel = new BroadcastChannel(CHANNEL_NAME);
      channel.onmessage = () => onChange();
    } catch {
      channel = null;
    }
  }

  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) onChange();
  };
  const onFocus = () => onChange();
  const onPageShow = () => onChange();
  const onVisibility = () => {
    if (document.visibilityState === 'visible') onChange();
  };

  window.addEventListener('storage', onStorage);
  window.addEventListener('focus', onFocus);
  window.addEventListener('pageshow', onPageShow);
  document.addEventListener('visibilitychange', onVisibility);

  const timer =
    pollMs > 0
      ? window.setInterval(() => {
          if (document.visibilityState === 'visible') onChange();
        }, pollMs)
      : null;

  return () => {
    window.removeEventListener('storage', onStorage);
    window.removeEventListener('focus', onFocus);
    window.removeEventListener('pageshow', onPageShow);
    document.removeEventListener('visibilitychange', onVisibility);
    if (timer !== null) window.clearInterval(timer);
    if (channel) {
      try {
        channel.close();
      } catch {
        // ignore
      }
    }
  };
}
