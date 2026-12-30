import { revalidatePath } from 'next/cache';
import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getAuthenticatedAdmin, verifySameOriginMutation } from '@/lib/auth';
import { getReviewsAdmin } from '@/lib/queries';

export const dynamic = 'force-dynamic';

function recalculateProductRating(productId: number) {
  const db = getDb();
  const agg = db
    .prepare(
      `SELECT COUNT(*) AS cnt, AVG(rating) AS avg_rating FROM reviews WHERE product_id = ? AND status = 'approved'`
    )
    .get(productId) as { cnt: number; avg_rating: number | null };
  if (agg.cnt > 0 && agg.avg_rating !== null) {
    db.prepare(`UPDATE products SET rating_avg = ?, rating_count = ? WHERE id = ?`).run(
      Math.round(agg.avg_rating * 10) / 10,
      agg.cnt,
      productId
    );
  }
}

export async function GET(req: NextRequest) {
  const admin = await getAuthenticatedAdmin();
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const status = new URL(req.url).searchParams.get('status') || 'all';
  return NextResponse.json({ reviews: getReviewsAdmin(status) });
}

export async function PATCH(req: NextRequest) {
  if (!verifySameOriginMutation(req)) return NextResponse.json({ error: 'Invalid origin' }, { status: 403 });
  const admin = await getAuthenticatedAdmin();
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await req.json();
  const reviewId = Number(body.reviewId);
  const status = String(body.status || '');
  if (!Number.isFinite(reviewId) || !['pending', 'approved', 'rejected'].includes(status)) {
    return NextResponse.json({ error: 'Valid reviewId and status required' }, { status: 400 });
  }

  const db = getDb();
  const existing = db.prepare(`SELECT product_id FROM reviews WHERE id = ?`).get(reviewId) as
    | { product_id: number }
    | undefined;
  if (!existing) return NextResponse.json({ error: 'Review not found' }, { status: 404 });

  db.prepare(`UPDATE reviews SET status = ? WHERE id = ?`).run(status, reviewId);
  recalculateProductRating(existing.product_id);
  revalidatePath('/', 'layout');
  return NextResponse.json({ reviews: getReviewsAdmin('all') });
}

export async function DELETE(req: NextRequest) {
  if (!verifySameOriginMutation(req)) return NextResponse.json({ error: 'Invalid origin' }, { status: 403 });
  const admin = await getAuthenticatedAdmin();
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const reviewId = Number(new URL(req.url).searchParams.get('id'));
  if (!Number.isFinite(reviewId)) return NextResponse.json({ error: 'Valid review ID required' }, { status: 400 });

  const db = getDb();
  const existing = db.prepare(`SELECT product_id FROM reviews WHERE id = ?`).get(reviewId) as
    | { product_id: number }
    | undefined;
  db.prepare(`DELETE FROM reviews WHERE id = ?`).run(reviewId);
  if (existing) recalculateProductRating(existing.product_id);
  revalidatePath('/', 'layout');
  return NextResponse.json({ reviews: getReviewsAdmin('all') });
}
