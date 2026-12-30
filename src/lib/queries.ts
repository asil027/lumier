import { getDb } from './db';
import { backfillGuestOrderCustomers, ensureSeeded } from './seed';
import type {
  CartItem,
  Category,
  Customer,
  HomepageContent,
  OpeningHour,
  Order,
  OrderItem,
  Product,
  ProductImage,
  ProductVariant,
  Review,
  StoreSettings,
} from './types';
import { effectivePrice } from './format';

function plainRow<T>(row: T): T {
  return row ? ({ ...(row as object) } as T) : row;
}

function plainRows<T>(rows: T[]): T[] {
  return rows.map((r) => ({ ...(r as object) } as T));
}

export function getStoreBundle(): {
  settings: StoreSettings;
  openingHours: OpeningHour[];
  homepage: HomepageContent;
  categories: Category[];
} {
  ensureSeeded();
  const db = getDb();

  const settings = plainRow(
    db.prepare(`SELECT * FROM store_settings WHERE id = 1`).get() as unknown as StoreSettings
  );
  const openingHours = plainRows(
    db.prepare(`SELECT * FROM opening_hours ORDER BY sort_order ASC`).all() as unknown as OpeningHour[]
  );
  const hpRow = db.prepare(`SELECT * FROM homepage_content WHERE id = 1`).get() as Record<string, unknown>;

  let videoHighlights: string[] = [];
  let footerPolicies: HomepageContent['footer_policies'] = [];
  try {
    videoHighlights = JSON.parse(String(hpRow.video_highlights_json || '[]'));
  } catch {
    videoHighlights = [];
  }
  try {
    footerPolicies = JSON.parse(String(hpRow.footer_policies_json || '[]'));
  } catch {
    footerPolicies = [];
  }

  const homepage: HomepageContent = {
    id: Number(hpRow.id),
    announcement_text: String(hpRow.announcement_text),
    announcement_enabled: Number(hpRow.announcement_enabled),
    hero_eyebrow: String(hpRow.hero_eyebrow),
    hero_heading: String(hpRow.hero_heading),
    hero_subtitle: String(hpRow.hero_subtitle),
    hero_cta_text: String(hpRow.hero_cta_text),
    hero_cta_link: String(hpRow.hero_cta_link),
    hero_image_url: String(hpRow.hero_image_url),
    video_heading: String(hpRow.video_heading),
    video_subheading: String(hpRow.video_subheading),
    video_url: String(hpRow.video_url),
    video_poster_url: String(hpRow.video_poster_url),
    video_highlights: videoHighlights,
    promo_eyebrow: String(hpRow.promo_eyebrow),
    promo_heading: String(hpRow.promo_heading),
    promo_description: String(hpRow.promo_description),
    promo_cta_text: String(hpRow.promo_cta_text),
    promo_cta_link: String(hpRow.promo_cta_link),
    promo_image_url: String(hpRow.promo_image_url),
    bestsellers_title: String(hpRow.bestsellers_title),
    bestsellers_subtitle: String(hpRow.bestsellers_subtitle),
    new_arrivals_title: String(hpRow.new_arrivals_title),
    new_arrivals_subtitle: String(hpRow.new_arrivals_subtitle),
    about_heading: String(hpRow.about_heading),
    about_body: String(hpRow.about_body),
    footer_tagline: String(hpRow.footer_tagline),
    footer_policies: footerPolicies,
    updated_at: String(hpRow.updated_at),
  };

  const categories = plainRows(
    db
      .prepare(
        `SELECT c.*,
          (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id AND p.is_published = 1) AS product_count
         FROM categories c
         WHERE c.is_active = 1
           AND EXISTS (SELECT 1 FROM products p WHERE p.category_id = c.id AND p.is_published = 1)
         ORDER BY c.sort_order ASC, c.id ASC`
      )
      .all() as unknown as Category[]
  );

  return { settings, openingHours, homepage, categories };
}

