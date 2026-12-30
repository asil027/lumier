import { revalidatePath } from 'next/cache';
import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { ensureSeeded } from '@/lib/seed';
import {
  CUSTOMER_COOKIE_NAME,
  createSession,
  deleteSession,
  getAuthenticatedCustomer,
  hashPassword,
  setAuthCookie,
  verifyPassword,
  verifySameOriginMutation,
} from '@/lib/auth';
import { getCustomerOrders } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export async function GET() {
  ensureSeeded();
  const customer = await getAuthenticatedCustomer();
  if (!customer) {
    return NextResponse.json({ customer: null, orders: [] });
  }
  const orders = getCustomerOrders(customer.id);
  return NextResponse.json({ customer, orders });
}

export async function POST(req: NextRequest) {
  if (!verifySameOriginMutation(req)) {
    return NextResponse.json({ error: 'Invalid origin' }, { status: 403 });
  }
  ensureSeeded();
  try {
    const body = await req.json();
    const action = String(body.action || 'login');
    const db = getDb();

    if (action === 'logout') {
      const raw = req.cookies.get(CUSTOMER_COOKIE_NAME)?.value;
      deleteSession(raw);
      const res = NextResponse.json({ ok: true });
      setAuthCookie(res, CUSTOMER_COOKIE_NAME, '', 0, req);
      return res;
    }

    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');

    if (!email || !password) {
      return NextResponse.json({ error: 'Email and password are required.' }, { status: 400 });
    }

    if (action === 'register') {
      const fullName = String(body.fullName || '').trim();
      const phone = String(body.phone || '').trim();
      if (!fullName || password.length < 6) {
        return NextResponse.json(
          { error: 'Please provide your full name and a password of at least 6 characters.' },
          { status: 400 }
        );
      }
      const exists = db
        .prepare(`SELECT id, password_hash, default_address, default_city FROM customers WHERE LOWER(email) = LOWER(?)`)
        .get(email) as
        | { id: number; password_hash: string; default_address: string; default_city: string }
        | undefined;
      if (exists && exists.password_hash !== '') {
        return NextResponse.json({ error: 'An account with this email already exists.' }, { status: 409 });
      }
      const now = new Date().toISOString();
      let customerId: number;
      if (exists) {
        customerId = exists.id;
        db.prepare(
          `UPDATE customers SET full_name = ?, phone = CASE WHEN ? != '' THEN ? ELSE phone END, password_hash = ? WHERE id = ?`
        ).run(fullName, phone, phone, hashPassword(password), customerId);
        db.prepare(
          `UPDATE orders SET customer_id = ? WHERE LOWER(customer_email) = LOWER(?) AND customer_id IS NULL`
        ).run(customerId, email);
      } else {
        const info = db
          .prepare(
            `INSERT INTO customers (full_name, email, phone, password_hash, default_address, default_city, created_at)
             VALUES (?, ?, ?, ?, '', '', ?)`
          )
          .run(fullName, email, phone, hashPassword(password), now);
        customerId = Number(info.lastInsertRowid);
      }
      revalidatePath('/admin');
      const { rawToken } = createSession('customer', customerId, 14);
      const res = NextResponse.json({
        customer: {
          id: customerId,
          full_name: fullName,
          email,
          phone,
          default_address: exists?.default_address || '',
          default_city: exists?.default_city || '',
        },
      });
      setAuthCookie(res, CUSTOMER_COOKIE_NAME, rawToken, 60 * 60 * 24 * 14, req);
      return res;
    }

    const row = db
      .prepare(`SELECT * FROM customers WHERE email = ?`)
      .get(email) as
      | {
          id: number;
          full_name: string;
          email: string;
          phone: string;
          password_hash: string;
          default_address: string;
          default_city: string;
        }
      | undefined;

    if (!row || !verifyPassword(password, row.password_hash)) {
      return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
    }

    const { rawToken } = createSession('customer', row.id, 14);
    const res = NextResponse.json({
      customer: {
        id: row.id,
        full_name: row.full_name,
        email: row.email,
        phone: row.phone,
        default_address: row.default_address,
        default_city: row.default_city,
      },
    });
    setAuthCookie(res, CUSTOMER_COOKIE_NAME, rawToken, 60 * 60 * 24 * 14, req);
    return res;
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Authentication error' },
      { status: 500 }
    );
  }
}
