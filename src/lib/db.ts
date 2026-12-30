import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const BUNDLED_DATA_DIR = path.join(process.cwd(), 'data');
const RUNTIME_DATA_DIR = resolveRuntimeDataDir();
const UPLOADS_DIR = path.join(RUNTIME_DATA_DIR, 'uploads');
const DB_PATH = path.join(RUNTIME_DATA_DIR, 'lumiere.db');

declare global {
  var __lumiereDb: DatabaseSync | undefined;
  var __lumiereSeeded: boolean | undefined;
}

function isDirWritable(dir: string): boolean {
  try {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    const probe = path.join(dir, `.write-test-${process.pid}`);
    fs.writeFileSync(probe, 'ok');
    fs.unlinkSync(probe);
    return true;
  } catch {
    return false;
  }
}

function resolveRuntimeDataDir(): string {
  const isServerless = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
  if (!isServerless && isDirWritable(BUNDLED_DATA_DIR)) {
    return BUNDLED_DATA_DIR;
  }

  const tmpDir = path.join(os.tmpdir(), 'lumiere-data');
  if (!fs.existsSync(tmpDir)) {
    fs.mkdirSync(tmpDir, { recursive: true });
  }

  // Hydrate ephemeral /tmp database from bundled snapshot on cold start if available
  const bundledDb = path.join(BUNDLED_DATA_DIR, 'lumiere.db');
  const tmpDb = path.join(tmpDir, 'lumiere.db');
  if (fs.existsSync(bundledDb) && !fs.existsSync(tmpDb)) {
    try {
      fs.copyFileSync(bundledDb, tmpDb);
    } catch {
      // Fall back to fresh schema + seed
    }
  }

  const bundledUploads = path.join(BUNDLED_DATA_DIR, 'uploads');
  const tmpUploads = path.join(tmpDir, 'uploads');
  if (fs.existsSync(bundledUploads)) {
    try {
      fs.mkdirSync(tmpUploads, { recursive: true });
      for (const file of fs.readdirSync(bundledUploads)) {
        const dst = path.join(tmpUploads, file);
        if (!fs.existsSync(dst)) {
          fs.copyFileSync(path.join(bundledUploads, file), dst);
        }
      }
    } catch {
      // Ignore upload copy errors
    }
  }

  return tmpDir;
}

export function getUploadsDir(): string {
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
  return UPLOADS_DIR;
}

