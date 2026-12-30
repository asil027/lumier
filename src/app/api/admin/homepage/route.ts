import { revalidatePath } from 'next/cache';
import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getAuthenticatedAdmin, verifySameOriginMutation } from '@/lib/auth';
import { getStoreBundle } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export async function GET() {
  const admin = await getAuthenticatedAdmin();
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { homepage } = getStoreBundle();
  revalidatePath('/');
  revalidatePath('/', 'layout');
  revalidatePath('/admin');
  return NextResponse.json({ homepage });
}

export async function PUT(req: NextRequest) {
  if (!verifySameOriginMutation(req)) return NextResponse.json({ error: 'Invalid origin' }, { status: 403 });
  const admin = await getAuthenticatedAdmin();
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await req.json();
  const db = getDb();
  const now = new Date().toISOString();

  db.prepare(
    `UPDATE homepage_content SET
      announcement_text = ?,
      announcement_enabled = ?,
      hero_eyebrow = ?,
      hero_heading = ?,
      hero_subtitle = ?,
      hero_cta_text = ?,
      hero_cta_link = ?,
      hero_image_url = ?,
      video_heading = ?,
      video_subheading = ?,
      video_url = ?,
      video_poster_url = ?,
      video_highlights_json = ?,
      promo_eyebrow = ?,
      promo_heading = ?,
      promo_description = ?,
      promo_cta_text = ?,
      promo_cta_link = ?,
      promo_image_url = ?,
      bestsellers_title = ?,
      bestsellers_subtitle = ?,
      new_arrivals_title = ?,
      new_arrivals_subtitle = ?,
      about_heading = ?,
      about_body = ?,
      footer_tagline = ?,
      footer_policies_json = ?,
      updated_at = ?
     WHERE id = 1`
  ).run(
    String(body.announcement_text || ''),
    body.announcement_enabled ? 1 : 0,
    String(body.hero_eyebrow || ''),
    String(body.hero_heading || ''),
    String(body.hero_subtitle || ''),
    String(body.hero_cta_text || 'Shop Now'),
    String(body.hero_cta_link || '/shop'),
    String(body.hero_image_url || '/images/hero-lumiere.jpg'),
    String(body.video_heading || 'Discover Your Perfect Glow'),
    String(body.video_subheading || ''),
    String(body.video_url || ''),
    String(body.video_poster_url || '/images/video-poster.jpg'),
    JSON.stringify(Array.isArray(body.video_highlights) ? body.video_highlights : []),
    String(body.promo_eyebrow || ''),
    String(body.promo_heading || ''),
    String(body.promo_description || ''),
    String(body.promo_cta_text || 'Explore Collection'),
    String(body.promo_cta_link || '/shop'),
    String(body.promo_image_url || '/images/promo-banner.png'),
    String(body.bestsellers_title || 'Bestsellers'),
    String(body.bestsellers_subtitle || ''),
    String(body.new_arrivals_title || 'New Arrivals'),
    String(body.new_arrivals_subtitle || ''),
    String(body.about_heading || ''),
    String(body.about_body || ''),
    String(body.footer_tagline || ''),
    JSON.stringify(Array.isArray(body.footer_policies) ? body.footer_policies : []),
    now
  );

  const { homepage } = getStoreBundle();
  revalidatePath('/');
  revalidatePath('/', 'layout');
  revalidatePath('/admin');
  return NextResponse.json({ homepage });
}