function hydrateProducts(rows: Array<Record<string, unknown>>): Product[] {
  if (rows.length === 0) return [];
  const db = getDb();
  const ids = rows.map((r) => Number(r.id));
  const placeholders = ids.map(() => '?').join(',');

  const images = plainRows(
    db
      .prepare(`SELECT * FROM product_images WHERE product_id IN (${placeholders}) ORDER BY sort_order ASC, id ASC`)
      .all(...ids) as unknown as ProductImage[]
  );

  const variants = plainRows(
    db
      .prepare(`SELECT * FROM product_variants WHERE product_id IN (${placeholders}) ORDER BY id ASC`)
      .all(...ids) as unknown as ProductVariant[]
  );

  const imgMap = new Map<number, ProductImage[]>();
  for (const img of images) {
    const arr = imgMap.get(img.product_id) ?? [];
    arr.push(img);
    imgMap.set(img.product_id, arr);
  }

  const varMap = new Map<number, ProductVariant[]>();
  for (const v of variants) {
    const arr = varMap.get(v.product_id) ?? [];
    arr.push(v);
    varMap.set(v.product_id, arr);
  }

  return rows.map((r) => ({
    id: Number(r.id),
    category_id: Number(r.category_id),
    category_name: r.category_name ? String(r.category_name) : undefined,
    category_slug: r.category_slug ? String(r.category_slug) : undefined,
    name: String(r.name),
    slug: String(r.slug),
    short_description: String(r.short_description || ''),
    description: String(r.description || ''),
    price_pkr: Number(r.price_pkr),
    discount_price_pkr: r.discount_price_pkr !== null && r.discount_price_pkr !== undefined ? Number(r.discount_price_pkr) : null,
    stock: Number(r.stock),
    sku: String(r.sku || ''),
    is_bestseller: Number(r.is_bestseller),
    is_new_arrival: Number(r.is_new_arrival),
    is_featured: Number(r.is_featured),
    is_published: Number(r.is_published),
    rating_avg: Number(r.rating_avg || 5),
    rating_count: Number(r.rating_count || 0),
    created_at: String(r.created_at),
    updated_at: String(r.updated_at),
    images: imgMap.get(Number(r.id)) ?? [],
    variants: varMap.get(Number(r.id)) ?? [],
  }));
}

export function getProducts(filters?: {
  categorySlug?: string;
  search?: string;
  bestseller?: boolean;
  newArrival?: boolean;
  featured?: boolean;
  includeUnpublished?: boolean;
  sort?: string;
  limit?: number;
}): Product[] {
  ensureSeeded();
  const db = getDb();

  const where: string[] = [];
  const params: Array<string | number> = [];

  if (!filters?.includeUnpublished) {
    where.push('p.is_published = 1');
  }
  if (filters?.categorySlug) {
    where.push('c.slug = ?');
    params.push(filters.categorySlug);
  }
  if (filters?.bestseller) {
    where.push('p.is_bestseller = 1');
  }
  if (filters?.newArrival) {
    where.push('p.is_new_arrival = 1');
  }
  if (filters?.featured) {
    where.push('p.is_featured = 1');
  }
  if (filters?.search && filters.search.trim()) {
    const q = `%${filters.search.trim()}%`;
    where.push('(p.name LIKE ? OR p.short_description LIKE ? OR p.description LIKE ? OR c.name LIKE ?)');
    params.push(q, q, q, q);
  }

  let orderBy = 'p.created_at DESC, p.id DESC';
  if (filters?.sort === 'price_asc') {
    orderBy = 'COALESCE(p.discount_price_pkr, p.price_pkr) ASC';
  } else if (filters?.sort === 'price_desc') {
    orderBy = 'COALESCE(p.discount_price_pkr, p.price_pkr) DESC';
  } else if (filters?.sort === 'rating') {
    orderBy = 'p.rating_avg DESC, p.rating_count DESC';
  } else if (filters?.sort === 'featured') {
    orderBy = 'p.is_bestseller DESC, p.is_featured DESC, p.id ASC';
  }

  const whereSql = where.length > 0 ? `WHERE ${where.join(' AND ')}` : '';
  const limitSql = filters?.limit ? `LIMIT ${Math.max(1, Math.floor(filters.limit))}` : '';

  const rows = db
    .prepare(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug
       FROM products p
       JOIN categories c ON c.id = p.category_id
       ${whereSql}
       ORDER BY ${orderBy}
       ${limitSql}`
    )
    .all(...params) as Array<Record<string, unknown>>;

  return hydrateProducts(rows);
}

export function getProductBySlug(slug: string, includeUnpublished = false): Product | null {
  ensureSeeded();
  const db = getDb();
  const pubSql = includeUnpublished ? '' : 'AND p.is_published = 1';
  const row = db
    .prepare(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug
       FROM products p
       JOIN categories c ON c.id = p.category_id
       WHERE p.slug = ? ${pubSql}`
    )
    .get(slug) as Record<string, unknown> | undefined;

  if (!row) return null;
  return hydrateProducts([row])[0] ?? null;
}

