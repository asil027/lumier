import { revalidatePath } from 'next/cache';
import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getAuthenticatedAdmin, verifySameOriginMutation } from '@/lib/auth';
import { getOrdersAdmin } from '@/lib/queries';

export const dynamic = 'force-dynamic';

const VALID_STATUSES = new Set(['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled']);

export async function GET(req: NextRequest) {
  const admin = await getAuthenticatedAdmin();
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const status = new URL(req.url).searchParams.get('status') || undefined;
  return NextResponse.json(
    { orders: getOrdersAdmin(status) },
    { headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate' } }
  );
}

export async function PATCH(req: NextRequest) {
  if (!verifySameOriginMutation(req)) return NextResponse.json({ error: 'Invalid origin' }, { status: 403 });
  const admin = await getAuthenticatedAdmin();
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await req.json();
  const orderId = Number(body.orderId);
  const status = String(body.status || '');
  const paymentStatus = body.payment_status ? String(body.payment_status) : undefined;

  if (!Number.isFinite(orderId) || !VALID_STATUSES.has(status)) {
    return NextResponse.json({ error: 'Valid orderId and status are required' }, { status: 400 });
  }

  const db = getDb();
  const now = new Date().toISOString();
  if (paymentStatus) {
    db.prepare(`UPDATE orders SET status = ?, payment_status = ?, updated_at = ? WHERE id = ?`).run(
      status,
      paymentStatus,
      now,
      orderId
    );
  } else {
    db.prepare(`UPDATE orders SET status = ?, updated_at = ? WHERE id = ?`).run(status, now, orderId);
  }
  revalidatePath('/admin');
  revalidatePath('/account');
  return NextResponse.json({ orders: getOrdersAdmin() });
}
