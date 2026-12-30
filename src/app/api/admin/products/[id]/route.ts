import { revalidatePath } from 'next/cache';
import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getAuthenticatedAdmin, verifySameOriginMutation } from '@/lib/auth';
import { getAllCategoriesAdmin, getProducts } from '@/lib/queries';
import { slugify } from '@/lib/format';

export const dynamic = 'force-dynamic';

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!verifySameOriginMutation(req)) {
    return NextResponse.json({ error: 'Invalid origin' }, { status: 403 });
  }
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await context.params;
  const productId = Number(id);
  if (!Number.isFinite(productId)) {
    return NextResponse.json({ error: 'Invalid product ID' }, { status: 400 });
  }

  const db = getDb();
  const existing = db.prepare(`SELECT * FROM products WHERE id = ?`).get(productId) as Record<string, unknown> | undefined;
  if (!existing) {
    return NextResponse.json({ error: 'Product not found' }, { status: 404 });
  }

  try {
    const body = await req.json();
    const name = body.name !== undefined ? String(body.name).trim() : String(existing.name);
    const categoryId = body.category_id !== undefined ? Number(body.category_id) : Number(existing.category_id);
    const pricePkr = body.price_pkr !== undefined ? Math.round(Number(body.price_pkr)) : Number(existing.price_pkr);
    const rawDiscount = body.discount_price_pkr;
    const discountPrice =
      rawDiscount === undefined
        ? (existing.discount_price_pkr as number | null)
        : rawDiscount === null || rawDiscount === '' || Number(rawDiscount) <= 0 || Number(rawDiscount) >= pricePkr
          ? null
          : Math.round(Number(rawDiscount));
    const stock = body.stock !== undefined ? Math.max(0, Math.round(Number(body.stock))) : Number(existing.stock);
    const shortDesc =
      body.short_description !== undefined ? String(body.short_description).trim() : String(existing.short_description);
    const description =
      body.description !== undefined ? String(body.description).trim() : String(existing.description);
    const sku = body.sku !== undefined ? String(body.sku).trim() : String(existing.sku);
    const isBestseller =
      body.is_bestseller !== undefined ? (body.is_bestseller ? 1 : 0) : Number(existing.is_bestseller);
    const isNewArrival =
      body.is_new_arrival !== undefined ? (body.is_new_arrival ? 1 : 0) : Number(existing.is_new_arrival);
    const isFeatured =
      body.is_featured !== undefined ? (body.is_featured ? 1 : 0) : Number(existing.is_featured);
    const isPublished =
      body.is_published !== undefined ? (body.is_published ? 1 : 0) : Number(existing.is_published);

    let nextSlug = String(existing.slug);
    if (body.slug && slugify(String(body.slug)) !== nextSlug) {
      const candidate = slugify(String(body.slug));
      const conflict = db
        .prepare(`SELECT id FROM products WHERE slug = ? AND id != ?`)
        .get(candidate, productId) as { id: number } | undefined;
      if (!conflict && candidate) nextSlug = candidate;
    }

    const now = new Date().toISOString();
    db.prepare(
      `UPDATE products SET
        category_id = ?, name = ?, slug = ?, short_description = ?, description = ?,
        price_pkr = ?, discount_price_pkr = ?, stock = ?, sku = ?,
        is_bestseller = ?, is_new_arrival = ?, is_featured = ?, is_published = ?, updated_at = ?
       WHERE id = ?`
    ).run(
      categoryId,
      name,
      nextSlug,
      shortDesc,
      description,
      pricePkr,
      discountPrice,
      stock,
      sku,
      isBestseller,
      isNewArrival,
      isFeatured,
      isPublished,
      now,
      productId
    );

    if (Array.isArray(body.images)) {
      db.prepare(`DELETE FROM product_images WHERE product_id = ?`).run(productId);
      const imgStmt = db.prepare(
        `INSERT INTO product_images (product_id, image_url, alt_text, sort_order) VALUES (?, ?, ?, ?)`
      );
      const imgs = body.images.map((u: unknown) => String(u).trim()).filter(Boolean);
      imgs.forEach((url: string, idx: number) => imgStmt.run(productId, url, name, idx));
    }

    if (Array.isArray(body.variants)) {
      db.prepare(`DELETE FROM product_variants WHERE product_id = ?`).run(productId);
      const varStmt = db.prepare(
        `INSERT INTO product_variants (product_id, shade_name, hex_color, stock, price_adjustment_pkr) VALUES (?, ?, ?, ?, 0)`
      );
      for (const v of body.variants) {
        if (v.shade_name && String(v.shade_name).trim()) {
          varStmt.run(
            productId,
            String(v.shade_name).trim(),
            String(v.hex_color || '#E9B7B8'),
            Math.max(0, Number(v.stock) || 0)
          );
        }
      }
    }

    const products = getProducts({ includeUnpublished: true });
    const updated = products.find((p) => p.id === productId);
    revalidatePath('/');
    revalidatePath('/', 'layout');
    revalidatePath('/shop');
    revalidatePath('/admin');
    revalidatePath(`/product/${String(existing.slug)}`);
    revalidatePath(`/product/${nextSlug}`);
    return NextResponse.json({ product: updated, products, categories: getAllCategoriesAdmin() });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unable to update product' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!verifySameOriginMutation(req)) {
    return NextResponse.json({ error: 'Invalid origin' }, { status: 403 });
  }
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await context.params;
  const productId = Number(id);
  if (!Number.isFinite(productId)) {
    return NextResponse.json({ error: 'Invalid product ID' }, { status: 400 });
  }

  const db = getDb();
  const existing = db.prepare(`SELECT slug FROM products WHERE id = ?`).get(productId) as
    | { slug: string }
    | undefined;
  db.prepare(`DELETE FROM products WHERE id = ?`).run(productId);
  revalidatePath('/');
  revalidatePath('/', 'layout');
  revalidatePath('/shop');
  revalidatePath('/admin');
  if (existing?.slug) {
    revalidatePath(`/product/${existing.slug}`);
  }
  return NextResponse.json({
    ok: true,
    products: getProducts({ includeUnpublished: true }),
    categories: getAllCategoriesAdmin(),
  });
}