export function getApprovedReviewsForProduct(productId: number): Review[] {
  ensureSeeded();
  const db = getDb();
  return plainRows(
    db
      .prepare(
        `SELECT * FROM reviews WHERE product_id = ? AND status = 'approved' ORDER BY created_at DESC`
      )
      .all(productId) as unknown as Review[]
  );
}

export function getCartItems(cartId: string): CartItem[] {
  ensureSeeded();
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT
        ci.id, ci.product_id, ci.variant_id, ci.quantity,
        p.name AS product_name, p.slug AS product_slug, p.price_pkr, p.discount_price_pkr, p.stock AS product_stock,
        v.shade_name, v.hex_color, v.stock AS variant_stock, v.price_adjustment_pkr,
        (SELECT pi.image_url FROM product_images pi WHERE pi.product_id = p.id ORDER BY pi.sort_order ASC, pi.id ASC LIMIT 1) AS image_url
       FROM cart_items ci
       JOIN products p ON p.id = ci.product_id
       LEFT JOIN product_variants v ON v.id = ci.variant_id
       WHERE ci.cart_id = ? AND p.is_published = 1
       ORDER BY ci.id ASC`
    )
    .all(cartId) as Array<Record<string, unknown>>;

  return rows.map((r) => ({
    id: Number(r.id),
    product_id: Number(r.product_id),
    variant_id: r.variant_id !== null && r.variant_id !== undefined ? Number(r.variant_id) : null,
    quantity: Number(r.quantity),
    product_name: String(r.product_name),
    product_slug: String(r.product_slug),
    image_url: String(r.image_url || '/images/products/foundation.jpg'),
    shade_name: r.shade_name ? String(r.shade_name) : null,
    hex_color: r.hex_color ? String(r.hex_color) : null,
    unit_price_pkr: effectivePrice(
      Number(r.price_pkr),
      r.discount_price_pkr !== null && r.discount_price_pkr !== undefined ? Number(r.discount_price_pkr) : null,
      r.price_adjustment_pkr ? Number(r.price_adjustment_pkr) : 0
    ),
    stock_available:
      r.variant_stock !== null && r.variant_stock !== undefined
        ? Number(r.variant_stock)
        : Number(r.product_stock),
  }));
}

export function getWishlistProducts(ownerKey: string): Product[] {
  ensureSeeded();
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug
       FROM wishlists w
       JOIN products p ON p.id = w.product_id
       JOIN categories c ON c.id = p.category_id
       WHERE w.owner_key = ? AND p.is_published = 1
       ORDER BY w.created_at DESC`
    )
    .all(ownerKey) as Array<Record<string, unknown>>;
  return hydrateProducts(rows);
}

export function getAllCategoriesAdmin(): Category[] {
  ensureSeeded();
  const db = getDb();
  return plainRows(
    db
      .prepare(
        `SELECT c.*,
          (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id) AS product_count
         FROM categories c
         ORDER BY c.sort_order ASC, c.id ASC`
      )
      .all() as unknown as Category[]
  );
}

export function getOrdersAdmin(statusFilter?: string): Order[] {
  ensureSeeded();
  const db = getDb();
  const rows = plainRows(
    (statusFilter && statusFilter !== 'All'
      ? db.prepare(`SELECT * FROM orders WHERE status = ? ORDER BY created_at DESC, id DESC`).all(statusFilter)
      : db.prepare(`SELECT * FROM orders ORDER BY created_at DESC, id DESC`).all()) as unknown as Order[]
  );

  if (rows.length === 0) return [];
  const ids = rows.map((o) => o.id);
  const placeholders = ids.map(() => '?').join(',');
  const items = plainRows(
    db
      .prepare(`SELECT * FROM order_items WHERE order_id IN (${placeholders}) ORDER BY id ASC`)
      .all(...ids) as unknown as OrderItem[]
  );

  const itemMap = new Map<number, OrderItem[]>();
  for (const it of items) {
    const arr = itemMap.get(it.order_id) ?? [];
    arr.push(it);
    itemMap.set(it.order_id, arr);
  }
  return rows.map((o) => ({ ...o, items: itemMap.get(o.id) ?? [] }));
}

