import { revalidatePath } from 'next/cache';
import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getAuthenticatedAdmin, verifySameOriginMutation } from '@/lib/auth';
import { getAllCategoriesAdmin } from '@/lib/queries';
import { slugify } from '@/lib/format';

export const dynamic = 'force-dynamic';

export async function GET() {
  const admin = await getAuthenticatedAdmin();
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  return NextResponse.json(
    { categories: getAllCategoriesAdmin() },
    { headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate' } }
  );
}

export async function POST(req: NextRequest) {
  if (!verifySameOriginMutation(req)) return NextResponse.json({ error: 'Invalid origin' }, { status: 403 });
  const admin = await getAuthenticatedAdmin();
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await req.json();
  const name = String(body.name || '').trim();
  const description = String(body.description || '').trim();
  const imageUrl = String(body.image_url || '/images/products/foundation.jpg').trim();
  const sortOrder = Number(body.sort_order) || 99;
  const isActive = body.is_active === false || body.is_active === 0 ? 0 : 1;

  if (!name) return NextResponse.json({ error: 'Category name is required' }, { status: 400 });

  const db = getDb();
  let slug = slugify(body.slug ? String(body.slug) : name) || `cat-${Date.now()}`;
  const conflict = db.prepare(`SELECT id FROM categories WHERE slug = ?`).get(slug);
  if (conflict) slug = `${slug}-${Date.now().toString().slice(-3)}`;

  const info = db
    .prepare(
      `INSERT INTO categories (name, slug, description, image_url, sort_order, is_active, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    .run(name, slug, description, imageUrl, sortOrder, isActive, new Date().toISOString());

  revalidatePath('/');
  revalidatePath('/', 'layout');
  revalidatePath('/shop');
  revalidatePath('/admin');
  return NextResponse.json({ id: Number(info.lastInsertRowid), categories: getAllCategoriesAdmin() }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  if (!verifySameOriginMutation(req)) return NextResponse.json({ error: 'Invalid origin' }, { status: 403 });
  const admin = await getAuthenticatedAdmin();
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await req.json();
  const id = Number(body.id);
  if (!Number.isFinite(id)) return NextResponse.json({ error: 'Category ID required' }, { status: 400 });

  const db = getDb();
  const existing = db.prepare(`SELECT * FROM categories WHERE id = ?`).get(id) as Record<string, unknown> | undefined;
  if (!existing) return NextResponse.json({ error: 'Category not found' }, { status: 404 });

  const name = body.name !== undefined ? String(body.name).trim() : String(existing.name);
  const description = body.description !== undefined ? String(body.description).trim() : String(existing.description);
  const imageUrl = body.image_url !== undefined ? String(body.image_url).trim() : String(existing.image_url);
  const sortOrder = body.sort_order !== undefined ? Number(body.sort_order) : Number(existing.sort_order);
  const isActive = body.is_active !== undefined ? (body.is_active ? 1 : 0) : Number(existing.is_active);

  db.prepare(
    `UPDATE categories SET name = ?, description = ?, image_url = ?, sort_order = ?, is_active = ? WHERE id = ?`
  ).run(name, description, imageUrl, sortOrder, isActive, id);

  revalidatePath('/');
  revalidatePath('/', 'layout');
  revalidatePath('/shop');
  revalidatePath('/admin');
  return NextResponse.json({ categories: getAllCategoriesAdmin() });
}

export async function DELETE(req: NextRequest) {
  if (!verifySameOriginMutation(req)) return NextResponse.json({ error: 'Invalid origin' }, { status: 403 });
  const admin = await getAuthenticatedAdmin();
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const id = Number(new URL(req.url).searchParams.get('id'));
  if (!Number.isFinite(id)) return NextResponse.json({ error: 'Category ID required' }, { status: 400 });

  const db = getDb();
  const used = db.prepare(`SELECT COUNT(*) AS count FROM products WHERE category_id = ?`).get(id) as { count: number };
  if (used.count > 0) {
    return NextResponse.json(
      { error: `Cannot delete category with ${used.count} linked products. Reassign products first or deactivate the category.` },
      { status: 400 }
    );
  }
  db.prepare(`DELETE FROM categories WHERE id = ?`).run(id);
  revalidatePath('/');
  revalidatePath('/', 'layout');
  revalidatePath('/shop');
  revalidatePath('/admin');
  return NextResponse.json({ categories: getAllCategoriesAdmin() });
}
