import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getCartItems } from '@/lib/queries';
import { resolveCartId, attachGuestCookie, CART_COOKIE_NAME } from '@/lib/cart-server';
import { verifySameOriginMutation } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  const { cartId } = await resolveCartId(false);
  const items = cartId ? getCartItems(cartId) : [];
  return NextResponse.json(
    { items },
    { headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate' } }
  );
}

export async function POST(req: NextRequest) {
  if (!verifySameOriginMutation(req)) {
    return NextResponse.json({ error: 'Invalid origin' }, { status: 403 });
  }
  try {
    const body = await req.json();
    const productId = Number(body.productId);
    const variantId = body.variantId ? Number(body.variantId) : null;
    const quantity = Math.max(1, Math.min(50, Number(body.quantity) || 1));

    if (!Number.isFinite(productId) || productId <= 0) {
      return NextResponse.json({ error: 'Valid productId is required' }, { status: 400 });
    }

    const db = getDb();
    const product = db
      .prepare(`SELECT id, stock, is_published FROM products WHERE id = ?`)
      .get(productId) as { id: number; stock: number; is_published: number } | undefined;

    if (!product || !product.is_published) {
      return NextResponse.json({ error: 'Product not available' }, { status: 404 });
    }

    let resolvedVariantId: number | null = variantId;
    let availableStock = product.stock;
    if (resolvedVariantId) {
      const variant = db
        .prepare(`SELECT id, stock FROM product_variants WHERE id = ? AND product_id = ?`)
        .get(resolvedVariantId, productId) as { id: number; stock: number } | undefined;
      if (!variant) {
        return NextResponse.json({ error: 'Selected shade is invalid' }, { status: 400 });
      }
      availableStock = variant.stock;
    } else {
      const firstVariant = db
        .prepare(`SELECT id, stock FROM product_variants WHERE product_id = ? ORDER BY id ASC LIMIT 1`)
        .get(productId) as { id: number; stock: number } | undefined;
      if (firstVariant) {
        resolvedVariantId = firstVariant.id;
        availableStock = firstVariant.stock;
      }
    }

    if (availableStock <= 0) {
      return NextResponse.json({ error: 'This shade is currently out of stock' }, { status: 400 });
    }

    const { cartId, newCookieToken } = await resolveCartId(true);
    if (!cartId) {
      return NextResponse.json({ error: 'Unable to initialize cart' }, { status: 500 });
    }

    const now = new Date().toISOString();
    const existing = db
      .prepare(
        `SELECT id, quantity FROM cart_items WHERE cart_id = ? AND product_id = ? AND (variant_id IS ? OR variant_id = ?)`
      )
      .get(cartId, productId, resolvedVariantId, resolvedVariantId) as
      | { id: number; quantity: number }
      | undefined;

    if (existing) {
      const nextQty = Math.min(availableStock, existing.quantity + quantity);
      db.prepare(`UPDATE cart_items SET quantity = ? WHERE id = ?`).run(nextQty, existing.id);
    } else {
      const cappedQty = Math.min(availableStock, quantity);
      db.prepare(
        `INSERT INTO cart_items (cart_id, product_id, variant_id, quantity, created_at) VALUES (?, ?, ?, ?, ?)`
      ).run(cartId, productId, resolvedVariantId, cappedQty, now);
    }
    db.prepare(`UPDATE carts SET updated_at = ? WHERE id = ?`).run(now, cartId);

    const items = getCartItems(cartId);
    const res = NextResponse.json({ items });
    if (newCookieToken) {
      attachGuestCookie(res, CART_COOKIE_NAME, newCookieToken);
    }
    return res;
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Cart error' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  if (!verifySameOriginMutation(req)) {
    return NextResponse.json({ error: 'Invalid origin' }, { status: 403 });
  }
  const { cartId } = await resolveCartId(false);
  if (!cartId) {
    return NextResponse.json({ items: [] });
  }
  const body = await req.json();
  const itemId = Number(body.itemId);
  const quantity = Number(body.quantity);
  const db = getDb();

  if (!Number.isFinite(itemId)) {
    return NextResponse.json({ error: 'Invalid itemId' }, { status: 400 });
  }

  if (quantity <= 0) {
    db.prepare(`DELETE FROM cart_items WHERE id = ? AND cart_id = ?`).run(itemId, cartId);
  } else {
    const capped = Math.min(50, Math.max(1, Math.floor(quantity)));
    db.prepare(`UPDATE cart_items SET quantity = ? WHERE id = ? AND cart_id = ?`).run(capped, itemId, cartId);
  }
  db.prepare(`UPDATE carts SET updated_at = ? WHERE id = ?`).run(new Date().toISOString(), cartId);
  return NextResponse.json({ items: getCartItems(cartId) });
}

export async function DELETE(req: NextRequest) {
  if (!verifySameOriginMutation(req)) {
    return NextResponse.json({ error: 'Invalid origin' }, { status: 403 });
  }
  const { cartId } = await resolveCartId(false);
  if (!cartId) {
    return NextResponse.json({ items: [] });
  }
  const url = new URL(req.url);
  const itemIdParam = url.searchParams.get('itemId');
  const db = getDb();
  if (itemIdParam) {
    db.prepare(`DELETE FROM cart_items WHERE id = ? AND cart_id = ?`).run(Number(itemIdParam), cartId);
  } else {
    db.prepare(`DELETE FROM cart_items WHERE cart_id = ?`).run(cartId);
  }
  return NextResponse.json({ items: getCartItems(cartId) });
}
