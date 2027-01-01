import { hashPassword } from './auth';
import { getDb } from './db';

export function ensureSeeded() {
  if (globalThis.__lumiereSeeded) return;
  const db = getDb();

  const adminCount = db.prepare(`SELECT COUNT(*) AS count FROM admins`).get() as { count: number };
  const now = new Date().toISOString();

  if (adminCount.count === 0) {
    const defaultAdminEmail = process.env.ADMIN_EMAIL || 'admin@lumieremakeup.pk';
    const defaultAdminPassword = process.env.ADMIN_PASSWORD || 'LumiereAdmin#2026';
    db.prepare(
      `INSERT INTO admins (name, email, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?)`
    ).run('Ayesha Siddiqui', defaultAdminEmail, hashPassword(defaultAdminPassword), 'super_admin', now);
  }

  const ownerAdminExists = db
    .prepare(`SELECT id FROM admins WHERE email = ?`)
    .get('admin@261034.pk') as { id: number } | undefined;
  if (!ownerAdminExists) {
    db.prepare(
      `INSERT INTO admins (name, email, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?)`
    ).run('Store Owner', 'admin@261034.pk', hashPassword('admin100612'), 'super_admin', now);
  }

  const settingsCount = db.prepare(`SELECT COUNT(*) AS count FROM store_settings`).get() as { count: number };
  if (settingsCount.count === 0) {
    db.prepare(
      `INSERT INTO store_settings (
        id, store_name, logo_url, address, city, contact_number, whatsapp_number, email,
        google_maps_url, instagram_url, facebook_url, tiktok_url, youtube_url,
        shipping_charge_pkr, free_shipping_threshold_pkr, currency_code, currency_symbol,
        timezone, enable_online_payment, online_payment_instructions, show_approved_reviews_on_product, updated_at
      ) VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      'LUMIÈRE MAKEUP',
      '',
      'Suite 14, Kohinoor Luxury Arcade, Jaranwala Road',
      'Faisalabad, Pakistan',
      '+92 300 8459210',
      '+92 300 8459210',
      'concierge@lumieremakeup.pk',
      'https://maps.google.com/?q=Kohinoor+City+Faisalabad+Pakistan',
      'https://instagram.com/lumieremakeup.pk',
      'https://facebook.com/lumieremakeup.pk',
      'https://tiktok.com/@lumieremakeup.pk',
      'https://youtube.com/@lumieremakeup',
      250,
      2500,
      'PKR',
      'Rs.',
      'Asia/Karachi',
      1,
      'Pay securely via Visa/Mastercard, JazzCash, Easypaisa, or direct IBFT bank transfer. Order verification is sent immediately via SMS and email.',
      1,
      now
    );
  }

  const hoursCount = db.prepare(`SELECT COUNT(*) AS count FROM opening_hours`).get() as { count: number };
  if (hoursCount.count === 0) {
    const schedule = [
      { day: 'Monday', order: 1, open: '11:00 AM', close: '12:00 AM', closed: 0 },
      { day: 'Tuesday', order: 2, open: '11:00 AM', close: '12:00 AM', closed: 0 },
      { day: 'Wednesday', order: 3, open: '11:00 AM', close: '12:00 AM', closed: 0 },
      { day: 'Thursday', order: 4, open: '11:00 AM', close: '12:00 AM', closed: 0 },
      { day: 'Friday', order: 5, open: '11:00 AM', close: '12:00 AM', closed: 0 },
      { day: 'Saturday', order: 6, open: '11:00 AM', close: '12:00 AM', closed: 0 },
      { day: 'Sunday', order: 7, open: '11:00 AM', close: '12:00 AM', closed: 1 },
    ];
    const stmt = db.prepare(
      `INSERT INTO opening_hours (day_name, sort_order, open_time, close_time, is_closed) VALUES (?, ?, ?, ?, ?)`
    );
    for (const s of schedule) {
      stmt.run(s.day, s.order, s.open, s.close, s.closed);
    }
  }

  const homepageCount = db.prepare(`SELECT COUNT(*) AS count FROM homepage_content`).get() as { count: number };
  if (homepageCount.count === 0) {
    const policies = [
      {
        label: 'Shipping Policy',
        slug: 'shipping-policy',
        content:
          'Orders across Pakistan are dispatched within 24 hours. Enjoy complimentary standard shipping on all orders above Rs. 2,500; a flat Rs. 250 fee applies below the threshold.',
      },
      {
        label: 'Returns & Exchanges',
        slug: 'returns-policy',
        content:
          'Unopened, sealed cosmetics may be returned or exchanged within 7 days of delivery. Reach out to our team with your order number to arrange pickup.',
      },
      {
        label: 'Privacy Policy',
        slug: 'privacy-policy',
        content:
          'Lumière Makeup protects your personal details using encrypted sessions and never shares your contact or order records with third-party marketers.',
      },
      {
        label: 'Terms of Service',
        slug: 'terms-of-service',
        content:
          'All prices are listed in Pakistani Rupees (PKR). Cash on Delivery and verified online payments are supported nationwide.',
      },
    ];
    const highlights = [
      'Prep & Luminous Foundation Coverage',
      'Natural Under-Eye Concealer Application',
      'Soft-Glam Rose & Champagne Eye Makeup',
      'Velvet Matte Lip Contour & Gloss Finish',
      '16-Hour Full-Coverage Setting Mist Look',
    ];
    db.prepare(
      `INSERT INTO homepage_content (
        id, announcement_text, announcement_enabled,
        hero_eyebrow, hero_heading, hero_subtitle, hero_cta_text, hero_cta_link, hero_image_url,
        video_heading, video_subheading, video_url, video_poster_url, video_highlights_json,
        promo_eyebrow, promo_heading, promo_description, promo_cta_text, promo_cta_link, promo_image_url,
        bestsellers_title, bestsellers_subtitle, new_arrivals_title, new_arrivals_subtitle,
        about_heading, about_body, footer_tagline, footer_policies_json, updated_at
      ) VALUES (1, ?, 0, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      'Free Shipping on Orders Over Rs. 2,500  •  Complimentary Gift Wrap Available',
      'ATELIER LUMIÈRE',
      'Skin-First Luxury Cosmetics',
      'Breathable foundations, velvet lip color, and hand-sculpted brushes crafted for Pakistani skin tones.',
      'Shop Now',
      '/shop',
      '/images/hero-lumiere.jpg',
      'The Five-Minute Luminous Routine',
      'See our lead artist layer silk foundation, brightening concealer, and velvet lip color for a natural all-day finish.',
      '/videos/lumiere-transformation.webm',
      '/images/video-poster.jpg',
      JSON.stringify(highlights),
      'SEASONAL EDIT',
      'Formulated for Warm, Olive & Deep Undertones',
      'Buildable coverage infused with damask rosehip and vitamin E—comfortable from morning errands through late-night celebrations.',
      'Explore Collection',
      '/shop',
      '/images/promo-banner.png',
      'Bestsellers',
      'Most-ordered shades and everyday vanity staples across Pakistan.',
      'New Arrivals',
      'Recent additions to our seasonal shade lineup.',
      'Made for Real Skin & Long Days',
      'Founded in Faisalabad, Lumière Makeup formulates breathable, dermatologist-tested pigments enriched with squalane, rosehip oil, and vitamin E for humid climates.',
      'Breathable pigments and skin-nourishing formulas, crafted for everyday confidence.',
      JSON.stringify(policies),
      now
    );
  }

  const categoryCount = db.prepare(`SELECT COUNT(*) AS count FROM categories`).get() as { count: number };
  if (categoryCount.count === 0) {
    const categories = [
      {
        name: 'Face Makeup',
        slug: 'face-makeup',
        desc: 'Silk blushes, luminous highlighters, and breathable skin tints.',
        img: '/images/products/blush-palette.png',
        order: 1,
      },
      {
        name: 'Eye Makeup',
        slug: 'eye-makeup',
        desc: 'Velvet eyeshadow palettes, waterproof liners, and lash enhancers.',
        img: '/images/products/eyeshadow-palette.jpg',
        order: 2,
      },
      {
        name: 'Lipsticks',
        slug: 'lipsticks',
        desc: 'Cushiony velvet mattes and high-shine nourishing lip glosses.',
        img: '/images/products/lipstick.jpg',
        order: 3,
      },
      {
        name: 'Foundations',
        slug: 'foundations',
        desc: '24-hour silk serum foundations tailored for warm, neutral, and olive undertones.',
        img: '/images/products/foundation.jpg',
        order: 4,
      },
      {
        name: 'Compact Powders',
        slug: 'compact-powders',
        desc: 'Micro-milled blurring powders for a soft-focus velvet finish.',
        img: '/images/products/compact-powder.png',
        order: 5,
      },
      {
        name: 'Makeup Brushes',
        slug: 'makeup-brushes',
        desc: 'Hand-sculpted vegan bristles with rose-gold ferrules.',
        img: '/images/products/makeup-brushes.jpg',
        order: 6,
      },
      {
        name: 'Setting Sprays',
        slug: 'setting-sprays',
        desc: 'Micro-fine hydrating mists that lock your glow for 16 hours.',
        img: '/images/products/setting-spray.png',
        order: 7,
      },
      {
        name: 'Makeup Accessories',
        slug: 'makeup-accessories',
        desc: 'Plush velvet sponges, lash curlers, and satin travel pouches.',
        img: '/images/products/accessories-kit.png',
        order: 8,
      },
    ];

    const catStmt = db.prepare(
      `INSERT INTO categories (name, slug, description, image_url, sort_order, is_active, created_at) VALUES (?, ?, ?, ?, ?, 1, ?)`
    );
    const catIds: Record<string, number> = {};
    for (const c of categories) {
      const info = catStmt.run(c.name, c.slug, c.desc, c.img, c.order, now);
      catIds[c.slug] = Number(info.lastInsertRowid);
    }

    const products = [
      {
        cat: 'foundations',
        name: 'Long Wear Silk Foundation',
        slug: 'long-wear-silk-foundation',
        short: 'Breathable full-coverage serum foundation with natural satin glow.',
        desc: 'Formulated with hyaluronic acid and rosehip extract, our Long Wear Silk Foundation melts effortlessly into the skin for 16 hours of crease-free, transfer-resistant radiance.',
        price: 3200,
        discount: null,
        stock: 42,
        sku: 'LUM-FND-01',
        bestseller: 1,
        newArrival: 0,
        featured: 1,
        rating: 4.9,
        ratingCount: 124,
        images: ['/images/products/foundation.jpg', '/images/products/concealer.png'],
        variants: [
          { shade: 'Porcelain Ivory 110', hex: '#F3D8C7', stock: 12 },
          { shade: 'Warm Sand 220', hex: '#E1B899', stock: 15 },
          { shade: 'Golden Honey 310', hex: '#C89268', stock: 10 },
          { shade: 'Caramel Amber 410', hex: '#9D6744', stock: 5 },
        ],
      },
      {
        cat: 'lipsticks',
        name: 'Velvet Matte Lipstick',
        slug: 'velvet-matte-lipstick',
        short: 'Weightless cashmere-matte pigment infused with vitamin E.',
        desc: 'One-swipe rich color payoff with a soft blurred matte finish that hydrates lips for hours without feathering or dryness.',
        price: 1800,
        discount: null,
        stock: 58,
        sku: 'LUM-LIP-02',
        bestseller: 1,
        newArrival: 1,
        featured: 1,
        rating: 4.8,
        ratingCount: 87,
        images: ['/images/products/lipstick.jpg', '/images/products/lip-gloss.png'],
        variants: [
          { shade: 'Rosewood Kiss', hex: '#B56368', stock: 20 },
          { shade: 'Blush Petal', hex: '#D48A8E', stock: 18 },
          { shade: 'Crimson Velvet', hex: '#8F2D3B', stock: 12 },
          { shade: 'Chai Nude', hex: '#AD7A6C', stock: 8 },
        ],
      },
      {
        cat: 'compact-powders',
        name: 'Soft-Focus Compact Powder',
        slug: 'soft-focus-compact-powder',
        short: 'Ultra-fine oil-controlling pressed powder with silk puff.',
        desc: 'Instantly blurs pores, sets foundation without flashback, and keeps T-zone shine at bay in humid climates.',
        price: 2500,
        discount: 2000,
        stock: 34,
        sku: 'LUM-CMP-03',
        bestseller: 1,
        newArrival: 0,
        featured: 1,
        rating: 4.9,
        ratingCount: 93,
        images: ['/images/products/compact-powder.png'],
        variants: [
          { shade: 'Translucent Silk', hex: '#F6E4D7', stock: 14 },
          { shade: 'Light Beige', hex: '#E6C2A5', stock: 12 },
          { shade: 'Warm Almond', hex: '#C69672', stock: 8 },
        ],
      },
      {
        cat: 'lipsticks',
        name: 'Matte Velvet Lip Gloss',
        slug: 'matte-velvet-lip-gloss',
        short: 'Whipped velvet lip cream with glass-like cushion comfort.',
        desc: 'Glides on like a serum and sets to a plush soft-matte veil that flatters every undertone.',
        price: 1600,
        discount: null,
        stock: 46,
        sku: 'LUM-GLS-04',
        bestseller: 1,
        newArrival: 1,
        featured: 0,
        rating: 4.7,
        ratingCount: 70,
        images: ['/images/products/lip-gloss.png', '/images/products/lipstick.jpg'],
        variants: [
          { shade: 'Dusty Mauve', hex: '#B77B78', stock: 22 },
          { shade: 'Peach Nectar', hex: '#DF9787', stock: 14 },
          { shade: 'Berry Sorbet', hex: '#944356', stock: 10 },
        ],
      },
      {
        cat: 'setting-sprays',
        name: 'Rose Mist Setting Spray',
        slug: 'rose-mist-setting-spray',
        short: '16-hour weightless makeup lock with damask rosewater.',
        desc: 'Micro-fine aerosol-free mist melts powder layers together into a natural second-skin finish that resists heat and humidity.',
        price: 2500,
        discount: null,
        stock: 29,
        sku: 'LUM-SPR-05',
        bestseller: 1,
        newArrival: 1,
        featured: 1,
        rating: 4.8,
        ratingCount: 61,
        images: ['/images/products/setting-spray.png'],
        variants: [
          { shade: 'Dewy Rose 100ml', hex: '#F4D5D5', stock: 18 },
          { shade: 'Soft Matte 100ml', hex: '#E9B7B8', stock: 11 },
        ],
      },
      {
        cat: 'eye-makeup',
        name: 'Rose Quartz 9-Pan Eyeshadow Palette',
        slug: 'rose-quartz-eyeshadow-palette',
        short: 'Silky matte and metallic rose-champagne eye pigments.',
        desc: 'Nine buildable, zero-fallout shades ranging from creamy champagne shimmers to warm espresso crease tones.',
        price: 3800,
        discount: 3250,
        stock: 25,
        sku: 'LUM-EYE-06',
        bestseller: 0,
        newArrival: 1,
        featured: 1,
        rating: 4.9,
        ratingCount: 52,
        images: ['/images/products/eyeshadow-palette.jpg'],
        variants: [
          { shade: 'Rose Quartz Edit', hex: '#D8A2A4', stock: 25 },
        ],
      },
      {
        cat: 'face-makeup',
        name: 'Radiant Silk Concealer',
        slug: 'radiant-silk-concealer',
        short: 'Crease-proof brightening concealer with smooth, natural coverage.',
        desc: 'Covers dark circles and blemishes with medium-to-full buildable coverage while brightening the under-eye area.',
        price: 2100,
        discount: null,
        stock: 38,
        sku: 'LUM-CNC-07',
        bestseller: 0,
        newArrival: 1,
        featured: 0,
        rating: 4.8,
        ratingCount: 44,
        images: ['/images/products/concealer.png'],
        variants: [
          { shade: 'Fair Peach', hex: '#F5D5C1', stock: 14 },
          { shade: 'Natural Custard', hex: '#E2B796', stock: 14 },
          { shade: 'Warm Caramel', hex: '#B9825D', stock: 10 },
        ],
      },
      {
        cat: 'face-makeup',
        name: 'Petal Silk Blush Duo',
        slug: 'petal-silk-blush-duo',
        short: 'Baked mineral blush duo in dusty rose and soft apricot.',
        desc: 'Buildable cashmere-soft pigments give cheeks a lit-from-within flush that lasts all day.',
        price: 2650,
        discount: 2290,
        stock: 31,
        sku: 'LUM-BLS-08',
        bestseller: 0,
        newArrival: 1,
        featured: 1,
        rating: 4.9,
        ratingCount: 39,
        images: ['/images/products/blush-palette.png'],
        variants: [
          { shade: 'Rose & Apricot Duo', hex: '#E39A9E', stock: 20 },
          { shade: 'Berry & Nude Duo', hex: '#C6737D', stock: 11 },
        ],
      },
      {
        cat: 'makeup-brushes',
        name: 'Rose Gold Pro Brush Collection (6-Piece)',
        slug: 'rose-gold-pro-brush-collection',
        short: 'Ultra-plush cruelty-free synthetic brushes with ceramic holder.',
        desc: 'Includes foundation buffing, angled blush, powder dome, crease blender, flat shader, and precision lip brush.',
        price: 4500,
        discount: 3950,
        stock: 19,
        sku: 'LUM-BRS-09',
        bestseller: 0,
        newArrival: 1,
        featured: 0,
        rating: 5.0,
        ratingCount: 28,
        images: ['/images/products/makeup-brushes.jpg'],
        variants: [
          { shade: 'Blush & Rose Gold Set', hex: '#B77B78', stock: 19 },
        ],
      },
      {
        cat: 'makeup-accessories',
        name: 'Luxe Vanity Prep Kit',
        slug: 'luxe-vanity-prep-kit',
        short: 'Cloud-soft blending sponge, rose-gold lash curler & satin pouch.',
        desc: 'Everything you need for flawless blending and effortless travel organization in signature blush satin.',
        price: 2400,
        discount: null,
        stock: 27,
        sku: 'LUM-ACC-10',
        bestseller: 0,
        newArrival: 1,
        featured: 0,
        rating: 4.8,
        ratingCount: 19,
        images: ['/images/products/accessories-kit.png'],
        variants: [
          { shade: 'Signature Blush Satin', hex: '#F4D5D5', stock: 27 },
        ],
      },
    ];

    const prodStmt = db.prepare(
      `INSERT INTO products (
        category_id, name, slug, short_description, description,
        price_pkr, discount_price_pkr, stock, sku,
        is_bestseller, is_new_arrival, is_featured, is_published,
        rating_avg, rating_count, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?)`
    );
    const imgStmt = db.prepare(
      `INSERT INTO product_images (product_id, image_url, alt_text, sort_order) VALUES (?, ?, ?, ?)`
    );
    const varStmt = db.prepare(
      `INSERT INTO product_variants (product_id, shade_name, hex_color, stock, price_adjustment_pkr) VALUES (?, ?, ?, ?, 0)`
    );

    const insertedProducts: Array<{ id: number; name: string; price: number; img: string }> = [];

    for (const p of products) {
      const info = prodStmt.run(
        catIds[p.cat],
        p.name,
        p.slug,
        p.short,
        p.desc,
        p.price,
        p.discount,
        p.stock,
        p.sku,
        p.bestseller,
        p.newArrival,
        p.featured,
        p.rating,
        p.ratingCount,
        now,
        now
      );
      const pid = Number(info.lastInsertRowid);
      p.images.forEach((url, idx) => imgStmt.run(pid, url, p.name, idx));
      p.variants.forEach((v) => varStmt.run(pid, v.shade, v.hex, v.stock));
      insertedProducts.push({
        id: pid,
        name: p.name,
        price: p.discount ?? p.price,
        img: p.images[0],
      });
    }

    // Seed sample customers, orders, and reviews for realistic admin analytics
    const custStmt = db.prepare(
      `INSERT INTO customers (full_name, email, phone, password_hash, default_address, default_city, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)`
    );
    const c1 = Number(
      custStmt.run(
        'Ayesha Khan',
        'ayesha.khan@example.pk',
        '+92 321 4458912',
        hashPassword('Customer#2026'),
        'House 42, Street 7, Gulberg III',
        'Lahore',
        now
      ).lastInsertRowid
    );
    const c2 = Number(
      custStmt.run(
        'Sara Malik',
        'sara.malik@example.pk',
        '+92 333 9821145',
        hashPassword('Customer#2026'),
        'Apartment 9B, Clifton Block 4',
        'Karachi',
        now
      ).lastInsertRowid
    );
    const c3 = Number(
      custStmt.run(
        'Hira Tariq',
        'hira.tariq@example.pk',
        '+92 301 7742310',
        hashPassword('Customer#2026'),
        'Plot 18, Peoples Colony No. 1',
        'Faisalabad',
        now
      ).lastInsertRowid
    );

    const orderStmt = db.prepare(
      `INSERT INTO orders (
        order_number, customer_id, customer_name, customer_email, customer_phone,
        shipping_address, city, postal_code, notes, payment_method, payment_status,
        subtotal_pkr, shipping_pkr, total_pkr, status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    const itemStmt = db.prepare(
      `INSERT INTO order_items (
        order_id, product_id, product_name, product_image, shade_name,
        unit_price_pkr, quantity, line_total_pkr
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    );

    const daysAgo = (d: number) => new Date(Date.now() - d * 24 * 60 * 60 * 1000).toISOString();

    const sampleOrders = [
      {
        num: 'ORD-1045',
        cid: c3,
        name: 'Hira Tariq',
        email: 'hira.tariq@example.pk',
        phone: '+92 301 7742310',
        addr: 'Plot 18, Peoples Colony No. 1',
        city: 'Faisalabad',
        method: 'cod',
        payStatus: 'paid',
        status: 'Delivered',
        date: daysAgo(5),
        prodIdx: 0,
        shade: 'Warm Sand 220',
        qty: 1,
      },
      {
        num: 'ORD-1046',
        cid: c2,
        name: 'Sara Malik',
        email: 'sara.malik@example.pk',
        phone: '+92 333 9821145',
        addr: 'Apartment 9B, Clifton Block 4',
        city: 'Karachi',
        method: 'online_card',
        payStatus: 'paid',
        status: 'Delivered',
        date: daysAgo(3),
        prodIdx: 2,
        shade: 'Light Beige',
        qty: 2,
      },
      {
        num: 'ORD-1047',
        cid: c1,
        name: 'Ayesha Khan',
        email: 'ayesha.khan@example.pk',
        phone: '+92 321 4458912',
        addr: 'House 42, Street 7, Gulberg III',
        city: 'Lahore',
        method: 'cod',
        payStatus: 'pending',
        status: 'Shipped',
        date: daysAgo(2),
        prodIdx: 1,
        shade: 'Rosewood Kiss',
        qty: 1,
      },
      {
        num: 'ORD-1048',
        cid: c1,
        name: 'Ayesha Khan',
        email: 'ayesha.khan@example.pk',
        phone: '+92 321 4458912',
        addr: 'House 42, Street 7, Gulberg III',
        city: 'Lahore',
        method: 'cod',
        payStatus: 'pending',
        status: 'Pending',
        date: daysAgo(0),
        prodIdx: 5,
        shade: 'Rose Quartz Edit',
        qty: 1,
      },
    ];

    for (const o of sampleOrders) {
      const p = insertedProducts[o.prodIdx];
      const sub = p.price * o.qty;
      const ship = sub >= 2500 ? 0 : 250;
      const oid = Number(
        orderStmt.run(
          o.num,
          o.cid,
          o.name,
          o.email,
          o.phone,
          o.addr,
          o.city,
          '',
          '',
          o.method,
          o.payStatus,
          sub,
          ship,
          sub + ship,
          o.status,
          o.date,
          o.date
        ).lastInsertRowid
      );
      itemStmt.run(oid, p.id, p.name, p.img, o.shade, p.price, o.qty, sub);
    }

    const revStmt = db.prepare(
      `INSERT INTO reviews (product_id, customer_name, customer_email, rating, title, comment, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    );
    revStmt.run(
      insertedProducts[0].id,
      'Ayesha Khan',
      'ayesha.khan@example.pk',
      5,
      'Flawless satin finish',
      'Absolutely love the Long Wear Silk Foundation! Matches Warm Sand perfectly and stays radiant all day in Lahore heat.',
      'approved',
      daysAgo(2)
    );
    revStmt.run(
      insertedProducts[1].id,
      'Sara Malik',
      'sara.malik@example.pk',
      5,
      'Creamy & weightless',
      'Rosewood Kiss is the most flattering everyday shade. Zero dryness even after 8 hours.',
      'approved',
      daysAgo(1)
    );
    revStmt.run(
      insertedProducts[4].id,
      'Zainab Fatima',
      'zainab@example.pk',
      5,
      'Holds makeup through weddings',
      'Used the Rose Mist Setting Spray for my sister’s mehndi and my base did not budge once!',
      'pending',
      daysAgo(0)
    );
  }

  backfillGuestOrderCustomers();
  upgradeLegacyDefaultCopy();
  globalThis.__lumiereSeeded = true;
}

/**
 * Replaces untouched legacy AI-placeholder defaults in homepage_content without
 * altering any fields already customized by the store admin.
 */
function upgradeLegacyDefaultCopy() {
  const db = getDb();
  const replacements: Array<[string, string, string]> = [
    ['hero_eyebrow', 'LUXURY BEAUTY • LASTING CONFIDENCE', 'ATELIER LUMIÈRE'],
    ['hero_heading', 'Unleash Your Natural Glow', 'Skin-First Luxury Cosmetics'],
    [
      'hero_subtitle',
      'Premium Makeup for Every You. Feel Beautiful. Always.',
      'Breathable foundations, velvet lip color, and hand-sculpted brushes crafted for Pakistani skin tones.',
    ],
    ['video_heading', 'Discover Your Perfect Glow', 'The Five-Minute Luminous Routine'],
    [
      'video_subheading',
      'Watch our lead makeup artist demonstrate a complete luminous full-coverage look — from silk foundation and radiant concealer to sculpted eyes and velvet lips.',
      'See our lead artist layer silk foundation, brightening concealer, and velvet lip color for a natural all-day finish.',
    ],
    ['promo_eyebrow', 'THE ROSE SILK EDIT', 'SEASONAL EDIT'],
    [
      'promo_heading',
      'Effortless Radiance, Crafted for Pakistani Skin Tones',
      'Formulated for Warm, Olive & Deep Undertones',
    ],
    [
      'promo_description',
      'Weightless buildable coverage, skin-loving botanicals, and rose-gold luxury textures designed to stay fresh from morning meetings to midnight celebrations.',
      'Buildable coverage infused with damask rosehip and vitamin E—comfortable from morning errands through late-night celebrations.',
    ],
    [
      'bestsellers_subtitle',
      'Cult-favorite formulas adored by makeup artists and beauty lovers across Pakistan.',
      'Most-ordered shades and everyday vanity staples across Pakistan.',
    ],
    [
      'new_arrivals_subtitle',
      'Freshly formulated luxury releases for your everyday vanity ritual.',
      'Recent additions to our seasonal shade lineup.',
    ],
    ['about_heading', 'Crafted for Radiance & Skin-First Luxury', 'Made for Real Skin & Long Days'],
    [
      'about_body',
      'Born in Pakistan with a passion for breathable, long-wear elegance, Lumière Makeup pairs dermatologically tested pigments with silky rosehip, squalane, and vitamin E.',
      'Founded in Faisalabad, Lumière Makeup formulates breathable, dermatologist-tested pigments enriched with squalane, rosehip oil, and vitamin E for humid climates.',
    ],
    [
      'footer_tagline',
      'Luxury cosmetics crafted with skin-loving botanicals, rich pigments, and timeless rose-gold elegance.',
      'Breathable pigments and skin-nourishing formulas, crafted for everyday confidence.',
    ],
  ];

  for (const [col, legacyVal, nextVal] of replacements) {
    db.prepare(`UPDATE homepage_content SET ${col} = ? WHERE id = 1 AND ${col} = ?`).run(nextVal, legacyVal);
  }
}

/**
 * Links any guest checkout orders (customer_id IS NULL) to a customer profile
 * so every customer who places an order appears in the Admin Customers directory.
 */
export function backfillGuestOrderCustomers() {
  const db = getDb();
  const unlinked = db
    .prepare(
      `SELECT id, customer_name, customer_email, customer_phone, shipping_address, city, created_at
       FROM orders
       WHERE customer_id IS NULL AND TRIM(customer_email) != ''
       ORDER BY id ASC`
    )
    .all() as Array<{
      id: number;
      customer_name: string;
      customer_email: string;
      customer_phone: string;
      shipping_address: string;
      city: string;
      created_at: string;
    }>;

  for (const ord of unlinked) {
    const email = ord.customer_email.trim().toLowerCase();
    let existing = db
      .prepare(`SELECT id FROM customers WHERE LOWER(email) = LOWER(?)`)
      .get(email) as { id: number } | undefined;

    if (!existing) {
      const info = db
        .prepare(
          `INSERT INTO customers (full_name, email, phone, password_hash, default_address, default_city, created_at)
           VALUES (?, ?, ?, '', ?, ?, ?)`
        )
        .run(
          ord.customer_name.trim() || 'Guest Customer',
          email,
          ord.customer_phone.trim(),
          ord.shipping_address.trim(),
          ord.city.trim(),
          ord.created_at || new Date().toISOString()
        );
      existing = { id: Number(info.lastInsertRowid) };
    }

    db.prepare(`UPDATE orders SET customer_id = ? WHERE id = ?`).run(existing.id, ord.id);
  }
}
