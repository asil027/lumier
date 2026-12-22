import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import type { NextResponse } from 'next/server';
import { getDb } from './db';
import { ensureSeeded } from './seed';
import { getAuthenticatedCustomer, GUEST_TOKEN_COOKIE } from './auth';

export const CART_COOKIE_NAME = 'lumiere_cart_sid';

export async function resolveCartId(createIfMissing = false): Promise<{
  cartId: string | null;
  newCookieToken: string | null;
  customerId: number | null;
}> {
  ensureSeeded();
  const db = getDb();
  const customer = await getAuthenticatedCustomer();
  const cookieStore = await cookies();
  const cookieCart = cookieStore.get(CART_COOKIE_NAME)?.value;

  if (customer) {
    const custCartId = `customer:${customer.id}`;
    const existingCust = db.prepare(`SELECT id FROM carts WHERE id = ?`).get(custCartId) as { id: string } | undefined;
    const now = new Date().toISOString();
    if (!existingCust) {
      db.prepare(`INSERT INTO carts (id, customer_id, updated_at) VALUES (?, ?, ?)`).run(
        custCartId,
        customer.id,
        now
      );
    }
    // Merge guest cart items if guest cookie exists and differs
    if (cookieCart && cookieCart !== custCartId) {
      const guestItems = db
        .prepare(`SELECT product_id, variant_id, quantity FROM cart_items WHERE cart_id = ?`)
        .all(cookieCart) as Array<{ product_id: number; variant_id: number | null; quantity: number }>;
      for (const item of guestItems) {
        const match = db
          .prepare(
            `SELECT id, quantity FROM cart_items WHERE cart_id = ? AND product_id = ? AND (variant_id IS ? OR variant_id = ?)`
          )
          .get(custCartId, item.product_id, item.variant_id, item.variant_id) as
          | { id: number; quantity: number }
          | undefined;
        if (match) {
          db.prepare(`UPDATE cart_items SET quantity = ? WHERE id = ?`).run(match.quantity + item.quantity, match.id);
        } else {
          db.prepare(
            `INSERT INTO cart_items (cart_id, product_id, variant_id, quantity, created_at) VALUES (?, ?, ?, ?, ?)`
          ).run(custCartId, item.product_id, item.variant_id, item.quantity, now);
        }
      }
      db.prepare(`DELETE FROM carts WHERE id = ?`).run(cookieCart);
    }
    return { cartId: custCartId, newCookieToken: null, customerId: customer.id };
  }

  if (cookieCart) {
    const existing = db.prepare(`SELECT id FROM carts WHERE id = ?`).get(cookieCart) as { id: string } | undefined;
    if (existing) {
      return { cartId: existing.id, newCookieToken: null, customerId: null };
    }
  }

  if (!createIfMissing) {
    return { cartId: null, newCookieToken: null, customerId: null };
  }

  const freshId = `guest:${crypto.randomBytes(16).toString('hex')}`;
  const now = new Date().toISOString();
  db.prepare(`INSERT INTO carts (id, customer_id, updated_at) VALUES (?, NULL, ?)`).run(freshId, now);
  return { cartId: freshId, newCookieToken: freshId, customerId: null };
}

export async function resolveWishlistOwnerKey(createIfMissing = false): Promise<{
  ownerKey: string | null;
  newGuestToken: string | null;
  customerId: number | null;
}> {
  const customer = await getAuthenticatedCustomer();
  if (customer) {
    return { ownerKey: `customer:${customer.id}`, newGuestToken: null, customerId: customer.id };
  }
  const cookieStore = await cookies();
  const existing = cookieStore.get(GUEST_TOKEN_COOKIE)?.value;
  if (existing) {
    return { ownerKey: `guest:${existing}`, newGuestToken: null, customerId: null };
  }
  if (!createIfMissing) {
    return { ownerKey: null, newGuestToken: null, customerId: null };
  }
  const token = crypto.randomBytes(16).toString('hex');
  return { ownerKey: `guest:${token}`, newGuestToken: token, customerId: null };
}

export function attachGuestCookie(res: NextResponse, name: string, value: string) {
  res.cookies.set(name, value, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
  });
}