export function getCustomerOrders(customerId: number): Order[] {
  ensureSeeded();
  const db = getDb();
  const rows = plainRows(
    db
      .prepare(`SELECT * FROM orders WHERE customer_id = ? ORDER BY created_at DESC, id DESC`)
      .all(customerId) as unknown as Order[]
  );
  if (rows.length === 0) return [];
  const ids = rows.map((o) => o.id);
  const placeholders = ids.map(() => '?').join(',');
  const items = plainRows(
    db
      .prepare(`SELECT * FROM order_items WHERE order_id IN (${placeholders}) ORDER BY id ASC`)
      .all(...ids) as unknown as OrderItem[]
  );
  const itemMap = new Map<number, OrderItem[]>();
  for (const it of items) {
    const arr = itemMap.get(it.order_id) ?? [];
    arr.push(it);
    itemMap.set(it.order_id, arr);
  }
  return rows.map((o) => ({ ...o, items: itemMap.get(o.id) ?? [] }));
}

export function getCustomersAdmin(): Array<Customer & { orders: Order[] }> {
  ensureSeeded();
  backfillGuestOrderCustomers();
  const db = getDb();
  const rows = plainRows(
    db
      .prepare(
        `SELECT c.id, c.full_name, c.email, c.phone, c.default_address, c.default_city, c.created_at,
          CASE WHEN c.password_hash = '' THEN 1 ELSE 0 END AS is_guest,
          (SELECT COUNT(*) FROM orders o WHERE o.customer_id = c.id) AS order_count,
          (SELECT COALESCE(SUM(o.total_pkr), 0) FROM orders o WHERE o.customer_id = c.id AND o.status != 'Cancelled') AS total_spent_pkr
         FROM customers c
         ORDER BY COALESCE((SELECT MAX(o.created_at) FROM orders o WHERE o.customer_id = c.id), c.created_at) DESC, c.id DESC`
      )
      .all() as unknown as Customer[]
  );

  return rows.map((c) => ({
    ...c,
    orders: getCustomerOrders(c.id),
  }));
}

export function getReviewsAdmin(statusFilter?: string): Review[] {
  ensureSeeded();
  const db = getDb();
  const sql =
    statusFilter && statusFilter !== 'all'
      ? `SELECT r.*, p.name AS product_name, p.slug AS product_slug
         FROM reviews r JOIN products p ON p.id = r.product_id
         WHERE r.status = ? ORDER BY r.created_at DESC`
      : `SELECT r.*, p.name AS product_name, p.slug AS product_slug
         FROM reviews r JOIN products p ON p.id = r.product_id
         ORDER BY r.created_at DESC`;
  return plainRows(
    (statusFilter && statusFilter !== 'all'
      ? db.prepare(sql).all(statusFilter)
      : db.prepare(sql).all()) as unknown as Review[]
  );
}

export function markAdminSectionSeen(adminId: number, section: 'orders' | 'reviews') {
  ensureSeeded();
  const db = getDb();
  const now = new Date().toISOString();
  db.prepare(
    `INSERT OR IGNORE INTO admin_seen_state (admin_id, last_seen_order_id, last_seen_review_id, updated_at)
     VALUES (?, 0, 0, ?)`
  ).run(adminId, now);

  if (section === 'orders') {
    const row = db.prepare(`SELECT COALESCE(MAX(id), 0) AS max_id FROM orders`).get() as { max_id: number };
    db.prepare(
      `UPDATE admin_seen_state
       SET last_seen_order_id = MAX(last_seen_order_id, ?), updated_at = ?
       WHERE admin_id = ?`
    ).run(row.max_id, now, adminId);
  } else {
    const row = db.prepare(`SELECT COALESCE(MAX(id), 0) AS max_id FROM reviews`).get() as { max_id: number };
    db.prepare(
      `UPDATE admin_seen_state
       SET last_seen_review_id = MAX(last_seen_review_id, ?), updated_at = ?
       WHERE admin_id = ?`
    ).run(row.max_id, now, adminId);
  }
}

