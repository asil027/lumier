import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getWishlistProducts } from '@/lib/queries';
import { resolveWishlistOwnerKey, attachGuestCookie } from '@/lib/cart-server';
import { GUEST_TOKEN_COOKIE, verifySameOriginMutation } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  const { ownerKey } = await resolveWishlistOwnerKey(false);
  const items = ownerKey ? getWishlistProducts(ownerKey) : [];
  return NextResponse.json(
    { items },
    { headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate' } }
  );
}

export async function POST(req: NextRequest) {
  if (!verifySameOriginMutation(req)) {
    return NextResponse.json({ error: 'Invalid origin' }, { status: 403 });
  }
  const body = await req.json();
  const productId = Number(body.productId);
  if (!Number.isFinite(productId) || productId <= 0) {
    return NextResponse.json({ error: 'Valid productId required' }, { status: 400 });
  }

  const { ownerKey, newGuestToken, customerId } = await resolveWishlistOwnerKey(true);
  if (!ownerKey) {
    return NextResponse.json({ error: 'Unable to resolve wishlist' }, { status: 500 });
  }

  const db = getDb();
  const existing = db
    .prepare(`SELECT id FROM wishlists WHERE owner_key = ? AND product_id = ?`)
    .get(ownerKey, productId) as { id: number } | undefined;

  let saved = false;
  if (existing) {
    db.prepare(`DELETE FROM wishlists WHERE id = ?`).run(existing.id);
    saved = false;
  } else {
    db.prepare(
      `INSERT INTO wishlists (owner_key, customer_id, product_id, created_at) VALUES (?, ?, ?, ?)`
    ).run(ownerKey, customerId, productId, new Date().toISOString());
    saved = true;
  }

  const items = getWishlistProducts(ownerKey);
  const res = NextResponse.json({ saved, items });
  if (newGuestToken) {
    attachGuestCookie(res, GUEST_TOKEN_COOKIE, newGuestToken);
  }
  return res;
}
