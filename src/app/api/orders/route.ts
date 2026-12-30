import { revalidatePath } from 'next/cache';
import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getCartItems, getStoreBundle } from '@/lib/queries';
import { resolveCartId } from '@/lib/cart-server';
import { getAuthenticatedCustomer, verifySameOriginMutation } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  if (!verifySameOriginMutation(req)) {
    return NextResponse.json({ error: 'Invalid origin' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const customerName = String(body.customerName || '').trim();
    const customerEmail = String(body.customerEmail || '').trim().toLowerCase();
    const customerPhone = String(body.customerPhone || '').trim();
    const shippingAddress = String(body.shippingAddress || '').trim();
    const city = String(body.city || '').trim();
    const postalCode = String(body.postalCode || '').trim();
    const notes = String(body.notes || '').trim();
    const paymentMethod = String(body.paymentMethod || 'cod') as 'cod' | 'online_card' | 'bank_transfer';

    if (!customerName || !customerEmail || !customerPhone || !shippingAddress || !city) {
      return NextResponse.json(
        { error: 'Please complete all required customer and shipping fields.' },
        { status: 400 }
      );
    }

    if (!['cod', 'online_card', 'bank_transfer'].includes(paymentMethod)) {
      return NextResponse.json({ error: 'Invalid payment method' }, { status: 400 });
    }

    const { cartId } = await resolveCartId(false);
    const cartItems = cartId ? getCartItems(cartId) : [];
    if (cartItems.length === 0) {
      return NextResponse.json({ error: 'Your shopping bag is empty.' }, { status: 400 });
    }

    const { settings } = getStoreBundle();
    if (paymentMethod !== 'cod' && !settings.enable_online_payment) {
      return NextResponse.json({ error: 'Online payments are currently disabled.' }, { status: 400 });
    }

    const db = getDb();
    const customer = await getAuthenticatedCustomer();

    // Verify stock for every item
    for (const item of cartItems) {
      if (item.stock_available < item.quantity) {
        return NextResponse.json(
          {
            error: `Insufficient stock for ${item.product_name}${item.shade_name ? ` (${item.shade_name})` : ''}. Available: ${item.stock_available}.`,
          },
          { status: 400 }
        );
      }
    }

    const subtotal = cartItems.reduce((sum, item) => sum + item.unit_price_pkr * item.quantity, 0);
    const shipping =
      subtotal >= settings.free_shipping_threshold_pkr ? 0 : settings.shipping_charge_pkr;
    const total = subtotal + shipping;

    const lastOrder = db.prepare(`SELECT MAX(id) AS maxId FROM orders`).get() as { maxId: number | null };
    const nextNum = 1049 + (lastOrder?.maxId || 0);
    const orderNumber = `ORD-${nextNum}`;
    const now = new Date().toISOString();
    const paymentStatus = paymentMethod === 'online_card' ? 'paid' : paymentMethod === 'bank_transfer' ? 'awaiting_verification' : 'pending';

    db.exec('BEGIN IMMEDIATE');
    try {
      let orderCustomerId: number | null = customer?.id ?? null;
      if (!orderCustomerId) {
        const existingCust = db
          .prepare(`SELECT id, password_hash FROM customers WHERE LOWER(email) = LOWER(?)`)
          .get(customerEmail) as { id: number; password_hash: string } | undefined;

        if (existingCust) {
          orderCustomerId = existingCust.id;
          if (existingCust.password_hash === '') {
            db.prepare(
              `UPDATE customers SET full_name = ?, phone = ?, default_address = ?, default_city = ? WHERE id = ?`
            ).run(customerName, customerPhone, shippingAddress, city, orderCustomerId);
          }
        } else {
          const custInfo = db
            .prepare(
              `INSERT INTO customers (full_name, email, phone, password_hash, default_address, default_city, created_at)
               VALUES (?, ?, ?, '', ?, ?, ?)`
            )
            .run(customerName, customerEmail, customerPhone, shippingAddress, city, now);
          orderCustomerId = Number(custInfo.lastInsertRowid);
        }
      }

      const orderInfo = db
        .prepare(
          `INSERT INTO orders (
            order_number, customer_id, customer_name, customer_email, customer_phone,
            shipping_address, city, postal_code, notes, payment_method, payment_status,
            subtotal_pkr, shipping_pkr, total_pkr, status, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending', ?, ?)`
        )
        .run(
          orderNumber,
          orderCustomerId,
          customerName,
          customerEmail,
          customerPhone,
          shippingAddress,
          city,
          postalCode,
          notes,
          paymentMethod,
          paymentStatus,
          subtotal,
          shipping,
          total,
          now,
          now
        );

      const orderId = Number(orderInfo.lastInsertRowid);
      const itemStmt = db.prepare(
        `INSERT INTO order_items (
          order_id, product_id, product_name, product_image, shade_name,
          unit_price_pkr, quantity, line_total_pkr
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      );

      for (const item of cartItems) {
        itemStmt.run(
          orderId,
          item.product_id,
          item.product_name,
          item.image_url,
          item.shade_name || '',
          item.unit_price_pkr,
          item.quantity,
          item.unit_price_pkr * item.quantity
        );
        db.prepare(`UPDATE products SET stock = MAX(0, stock - ?) WHERE id = ?`).run(
          item.quantity,
          item.product_id
        );
        if (item.variant_id) {
          db.prepare(`UPDATE product_variants SET stock = MAX(0, stock - ?) WHERE id = ?`).run(
            item.quantity,
            item.variant_id
          );
        }
      }

      if (cartId) {
        db.prepare(`DELETE FROM cart_items WHERE cart_id = ?`).run(cartId);
      }

      if (customer) {
        db.prepare(
          `UPDATE customers SET phone = ?, default_address = ?, default_city = ? WHERE id = ?`
        ).run(customerPhone, shippingAddress, city, customer.id);
      }

      db.exec('COMMIT');
      revalidatePath('/admin');
      revalidatePath('/account');

      return NextResponse.json({
        order: {
          id: orderId,
          order_number: orderNumber,
          customer_name: customerName,
          customer_email: customerEmail,
          subtotal_pkr: subtotal,
          shipping_pkr: shipping,
          total_pkr: total,
          payment_method: paymentMethod,
          payment_status: paymentStatus,
          status: 'Pending',
          created_at: now,
          items: cartItems,
        },
      });
    } catch (txErr) {
      db.exec('ROLLBACK');
      throw txErr;
    }
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unable to place order' },
      { status: 500 }
    );
  }
}
