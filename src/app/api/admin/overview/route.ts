import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedAdmin, verifySameOriginMutation } from '@/lib/auth';
import {
  getAdminDashboardStats,
  getAllCategoriesAdmin,
  getCustomersAdmin,
  getOrdersAdmin,
  getProducts,
  getReviewsAdmin,
  markAdminSectionSeen,
} from '@/lib/queries';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const sync = new URL(req.url).searchParams.get('sync') === '1';
  const stats = getAdminDashboardStats(admin.id);

  if (sync) {
    return NextResponse.json(
      {
        ...stats,
        orders: getOrdersAdmin(),
        customers: getCustomersAdmin(),
        reviews: getReviewsAdmin('all'),
        products: getProducts({ includeUnpublished: true }),
        categories: getAllCategoriesAdmin(),
      },
      { headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate' } }
    );
  }

  return NextResponse.json(stats, {
    headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate' },
  });
}

export async function POST(req: NextRequest) {
  if (!verifySameOriginMutation(req)) {
    return NextResponse.json({ error: 'Invalid origin' }, { status: 403 });
  }
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await req.json();
  if (body.action === 'mark_seen' && (body.target === 'orders' || body.target === 'reviews')) {
    markAdminSectionSeen(admin.id, body.target);
    const stats = getAdminDashboardStats(admin.id);
    return NextResponse.json(stats, {
      headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate' },
    });
  }

  return NextResponse.json({ error: 'Unsupported action' }, { status: 400 });
}
