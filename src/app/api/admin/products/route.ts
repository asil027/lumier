import { revalidatePath } from 'next/cache';
import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getAuthenticatedAdmin, verifySameOriginMutation } from '@/lib/auth';
import { getAllCategoriesAdmin, getProducts } from '@/lib/queries';
import { slugify } from '@/lib/format';

export const dynamic = 'force-dynamic';

export async function GET() {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const products = getProducts({ includeUnpublished: true });
  return NextResponse.json(
    { products },
    { headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate' } }
  );
}

export async function POST(req: NextRequest) {
  if (!verifySameOriginMutation(req)) {
    return NextResponse.json({ error: 'Invalid origin' }, { status: 403 });
  }
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const name = String(body.name || '').trim();
    const categoryId = Number(body.category_id);
    const pricePkr = Math.round(Number(body.price_pkr));
    const discountPrice =
      body.discount_price_pkr !== null &&
      body.discount_price_pkr !== '' &&
      body.discount_price_pkr !== undefined
        ? Math.round(Number(body.discount_price_pkr))
        : null;
    const stock = Math.max(0, Math.round(Number(body.stock) || 0));
    const shortDescription = String(body.short_description || '').trim();
    const description = String(body.description || '').trim();
    const sku = String(body.sku || '').trim();
    const isBestseller = body.is_bestseller ? 1 : 0;
    const isNewArrival = body.is_new_arrival ? 1 : 0;
    const isFeatured = body.is_featured ? 1 : 0;
    const isPublished = body.is_published === false || body.is_published === 0 ? 0 : 1;
    const images: string[] = Array.isArray(body.images)
      ? body.images.map((u: unknown) => String(u).trim()).filter(Boolean)
      : [];
    const variants: Array<{ shade_name: string; hex_color: string; stock: number }> = Array.isArray(body.variants)
      ? body.variants
      : [];

    if (!name || !Number.isFinite(categoryId) || !Number.isFinite(pricePkr) || pricePkr <= 0) {
      return NextResponse.json(
        { error: 'Product name, category, and valid price in PKR are required.' },
        { status: 400 }
      );
    }

    const db = getDb();
    let baseSlug = slugify(body.slug ? String(body.slug) : name) || `product-${Date.now()}`;
    const existingSlug = db.prepare(`SELECT id FROM products WHERE slug = ?`).get(baseSlug) as { id: number } | undefined;
    if (existingSlug) {
      baseSlug = `${baseSlug}-${Date.now().toString().slice(-4)}`;
    }

    const now = new Date().toISOString();
    const info = db
      .prepare(
        `INSERT INTO products (
          category_id, name, slug, short_description, description,
          price_pkr, discount_price_pkr, stock, sku,
          is_bestseller, is_new_arrival, is_featured, is_published,
          rating_avg, rating_count, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 5.0, 0, ?, ?)`
      )
      .run(
        categoryId,
        name,
        baseSlug,
        shortDescription,
        description,
        pricePkr,
        discountPrice && discountPrice > 0 && discountPrice < pricePkr ? discountPrice : null,
        stock,
        sku,
        isBestseller,
        isNewArrival,
        isFeatured,
        isPublished,
        now,
        now
      );

    const productId = Number(info.lastInsertRowid);
    const imgStmt = db.prepare(
      `INSERT INTO product_images (product_id, image_url, alt_text, sort_order) VALUES (?, ?, ?, ?)`
    );
    const finalImages = images.length > 0 ? images : ['/images/products/foundation.jpg'];
    finalImages.forEach((url, idx) => imgStmt.run(productId, url, name, idx));

    const varStmt = db.prepare(
      `INSERT INTO product_variants (product_id, shade_name, hex_color, stock, price_adjustment_pkr) VALUES (?, ?, ?, ?, 0)`
    );
    for (const v of variants) {
      if (v.shade_name && v.shade_name.trim()) {
        varStmt.run(
          productId,
          v.shade_name.trim(),
          v.hex_color || '#E9B7B8',
          Math.max(0, Number(v.stock) || 0)
        );
      }
    }

    const products = getProducts({ includeUnpublished: true });
    const created = products.find((p) => p.id === productId);
    revalidatePath('/');
    revalidatePath('/', 'layout');
    revalidatePath('/shop');
    revalidatePath('/admin');
    if (created?.slug) revalidatePath(`/product/${created.slug}`);
    return NextResponse.json(
      { product: created, products, categories: getAllCategoriesAdmin() },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unable to create product' },
      { status: 500 }
    );
  }
}
