import { revalidatePath } from 'next/cache';
import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { ensureSeeded } from '@/lib/seed';
import { verifySameOriginMutation } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  if (!verifySameOriginMutation(req)) {
    return NextResponse.json({ error: 'Invalid origin' }, { status: 403 });
  }
  ensureSeeded();
  try {
    const body = await req.json();
    const productId = Number(body.productId);
    const customerName = String(body.customerName || '').trim();
    const customerEmail = String(body.customerEmail || '').trim().toLowerCase();
    const rating = Math.round(Number(body.rating));
    const title = String(body.title || '').trim().slice(0, 120);
    const comment = String(body.comment || '').trim().slice(0, 2000);

    if (!Number.isFinite(productId) || productId <= 0) {
      return NextResponse.json({ error: 'Please select a product.' }, { status: 400 });
    }
    if (!customerName || customerName.length < 2) {
      return NextResponse.json({ error: 'Please enter your name.' }, { status: 400 });
    }
    if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
      return NextResponse.json({ error: 'Please provide a rating from 1 to 5 stars.' }, { status: 400 });
    }
    if (!comment || comment.length < 5) {
      return NextResponse.json({ error: 'Please write a short review.' }, { status: 400 });
    }

    const db = getDb();
    const prod = db.prepare(`SELECT id FROM products WHERE id = ?`).get(productId) as { id: number } | undefined;
    if (!prod) {
      return NextResponse.json({ error: 'Selected product was not found.' }, { status: 404 });
    }

    // Always saved as 'pending' so reviews never appear publicly until admin approves
    const now = new Date().toISOString();
    const info = db
      .prepare(
        `INSERT INTO reviews (product_id, customer_name, customer_email, rating, title, comment, status, created_at)
         VALUES (?, ?, ?, ?, ?, ?, 'pending', ?)`
      )
      .run(productId, customerName, customerEmail, rating, title, comment, now);

    revalidatePath('/admin');

    return NextResponse.json({
      reviewId: Number(info.lastInsertRowid),
      status: 'pending',
      message: 'Thank you! Your feedback has been submitted to our beauty team for moderation.',
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unable to submit review' },
      { status: 500 }
    );
  }
}