function initSchema(db: DatabaseSync) {
  const journalMode = process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME ? 'DELETE' : 'WAL';
  db.exec(`
    PRAGMA journal_mode = ${journalMode};
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS admins (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'super_admin',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS admin_seen_state (
      admin_id INTEGER PRIMARY KEY REFERENCES admins(id) ON DELETE CASCADE,
      last_seen_order_id INTEGER NOT NULL DEFAULT 0,
      last_seen_review_id INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      user_type TEXT NOT NULL CHECK(user_type IN ('admin', 'customer')),
      user_id INTEGER NOT NULL,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS customers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      phone TEXT NOT NULL DEFAULT '',
      password_hash TEXT NOT NULL,
      default_address TEXT NOT NULL DEFAULT '',
      default_city TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      description TEXT NOT NULL DEFAULT '',
      image_url TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      category_id INTEGER NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
      name TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      short_description TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL DEFAULT '',
      price_pkr INTEGER NOT NULL CHECK(price_pkr >= 0),
      discount_price_pkr INTEGER,
      stock INTEGER NOT NULL DEFAULT 0,
      sku TEXT NOT NULL DEFAULT '',
      is_bestseller INTEGER NOT NULL DEFAULT 0,
      is_new_arrival INTEGER NOT NULL DEFAULT 0,
      is_featured INTEGER NOT NULL DEFAULT 0,
      is_published INTEGER NOT NULL DEFAULT 1,
      rating_avg REAL NOT NULL DEFAULT 5.0,
      rating_count INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS product_images (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      image_url TEXT NOT NULL,
      alt_text TEXT NOT NULL DEFAULT '',
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS product_variants (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      shade_name TEXT NOT NULL,
      hex_color TEXT NOT NULL DEFAULT '#E9B7B8',
      stock INTEGER NOT NULL DEFAULT 10,
      price_adjustment_pkr INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS carts (
      id TEXT PRIMARY KEY,
      customer_id INTEGER REFERENCES customers(id) ON DELETE SET NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS cart_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      cart_id TEXT NOT NULL REFERENCES carts(id) ON DELETE CASCADE,
      product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      variant_id INTEGER REFERENCES product_variants(id) ON DELETE SET NULL,
      quantity INTEGER NOT NULL DEFAULT 1 CHECK(quantity >= 1),
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS wishlists (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      owner_key TEXT NOT NULL,
      customer_id INTEGER REFERENCES customers(id) ON DELETE CASCADE,
      product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      created_at TEXT NOT NULL,
      UNIQUE(owner_key, product_id)
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_number TEXT NOT NULL UNIQUE,
      customer_id INTEGER REFERENCES customers(id) ON DELETE SET NULL,
      customer_name TEXT NOT NULL,
      customer_email TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      shipping_address TEXT NOT NULL,
      city TEXT NOT NULL,
      postal_code TEXT NOT NULL DEFAULT '',
      notes TEXT NOT NULL DEFAULT '',
      payment_method TEXT NOT NULL CHECK(payment_method IN ('cod', 'online_card', 'bank_transfer')),
      payment_status TEXT NOT NULL DEFAULT 'pending',
      subtotal_pkr INTEGER NOT NULL,
      shipping_pkr INTEGER NOT NULL,
      total_pkr INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'Pending' CHECK(status IN ('Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled')),
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      product_id INTEGER REFERENCES products(id) ON DELETE SET NULL,
      product_name TEXT NOT NULL,
      product_image TEXT NOT NULL DEFAULT '',
      shade_name TEXT NOT NULL DEFAULT '',
      unit_price_pkr INTEGER NOT NULL,
      quantity INTEGER NOT NULL,
      line_total_pkr INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS reviews (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      customer_name TEXT NOT NULL,
      customer_email TEXT NOT NULL DEFAULT '',
      rating INTEGER NOT NULL CHECK(rating >= 1 AND rating <= 5),
      title TEXT NOT NULL DEFAULT '',
      comment TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'approved', 'rejected')),
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS store_settings (
      id INTEGER PRIMARY KEY CHECK(id = 1),
      store_name TEXT NOT NULL,
      logo_url TEXT NOT NULL DEFAULT '',
      address TEXT NOT NULL,
      city TEXT NOT NULL,
      contact_number TEXT NOT NULL,
      whatsapp_number TEXT NOT NULL,
      email TEXT NOT NULL,
      google_maps_url TEXT NOT NULL,
      instagram_url TEXT NOT NULL DEFAULT '',
      facebook_url TEXT NOT NULL DEFAULT '',
      tiktok_url TEXT NOT NULL DEFAULT '',
      youtube_url TEXT NOT NULL DEFAULT '',
      shipping_charge_pkr INTEGER NOT NULL DEFAULT 250,
      free_shipping_threshold_pkr INTEGER NOT NULL DEFAULT 2500,
      currency_code TEXT NOT NULL DEFAULT 'PKR',
      currency_symbol TEXT NOT NULL DEFAULT 'Rs.',
      timezone TEXT NOT NULL DEFAULT 'Asia/Karachi',
      enable_online_payment INTEGER NOT NULL DEFAULT 1,
      online_payment_instructions TEXT NOT NULL DEFAULT '',
      show_approved_reviews_on_product INTEGER NOT NULL DEFAULT 1,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS opening_hours (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      day_name TEXT NOT NULL UNIQUE,
      sort_order INTEGER NOT NULL,
      open_time TEXT NOT NULL,
      close_time TEXT NOT NULL,
      is_closed INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS homepage_content (
      id INTEGER PRIMARY KEY CHECK(id = 1),
      announcement_text TEXT NOT NULL,
      announcement_enabled INTEGER NOT NULL DEFAULT 1,
      hero_eyebrow TEXT NOT NULL,
      hero_heading TEXT NOT NULL,
      hero_subtitle TEXT NOT NULL,
      hero_cta_text TEXT NOT NULL,
      hero_cta_link TEXT NOT NULL,
      hero_image_url TEXT NOT NULL,
      video_heading TEXT NOT NULL,
      video_subheading TEXT NOT NULL,
      video_url TEXT NOT NULL,
      video_poster_url TEXT NOT NULL,
      video_highlights_json TEXT NOT NULL,
      promo_eyebrow TEXT NOT NULL,
      promo_heading TEXT NOT NULL,
      promo_description TEXT NOT NULL,
      promo_cta_text TEXT NOT NULL,
      promo_cta_link TEXT NOT NULL,
      promo_image_url TEXT NOT NULL,
      bestsellers_title TEXT NOT NULL,
      bestsellers_subtitle TEXT NOT NULL,
      new_arrivals_title TEXT NOT NULL,
      new_arrivals_subtitle TEXT NOT NULL,
      about_heading TEXT NOT NULL,
      about_body TEXT NOT NULL,
      footer_tagline TEXT NOT NULL,
      footer_policies_json TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);
    CREATE INDEX IF NOT EXISTS idx_products_published ON products(is_published);
    CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
    CREATE INDEX IF NOT EXISTS idx_reviews_status ON reviews(status);
    CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions(expires_at);
  `);
}

export function getDb(): DatabaseSync {
  if (!globalThis.__lumiereDb) {
    if (!fs.existsSync(RUNTIME_DATA_DIR)) {
      fs.mkdirSync(RUNTIME_DATA_DIR, { recursive: true });
    }
    getUploadsDir();
    const db = new DatabaseSync(DB_PATH);
    initSchema(db);
    globalThis.__lumiereDb = db;
  }
  return globalThis.__lumiereDb;
}