function buildSalesSeries(
  allOrders: Array<{ total_pkr: number; status: string; created_at: string }>,
  days: number
) {
  const series: Array<{ label: string; dateKey: string; revenue: number; orders: number }> = [];
  const labelFormat: Intl.DateTimeFormatOptions =
    days <= 7
      ? { timeZone: 'Asia/Karachi', weekday: 'short' }
      : { timeZone: 'Asia/Karachi', month: 'short', day: 'numeric' };

  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
    const dateKey = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Karachi' }).format(d);
    const label = new Intl.DateTimeFormat('en-US', labelFormat).format(d);
    let rev = 0;
    let cnt = 0;
    for (const o of allOrders) {
      const oKey = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Karachi' }).format(new Date(o.created_at));
      if (oKey === dateKey) {
        rev += o.total_pkr;
        cnt += 1;
      }
    }
    series.push({ label, dateKey, revenue: rev, orders: cnt });
  }
  return series;
}

export function getAdminDashboardStats(adminId?: number) {
  ensureSeeded();
  backfillGuestOrderCustomers();
  const db = getDb();
  const orderStats = db
    .prepare(
      `SELECT
        COUNT(*) AS total_orders,
        COALESCE(SUM(CASE WHEN status != 'Cancelled' THEN total_pkr ELSE 0 END), 0) AS total_revenue,
        COALESCE(SUM(CASE WHEN status = 'Pending' THEN 1 ELSE 0 END), 0) AS pending_orders
       FROM orders`
    )
    .get() as { total_orders: number; total_revenue: number; pending_orders: number };

  const productStats = db
    .prepare(`SELECT COUNT(*) AS total_products FROM products`)
    .get() as { total_products: number };

  const customerStats = db
    .prepare(`SELECT COUNT(*) AS total_customers FROM customers`)
    .get() as { total_customers: number };

  const pendingReviews = db
    .prepare(`SELECT COUNT(*) AS pending_reviews FROM reviews WHERE status = 'pending'`)
    .get() as { pending_reviews: number };

  const seenRow = adminId
    ? (db
        .prepare(`SELECT last_seen_order_id, last_seen_review_id FROM admin_seen_state WHERE admin_id = ?`)
        .get(adminId) as { last_seen_order_id: number; last_seen_review_id: number } | undefined)
    : undefined;

  const lastSeenOrderId = seenRow?.last_seen_order_id ?? 0;
  const lastSeenReviewId = seenRow?.last_seen_review_id ?? 0;

  const unseenOrderStats = db
    .prepare(`SELECT COUNT(*) AS cnt FROM orders WHERE id > ? AND status = 'Pending'`)
    .get(lastSeenOrderId) as { cnt: number };

  const unseenReviewStats = db
    .prepare(`SELECT COUNT(*) AS cnt FROM reviews WHERE id > ? AND status = 'pending'`)
    .get(lastSeenReviewId) as { cnt: number };

  const allOrders = db
    .prepare(`SELECT total_pkr, status, created_at FROM orders WHERE status != 'Cancelled'`)
    .all() as Array<{ total_pkr: number; status: string; created_at: string }>;

  return {
    totalOrders: orderStats.total_orders,
    totalRevenue: orderStats.total_revenue,
    pendingOrders: orderStats.pending_orders,
    unseenOrders: unseenOrderStats.cnt,
    totalProducts: productStats.total_products,
    totalCustomers: customerStats.total_customers,
    pendingReviews: pendingReviews.pending_reviews,
    unseenReviews: unseenReviewStats.cnt,
    salesSeries: buildSalesSeries(allOrders, 7),
    salesSeries30: buildSalesSeries(allOrders, 30),
    recentOrders: getOrdersAdmin().slice(0, 6),
    recentReviews: getReviewsAdmin().slice(0, 5),
  };
}
