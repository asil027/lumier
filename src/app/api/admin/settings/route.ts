import { revalidatePath } from 'next/cache';
import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getAuthenticatedAdmin, hashPassword, verifySameOriginMutation } from '@/lib/auth';
import { getStoreBundle } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export async function GET() {
  const admin = await getAuthenticatedAdmin();
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { settings, openingHours } = getStoreBundle();
  return NextResponse.json({ settings, openingHours });
}

export async function PUT(req: NextRequest) {
  if (!verifySameOriginMutation(req)) return NextResponse.json({ error: 'Invalid origin' }, { status: 403 });
  const admin = await getAuthenticatedAdmin();
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await req.json();
  const s = body.settings;
  const hours = body.openingHours;
  const db = getDb();
  const now = new Date().toISOString();

  if (s) {
    db.prepare(
      `UPDATE store_settings SET
        store_name = ?, logo_url = ?, address = ?, city = ?, contact_number = ?,
        whatsapp_number = ?, email = ?, google_maps_url = ?,
        instagram_url = ?, facebook_url = ?, tiktok_url = ?, youtube_url = ?,
        shipping_charge_pkr = ?, free_shipping_threshold_pkr = ?,
        currency_code = ?, currency_symbol = ?, timezone = ?,
        enable_online_payment = ?, online_payment_instructions = ?,
        show_approved_reviews_on_product = ?, updated_at = ?
       WHERE id = 1`
    ).run(
      String(s.store_name || 'LUMIÈRE MAKEUP'),
      String(s.logo_url || ''),
      String(s.address || ''),
      String(s.city || ''),
      String(s.contact_number || ''),
      String(s.whatsapp_number || ''),
      String(s.email || ''),
      String(s.google_maps_url || ''),
      String(s.instagram_url || ''),
      String(s.facebook_url || ''),
      String(s.tiktok_url || ''),
      String(s.youtube_url || ''),
      Math.max(0, Math.round(Number(s.shipping_charge_pkr) || 0)),
      Math.max(0, Math.round(Number(s.free_shipping_threshold_pkr) || 0)),
      String(s.currency_code || 'PKR'),
      String(s.currency_symbol || 'Rs.'),
      String(s.timezone || 'Asia/Karachi'),
      s.enable_online_payment ? 1 : 0,
      String(s.online_payment_instructions || ''),
      s.show_approved_reviews_on_product ? 1 : 0,
      now
    );
  }

  if (Array.isArray(hours)) {
    const stmt = db.prepare(
      `UPDATE opening_hours SET open_time = ?, close_time = ?, is_closed = ? WHERE day_name = ?`
    );
    for (const h of hours) {
      stmt.run(String(h.open_time || '11:00 AM'), String(h.close_time || '12:00 AM'), h.is_closed ? 1 : 0, String(h.day_name));
    }
  }

  if (body.newAdminPassword && String(body.newAdminPassword).length >= 8) {
    db.prepare(`UPDATE admins SET password_hash = ? WHERE id = ?`).run(
      hashPassword(String(body.newAdminPassword)),
      admin.id
    );
  }

  const updated = getStoreBundle();
  revalidatePath('/');
  revalidatePath('/', 'layout');
  revalidatePath('/contact');
  revalidatePath('/admin');
  return NextResponse.json({ settings: updated.settings, openingHours: updated.openingHours });
}
