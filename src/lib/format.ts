export function formatPKR(amount: number, symbol = 'Rs.'): string {
  const rounded = Math.round(Number(amount) || 0);
  return `${symbol} ${rounded.toLocaleString('en-PK')}`;
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

export function discountPercent(price: number, discountPrice: number | null): number | null {
  if (!discountPrice || discountPrice >= price || price <= 0) return null;
  return Math.round(((price - discountPrice) / price) * 100);
}

export function effectivePrice(price: number, discountPrice: number | null, adjustment = 0): number {
  const base = discountPrice && discountPrice > 0 && discountPrice < price ? discountPrice : price;
  return Math.max(0, base + (adjustment || 0));
}

export function isYouTubeOrVimeo(url: string): { type: 'youtube' | 'vimeo' | 'direct'; embedUrl: string } {
  const trimmed = (url || '').trim();
  const ytMatch = trimmed.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/
  );
  if (ytMatch) {
    return { type: 'youtube', embedUrl: `https://www.youtube-nocookie.com/embed/${ytMatch[1]}?rel=0` };
  }
  const vimeoMatch = trimmed.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vimeoMatch) {
    return { type: 'vimeo', embedUrl: `https://player.vimeo.com/video/${vimeoMatch[1]}` };
  }
  return { type: 'direct', embedUrl: trimmed };
}

export function formatDatePKT(isoString: string): string {
  try {
    return new Intl.DateTimeFormat('en-PK', {
      timeZone: 'Asia/Karachi',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }).format(new Date(isoString));
  } catch {
    return isoString.slice(0, 10);
  }
}

export function getStoreOpenStatus(
  hours: Array<{ day_name: string; open_time: string; close_time: string; is_closed: number }>
): { todayName: string; isClosed: boolean; scheduleLabel: string } {
  const todayName = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Karachi',
    weekday: 'long',
  }).format(new Date());
  const match = hours.find((h) => h.day_name.toLowerCase() === todayName.toLowerCase());
  if (!match) {
    return { todayName, isClosed: false, scheduleLabel: '11:00 AM – 12:00 AM' };
  }
  if (match.is_closed) {
    return { todayName, isClosed: true, scheduleLabel: 'CLOSED' };
  }
  return {
    todayName,
    isClosed: false,
    scheduleLabel: `${match.open_time} – ${match.close_time}`,
  };
}
