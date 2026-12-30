import { NextResponse } from 'next/server';
import { getAuthenticatedAdmin } from '@/lib/auth';
import { getCustomersAdmin } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export async function GET() {
  const admin = await getAuthenticatedAdmin();
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  return NextResponse.json(
    { customers: getCustomersAdmin() },
    { headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate' } }
  );
}
