import { Hono } from 'hono';
import type { Env } from '../types';
import {
  ensureArtGalleryInitialized,
  ensureEventsInitialized,
  ensureFanNotesInitialized,
  ensureGachaInitialized,
  ensureProductDownloadColumn,
  getMergedSiteConfig,
  isPreorderClosed,
  mapArtGalleryRow,
  mapEventRow,
  mapFanNoteRow,
  mapProductRow,
  VALID_FAN_NOTE_COLORS,
  VALID_FAN_NOTE_STICKERS,
  type ArtGalleryDbRow,
  type EventDbRow,
  type FanNoteDbRow,
  type ProductDbRow,
} from '../db';
import {
  checkRateLimit,
  generateOrderCode,
  generateRandomHex,
  getClientIp,
  getSession,
  parsePositiveIntId,
  validateSlipFile,
  verifyOriginAndCsrf,
} from '../security';
import type { FanNoteColor, FanNoteSticker, OrderItem, OrderPublicView, OrderStatus } from '../../src/types';

export const publicRoutes = new Hono<{ Bindings: Env }>();

const PRODUCT_SELECT = `
  SELECT p.*, c.name AS category_name
  FROM products p
  LEFT JOIN categories c ON c.id = p.category_id
`;

publicRoutes.get('/api/config', async (c) => {
  const [config, catRes, countRes] = await Promise.all([
    getMergedSiteConfig(c.env.DB, c.env.SITE_URL),
    c.env.DB.prepare('SELECT id, name, slug, sort_order FROM categories ORDER BY sort_order ASC, id ASC').all(),
    c.env.DB.prepare(
      `SELECT zone, COUNT(*) AS cnt FROM products WHERE is_active = 1 GROUP BY zone`
    ).all<{ zone: string; cnt: number }>(),
  ]);

  const zoneCounts = { preorder: 0, giveaway: 0, sale: 0 };
  for (const row of countRes.results || []) {
    if (row.zone === 'preorder' || row.zone === 'giveaway' || row.zone === 'sale') {
      zoneCounts[row.zone] = Number(row.cnt) || 0;
    }
  }

  return c.json({
    config,
    categories: catRes.results || [],
    zoneCounts,
  });
});

publicRoutes.get('/api/products', async (c) => {
  await ensureProductDownloadColumn(c.env.DB);
  const zone = c.req.query('zone');
  const type = c.req.query('type');
  const featured = c.req.query('featured');
  const q = c.req.query('q')?.trim();

  const where: string[] = ['p.is_active = 1'];
  const binds: unknown[] = [];

  if (zone && ['preorder', 'giveaway', 'sale'].includes(zone)) {
    where.push('p.zone = ?');
    binds.push(zone);
  }
  if (type) {
    if (/^\d+$/.test(type)) {
      where.push('p.category_id = ?');
      binds.push(Number(type));
    } else {
      where.push('(c.slug = ? OR c.name = ?)');
      binds.push(type, type);
    }
  }
  if (featured === '1' || featured === 'true') {
    where.push('p.is_featured = 1');
  }
  if (q) {
    where.push('(p.name LIKE ? OR p.description LIKE ?)');
    binds.push(`%${q}%`, `%${q}%`);
  }

  const sql = `${PRODUCT_SELECT} WHERE ${where.join(' AND ')} ORDER BY p.is_featured DESC, p.id ASC`;
  const stmt = c.env.DB.prepare(sql);
  const res = await (binds.length ? stmt.bind(...binds) : stmt).all<ProductDbRow>();

  return c.json({
    products: (res.results || []).map(mapProductRow),
  });
});

publicRoutes.get('/api/products/:slug', async (c) => {
  await ensureProductDownloadColumn(c.env.DB);
  const slug = c.req.param('slug');
  const row = await c.env.DB.prepare(`${PRODUCT_SELECT} WHERE p.slug = ? AND p.is_active = 1`)
    .bind(slug)
    .first<ProductDbRow>();

  if (!row) {
    return c.json({ error: 'ไม่พบสินค้าที่ต้องการ' }, 404);
  }

  return c.json({ product: mapProductRow(row) });
});

publicRoutes.get('/api/products/:slug/download', async (c) => {
  await ensureProductDownloadColumn(c.env.DB);
  const config = await getMergedSiteConfig(c.env.DB, c.env.SITE_URL);
  if (!config.features.enableFreeWallpapers) {
    return c.json({ error: 'โซนโหลดฟรียังไม่เปิดให้บริการในขณะนี้' }, 403);
  }
  const slug = c.req.param('slug');
  const row = await c.env.DB.prepare(
    'SELECT name, zone, download_file_key, download_filename, allow_download, is_active FROM products WHERE slug = ? AND is_active = 1'
  )
    .bind(slug)
    .first<{
      name: string;
      zone: string;
      download_file_key: string | null;
      download_filename: string | null;
      allow_download: number;
      is_active: number;
    }>();

  if (!row || row.zone !== 'giveaway') {
    return c.json({ error: 'ไม่พบไฟล์แจกฟรีที่ต้องการ' }, 404);
  }

  if (!row.allow_download) {
    return c.json({ error: 'รายการนี้ไม่ได้เปิดอนุญาตให้บุคคลภายนอกดาวน์โหลด' }, 403);
  }

  if (!row.download_file_key) {
    return c.json(
      { error: 'ยังไม่มีไฟล์ Wallpaper ตัวจริงในรายการนี้ (อยู่ระหว่างรอไฟล์จากลูกค้า)' },
      404
    );
  }

  const object = await c.env.MEDIA_BUCKET.get(row.download_file_key);
  if (!object) {
    return c.json({ error: 'ไม่พบไฟล์ในระบบจัดเก็บ กรุณาแจ้งผู้ดูแลร้าน' }, 404);
  }

  const filename = (row.download_filename || `${slug}.png`).replace(/["\r\n]/g, '');
  const headers = new Headers();
  headers.set('Content-Type', object.httpMetadata?.contentType || 'application/octet-stream');
  headers.set('Content-Disposition', `attachment; filename="${encodeURIComponent(filename)}"`);
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('Content-Security-Policy', "default-src 'none'; sandbox");
  headers.set('Cache-Control', 'public, max-age=3600');

  return new Response(object.body, { headers });
});

interface CartValidateInputItem {
  productId: number;
  quantity: number;
  selectedOptions?: Record<string, string>;
}

publicRoutes.post('/api/cart/validate', async (c) => {
  const body = await c.req.json<{ items?: CartValidateInputItem[] }>().catch(() => ({ items: [] }));
  const inputItems = Array.isArray(body.items) ? body.items.slice(0, 50) : [];
  const config = await getMergedSiteConfig(c.env.DB, c.env.SITE_URL);

  const issues: Array<{ productId: number; reason: string }> = [];
  let hasPreorder = false;
  let hasSale = false;
  let subtotal = 0;

  const validatedItems: Array<{
    productId: number;
    available: boolean;
    reason?: string;
    price: number;
    stock: number | null;
    zone: string;
  }> = [];

  // รวมจำนวนสินค้าที่มี productId เดียวกัน (กรณีเลือกหลายตัวเลือก) เพื่อเช็กสต็อกรวม
  const requestedSaleQtyByProduct = new Map<number, number>();
  for (const item of inputItems) {
    const qty = Math.max(1, Math.floor(Number(item.quantity) || 0));
    requestedSaleQtyByProduct.set(
      item.productId,
      (requestedSaleQtyByProduct.get(item.productId) || 0) + qty
    );
  }

  for (const item of inputItems) {
    const qty = Math.max(1, Math.floor(Number(item.quantity) || 0));
    const row = await c.env.DB.prepare(`${PRODUCT_SELECT} WHERE p.id = ?`)
      .bind(item.productId)
      .first<ProductDbRow>();

    if (!row || !row.is_active) {
      issues.push({ productId: item.productId, reason: 'สินค้านี้ปิดการขายหรือไม่พบในระบบแล้ว' });
      validatedItems.push({
        productId: item.productId,
        available: false,
        reason: 'สินค้านี้ปิดการขายหรือไม่พบในระบบแล้ว',
        price: 0,
        stock: 0,
        zone: 'sale',
      });
      continue;
    }

    if (row.zone === 'giveaway') {
      issues.push({ productId: item.productId, reason: 'สินค้าแจกฟรีไม่ต้องสั่งซื้อผ่านตะกร้า' });
      validatedItems.push({
        productId: item.productId,
        available: false,
        reason: 'สินค้าแจกฟรีไม่ต้องสั่งซื้อผ่านตะกร้า',
        price: 0,
        stock: null,
        zone: 'giveaway',
      });
      continue;
    }

    if (row.zone === 'preorder' && isPreorderClosed(row.preorder_close_at)) {
      issues.push({ productId: item.productId, reason: 'สินค้าพรีออเดอร์นี้ปิดรับแล้ว' });
      validatedItems.push({
        productId: item.productId,
        available: false,
        reason: 'สินค้าพรีออเดอร์นี้ปิดรับแล้ว',
        price: row.price,
        stock: row.stock,
        zone: row.zone,
      });
      continue;
    }

    if (row.zone === 'sale') {
      const stock = row.stock ?? 0;
      const combinedQty = requestedSaleQtyByProduct.get(item.productId) || qty;
      if (stock <= 0) {
        issues.push({ productId: item.productId, reason: 'สินค้าหมดแล้ว' });
        validatedItems.push({
          productId: item.productId,
          available: false,
          reason: 'สินค้าหมดแล้ว',
          price: row.price,
          stock: 0,
          zone: row.zone,
        });
        continue;
      }
      if (combinedQty > stock) {
        issues.push({ productId: item.productId, reason: `สินค้าคงเหลือเพียง ${stock} ชิ้น` });
        validatedItems.push({
          productId: item.productId,
          available: false,
          reason: `สินค้าคงเหลือเพียง ${stock} ชิ้น`,
          price: row.price,
          stock,
          zone: row.zone,
        });
        continue;
      }
      hasSale = true;
    } else if (row.zone === 'preorder') {
      hasPreorder = true;
    }

    subtotal += Number(row.price) * qty;
    validatedItems.push({
      productId: item.productId,
      available: true,
      price: Number(row.price),
      stock: row.stock,
      zone: row.zone,
    });
  }

  const shippingFee = inputItems.length > 0 ? Number(config.payment.shippingFee) || 0 : 0;

  return c.json({
    valid: issues.length === 0 && inputItems.length > 0,
    items: validatedItems,
    issues,
    hasPreorder,
    hasSale,
    subtotal,
    shippingFee,
    total: subtotal + shippingFee,
  });
});

interface CheckoutPayload {
  customer_name?: string;
  phone?: string;
  address_line?: string;
  province?: string;
  postal_code?: string;
  note?: string;
  items?: Array<{
    productId: number;
    quantity: number;
    selectedOptions?: Record<string, string>;
  }>;
  gacha_draw_ids?: number[];
}

publicRoutes.post('/api/orders', async (c) => {
  if (!verifyOriginAndCsrf(c)) {
    return c.json({ error: 'คำขอไม่ผ่านการตรวจสอบแหล่งที่มา' }, 403);
  }

  // ป้องกันการสร้างออเดอร์สแปมเบื้องต้น
  const ip = getClientIp(c);
  const rl = await checkRateLimit(c.env.DB, `order_create:${ip}`, 15, 600);
  if (!rl.allowed) {
    return c.json(
      { error: 'ส่งคำสั่งซื้อถี่เกินไป กรุณารอสักครู่แล้วลองใหม่อีกครั้ง' },
      429
    );
  }

  const formData = await c.req.formData().catch(() => null);
  if (!formData) {
    return c.json({ error: 'รูปแบบข้อมูลไม่ถูกต้อง' }, 400);
  }

  const payloadRaw = formData.get('payload');
  const slipFile = formData.get('slip');

  if (typeof payloadRaw !== 'string' || payloadRaw.length > 32_768) {
    return c.json({ error: 'ไม่พบข้อมูลคำสั่งซื้อหรือข้อมูลมีขนาดใหญ่เกินกำหนด' }, 400);
  }

  let payload: CheckoutPayload;
  try {
    payload = JSON.parse(payloadRaw) as CheckoutPayload;
  } catch {
    return c.json({ error: 'ข้อมูลคำสั่งซื้อผิดรูปแบบ' }, 400);
  }

  const fieldErrors: Record<string, string> = {};
  const customerName = (payload.customer_name || '').trim();
  const phoneDigits = (payload.phone || '').replace(/[\s-]/g, '');
  const addressLine = (payload.address_line || '').trim();
  const province = (payload.province || '').trim();
  const postalCode = (payload.postal_code || '').trim();
  const note = (payload.note || '').trim().slice(0, 500);

  if (customerName.length < 2 || customerName.length > 120) {
    fieldErrors.customer_name = 'กรุณากรอกชื่อผู้รับ (2–120 ตัวอักษร)';
  }
  if (!/^\d{9,10}$/.test(phoneDigits)) {
    fieldErrors.phone = 'กรุณากรอกเบอร์โทรศัพท์ตัวเลข 9–10 หลัก';
  }
  if (addressLine.length < 5 || addressLine.length > 400) {
    fieldErrors.address_line = 'กรุณากรอกที่อยู่สำหรับจัดส่งให้ครบถ้วน';
  }
  if (province.length < 2 || province.length > 80) {
    fieldErrors.province = 'กรุณากรอกจังหวัด';
  }
  if (!/^\d{5}$/.test(postalCode)) {
    fieldErrors.postal_code = 'รหัสไปรษณีย์ต้องเป็นตัวเลข 5 หลัก';
  }

  if (!(slipFile instanceof File)) {
    fieldErrors.slip = 'กรุณาแนบสลิปการโอนเงินก่อนยืนยันออเดอร์';
  }

  const requestedItems = Array.isArray(payload.items) ? payload.items : [];
  if (requestedItems.length === 0) {
    return c.json({ error: 'ตะกร้าสินค้าว่างเปล่า', fieldErrors }, 400);
  }
  if (requestedItems.length > 50) {
    return c.json({ error: 'จำนวนรายการสินค้าในหนึ่งออเดอร์เกินกำหนด (สูงสุด 50 รายการ)' }, 400);
  }

  if (Object.keys(fieldErrors).length > 0) {
    return c.json({ error: 'กรุณาตรวจสอบข้อมูลที่กรอกให้ครบถ้วน', fieldErrors }, 400);
  }

  const validatedSlip = await validateSlipFile(slipFile as File);
  if (!validatedSlip.ok) {
    return c.json(
      { error: validatedSlip.error, fieldErrors: { slip: validatedSlip.error } },
      400
    );
  }

  const config = await getMergedSiteConfig(c.env.DB, c.env.SITE_URL);
  const resolvedItems: OrderItem[] = [];
  const saleQtyTotals = new Map<number, number>();
  let subtotal = 0;
  let hasPreorder = false;

  for (const item of requestedItems) {
    const qty = Math.floor(Number(item.quantity));
    if (!Number.isFinite(qty) || qty < 1 || qty > 99) {
      return c.json({ error: 'จำนวนสินค้าไม่ถูกต้อง' }, 400);
    }

    const row = await c.env.DB.prepare(`${PRODUCT_SELECT} WHERE p.id = ? AND p.is_active = 1`)
      .bind(item.productId)
      .first<ProductDbRow>();

    if (!row) {
      return c.json({ error: 'พบสินค้าที่ปิดการขายแล้วในตะกร้า กรุณากลับไปแก้ไขตะกร้า' }, 409);
    }

    const product = mapProductRow(row);
    if (product.zone === 'giveaway') {
      return c.json({ error: 'สินค้าแจกฟรีไม่สามารถสั่งซื้อผ่านหน้าชำระเงินได้' }, 400);
    }
    if (product.zone === 'preorder') {
      if (isPreorderClosed(product.preorder_close_at)) {
        return c.json(
          { error: `สินค้า "${product.name}" ปิดรับพรีออเดอร์แล้ว กรุณาลบออกจากตะกร้า` },
          409
        );
      }
      hasPreorder = true;
    }
    if (product.zone === 'sale') {
      const stock = product.stock ?? 0;
      const nextCombined = (saleQtyTotals.get(product.id) || 0) + qty;
      saleQtyTotals.set(product.id, nextCombined);
      if (stock <= 0) {
        return c.json(
          { error: `สินค้า "${product.name}" หมดแล้ว กรุณาลบออกจากตะกร้า` },
          409
        );
      }
      if (nextCombined > stock) {
        return c.json(
          { error: `สินค้า "${product.name}" คงเหลือเพียง ${stock} ชิ้น` },
          409
        );
      }
    }

    // ตรวจสอบตัวเลือกที่จำเป็น
    const selectedOptions: Record<string, string> = {};
    for (const group of product.options) {
      const val = item.selectedOptions?.[group.name]?.trim() || '';
      if (group.required && !val) {
        return c.json({ error: `กรุณาเลือก "${group.name}" ของสินค้า ${product.name}` }, 400);
      }
      if (val) {
        if (group.choices.length > 0 && !group.choices.includes(val)) {
          return c.json({ error: `ตัวเลือก "${val}" ไม่ถูกต้องสำหรับ ${product.name}` }, 400);
        }
        selectedOptions[group.name] = val;
      }
    }

    subtotal += product.price * qty;
    resolvedItems.push({
      product_id: product.id,
      product_slug: product.slug,
      product_name: product.name,
      zone: product.zone,
      selected_options: selectedOptions,
      unit_price: product.price,
      quantity: qty,
      image_url: product.images[0] || '',
    });
  }

  const shippingFee = Math.max(0, Number(config.payment.shippingFee) || 0);
  const total = subtotal + shippingFee;

  // ตัดสต็อกสินค้าพร้อมส่งแบบตรวจสอบเงื่อนไขพร้อมกัน (ป้องกัน oversell)
  const deductedSaleItems: Array<{ productId: number; qty: number }> = [];
  for (const item of resolvedItems) {
    if (item.zone === 'sale') {
      const res = await c.env.DB.prepare(
        'UPDATE products SET stock = stock - ?, updated_at = datetime(\'now\') WHERE id = ? AND stock >= ?'
      )
        .bind(item.quantity, item.product_id, item.quantity)
        .run();

      if ((res.meta?.changes ?? 0) === 0) {
        // คืนสต็อกที่ตัดไปแล้วก่อนหน้า
        for (const prev of deductedSaleItems) {
          await c.env.DB.prepare('UPDATE products SET stock = stock + ? WHERE id = ?')
            .bind(prev.qty, prev.productId)
            .run();
        }
        return c.json(
          { error: `สินค้า "${item.product_name}" คงเหลือไม่เพียงพอ กรุณาตรวจสอบตะกร้าอีกครั้ง` },
          409
        );
      }
      deductedSaleItems.push({ productId: item.product_id, qty: item.quantity });
    }
  }

  // สร้างรหัสออเดอร์ที่ไม่ซ้ำ
  let orderCode = generateOrderCode();
  for (let i = 0; i < 5; i++) {
    const exists = await c.env.DB.prepare('SELECT 1 FROM orders WHERE order_code = ?')
      .bind(orderCode)
      .first();
    if (!exists) break;
    orderCode = generateOrderCode();
  }

  // บันทึกสลิปลง private bucket ด้วยชื่อสุ่มที่เดาไม่ได้
  const slipKey = `slips/${orderCode}/${generateRandomHex(16)}.${validatedSlip.data.extension}`;
  await c.env.SLIPS_BUCKET.put(slipKey, validatedSlip.data.bytes, {
    httpMetadata: { contentType: validatedSlip.data.mimeType },
  });

  const customerSession = await getSession(c, 'customer');
  const phoneLast4 = phoneDigits.slice(-4);

  try {
    const insertOrder = await c.env.DB.prepare(
      `INSERT INTO orders (
        order_code, customer_id, customer_name, phone, phone_last4,
        address_line, province, postal_code, note,
        subtotal, shipping_fee, total, has_preorder, slip_file_key, status, is_demo
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'received', 0)`
    )
      .bind(
        orderCode,
        customerSession?.userId ?? null,
        customerName,
        phoneDigits,
        phoneLast4,
        addressLine,
        province,
        postalCode,
        note || null,
        subtotal,
        shippingFee,
        total,
        hasPreorder ? 1 : 0,
        slipKey
      )
      .run();

    const orderId = Number(insertOrder.meta.last_row_id);

    for (const item of resolvedItems) {
      await c.env.DB.prepare(
        `INSERT INTO order_items (
          order_id, product_id, product_slug, product_name, zone,
          selected_options_json, unit_price, quantity, image_url
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
        .bind(
          orderId,
          item.product_id,
          item.product_slug,
          item.product_name,
          item.zone,
          JSON.stringify(item.selected_options),
          item.unit_price,
          item.quantity,
          item.image_url
        )
        .run();
    }

    // แนบของรางวัลจัดส่งจริงจากตู้สุ่มกาชาเข้าออเดอร์เดียวกันโดยไม่คิดค่าส่งซ้ำ (เมื่อลูกค้าเข้าสู่ระบบและติ๊กเลือก)
    const rawGachaIds = Array.isArray(payload.gacha_draw_ids)
      ? Array.from(
          new Set(
            payload.gacha_draw_ids
              .map((n) => Number(n))
              .filter((n) => Number.isInteger(n) && n > 0)
          )
        ).slice(0, 100)
      : [];

    if (customerSession?.userId && rawGachaIds.length > 0) {
      await ensureGachaInitialized(c.env.DB);
      const ph = rawGachaIds.map(() => '?').join(',');
      const gDraws = await c.env.DB.prepare(
        `SELECT id, tier, prize_name, prize_image_url
         FROM gacha_draws
         WHERE customer_id = ? AND reward_type = 'physical' AND claim_status = 'unclaimed'
           AND id IN (${ph})`
      )
        .bind(customerSession.userId, ...rawGachaIds)
        .all<{ id: number; tier: string; prize_name: string; prize_image_url: string }>();

      const groupedGacha = new Map<
        string,
        { tier: string; name: string; image: string; qty: number }
      >();

      for (const gd of gDraws.results || []) {
        const upd = await c.env.DB.prepare(
          `UPDATE gacha_draws
           SET claim_status = 'claimed', claimed_order_code = ?
           WHERE id = ? AND customer_id = ? AND claim_status = 'unclaimed'`
        )
          .bind(orderCode, gd.id, customerSession.userId)
          .run();

        if ((upd.meta?.changes ?? 0) > 0) {
          const gk = `${gd.tier}::${gd.prize_name}`;
          const prev = groupedGacha.get(gk);
          if (prev) {
            prev.qty += 1;
          } else {
            groupedGacha.set(gk, {
              tier: gd.tier.toUpperCase(),
              name: gd.prize_name,
              image: gd.prize_image_url || '',
              qty: 1,
            });
          }
        }
      }

      for (const g of groupedGacha.values()) {
        await c.env.DB.prepare(
          `INSERT INTO order_items (
            order_id, product_id, product_slug, product_name, zone,
            selected_options_json, unit_price, quantity, image_url
          ) VALUES (?, NULL, ?, ?, 'sale', ?, 0, ?, ?)`
        )
          .bind(
            orderId,
            `gacha-${g.tier.toLowerCase()}`,
            `[รางวัลกาชา ${g.tier}] ${g.name}`,
            JSON.stringify({ ประเภท: 'ส่งรวมกับออเดอร์สินค้า' }),
            g.qty,
            g.image
          )
          .run();
      }
    }
  } catch {
    // หากบันทึกฐานข้อมูลไม่สำเร็จ ให้ลบไฟล์สลิปและคืนสต็อกทันที (ป้องกันข้อมูลค้าง)
    await c.env.SLIPS_BUCKET.delete(slipKey).catch(() => {});
    for (const prev of deductedSaleItems) {
      await c.env.DB.prepare('UPDATE products SET stock = stock + ? WHERE id = ?')
        .bind(prev.qty, prev.productId)
        .run()
        .catch(() => {});
    }
    return c.json({ error: 'ไม่สามารถบันทึกคำสั่งซื้อได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง' }, 500);
  }

  return c.json(
    {
      order_code: orderCode,
      status: 'received',
      subtotal,
      shipping_fee: shippingFee,
      total,
      has_preorder: hasPreorder,
      phone_last4: phoneLast4,
    },
    201
  );
});

publicRoutes.post('/api/orders/track', async (c) => {
  const ip = getClientIp(c);
  // จำกัด 12 ครั้งต่อ 10 นาทีต่อ IP กันการเดารหัสออเดอร์
  const rl = await checkRateLimit(c.env.DB, `track:${ip}`, 12, 600);
  if (!rl.allowed) {
    return c.json(
      {
        error: `ลองค้นหาหลายครั้งเกินไป กรุณารอ ${Math.ceil(rl.retryAfterSeconds / 60)} นาทีแล้วลองใหม่อีกครั้ง`,
        retryAfterSeconds: rl.retryAfterSeconds,
      },
      429
    );
  }

  const body = await c.req
    .json<{ order_code?: string; phone_last4?: string }>()
    .catch(() => ({} as { order_code?: string; phone_last4?: string }));

  const orderCode = (body.order_code || '').trim().toUpperCase();
  const phoneLast4 = (body.phone_last4 || '').trim();

  if (!orderCode || !/^\d{4}$/.test(phoneLast4)) {
    return c.json(
      { error: 'กรุณากรอกรหัสออเดอร์และเลข 4 ตัวท้ายของเบอร์โทรศัพท์ให้ถูกต้อง' },
      400
    );
  }

  // จำกัดเพิ่มเติมต่อรหัสออเดอร์ กันการสุ่มเลข 4 ตัวท้ายแบบกระจายหลาย IP
  const codeRl = await checkRateLimit(c.env.DB, `track_code:${orderCode}`, 20, 900);
  if (!codeRl.allowed) {
    return c.json(
      {
        error: `รหัสออเดอร์นี้มีการลองตรวจสอบถี่เกินไป กรุณารอ ${Math.ceil(codeRl.retryAfterSeconds / 60)} นาทีแล้วลองใหม่`,
        retryAfterSeconds: codeRl.retryAfterSeconds,
      },
      429
    );
  }

  const orderRow = await c.env.DB.prepare(
    `SELECT id, order_code, status, subtotal, shipping_fee, total, has_preorder,
            carrier_name, tracking_number, admin_note, created_at, updated_at
     FROM orders
     WHERE UPPER(order_code) = ? AND phone_last4 = ?`
  )
    .bind(orderCode, phoneLast4)
    .first<{
      id: number;
      order_code: string;
      status: OrderStatus;
      subtotal: number;
      shipping_fee: number;
      total: number;
      has_preorder: number;
      carrier_name: string | null;
      tracking_number: string | null;
      admin_note: string | null;
      created_at: string;
      updated_at: string;
    }>();

  if (!orderRow) {
    return c.json(
      { error: 'ไม่พบข้อมูลออเดอร์ที่ตรงกับรหัสออเดอร์และเลข 4 ตัวท้ายของเบอร์โทรศัพท์นี้' },
      404
    );
  }

  const itemsRes = await c.env.DB.prepare(
    `SELECT id, product_id, product_slug, product_name, zone,
            selected_options_json, unit_price, quantity, image_url
     FROM order_items WHERE order_id = ? ORDER BY id ASC`
  )
    .bind(orderRow.id)
    .all<{
      id: number;
      product_id: number;
      product_slug: string;
      product_name: string;
      zone: string;
      selected_options_json: string;
      unit_price: number;
      quantity: number;
      image_url: string;
    }>();

  const items: OrderItem[] = (itemsRes.results || []).map((row) => {
    let selected_options: Record<string, string> = {};
    try {
      selected_options = JSON.parse(row.selected_options_json);
    } catch {
      selected_options = {};
    }
    return {
      id: row.id,
      product_id: row.product_id,
      product_slug: row.product_slug,
      product_name: row.product_name,
      zone: row.zone as OrderItem['zone'],
      selected_options,
      unit_price: row.unit_price,
      quantity: row.quantity,
      image_url: row.image_url,
    };
  });

  // ไม่ส่งที่อยู่เต็ม เบอร์โทรเต็ม หรือไฟล์สลิปกลับไปเด็ดขาด
  const result: OrderPublicView = {
    order_code: orderRow.order_code,
    status: orderRow.status,
    subtotal: orderRow.subtotal,
    shipping_fee: orderRow.shipping_fee,
    total: orderRow.total,
    has_preorder: Boolean(orderRow.has_preorder),
    carrier_name: orderRow.carrier_name,
    tracking_number: orderRow.tracking_number,
    admin_note: orderRow.admin_note,
    created_at: orderRow.created_at,
    updated_at: orderRow.updated_at,
    items,
  };

  return c.json({ order: result });
});

publicRoutes.get('/api/credits', async (c) => {
  const res = await c.env.DB.prepare(
    'SELECT id, role, artist_name, profile_url, image_url, sort_order FROM credits ORDER BY sort_order ASC, id ASC'
  ).all();
  return c.json({ credits: res.results || [] });
});

publicRoutes.get('/api/art-gallery', async (c) => {
  await ensureArtGalleryInitialized(c.env.DB);
  const res = await c.env.DB.prepare(
    `SELECT id, slug, title, category, image_url, fit, download_url, allow_download, sort_order, is_active
     FROM art_gallery_items
     WHERE is_active = 1
     ORDER BY sort_order ASC, id ASC`
  ).all<ArtGalleryDbRow>();
  return c.json({ items: (res.results || []).map(mapArtGalleryRow) });
});

// ======================== FAN NOTES (บอร์ดโน้ตแฟนคลับ) ========================

publicRoutes.get('/api/fan-notes', async (c) => {
  await ensureFanNotesInitialized(c.env.DB);
  const [notesRes, countRow] = await Promise.all([
    c.env.DB.prepare(
      `SELECT id, author_name, message, color, sticker, rotation, likes_count, is_pinned, is_hidden, xevie_reply, created_at
       FROM fan_notes
       WHERE is_hidden = 0
       ORDER BY is_pinned DESC, id DESC
       LIMIT 240`
    ).all<FanNoteDbRow>(),
    c.env.DB.prepare('SELECT COUNT(*) as cnt FROM fan_notes WHERE is_hidden = 0').first<{
      cnt: number;
    }>(),
  ]);

  return c.json({
    notes: (notesRes.results || []).map((r) => mapFanNoteRow(r, false)),
    total: Number(countRow?.cnt) || 0,
  });
});

publicRoutes.post('/api/fan-notes', async (c) => {
  if (!verifyOriginAndCsrf(c)) {
    return c.json({ error: 'คำขอไม่ผ่านการตรวจสอบแหล่งที่มา' }, 403);
  }

  await ensureFanNotesInitialized(c.env.DB);

  const ip = getClientIp(c);
  const rl = await checkRateLimit(c.env.DB, `fan_note_post:${ip}`, 5, 300);
  if (!rl.allowed) {
    return c.json(
      { error: 'คุณแปะโน้ตถี่เกินไป กรุณารอสักครู่แล้วลองใหม่อีกครั้งนะคะ' },
      429
    );
  }

  const body = await c.req
    .json<{
      author_name?: string;
      message?: string;
      color?: string;
      sticker?: string;
    }>()
    .catch(() => ({} as Record<string, string | undefined>));

  const authorName = String(body.author_name || '')
    .replace(/\s+/g, ' ')
    .trim();
  const message = String(body.message || '')
    .replace(/\r\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  if (!authorName || authorName.length > 40) {
    return c.json({ error: 'กรุณากรอกชื่อเล่นความยาว 1–40 ตัวอักษร' }, 400);
  }
  if (!message || message.length > 300) {
    return c.json({ error: 'กรุณาเขียนข้อความความยาว 1–300 ตัวอักษร' }, 400);
  }

  const color: FanNoteColor = VALID_FAN_NOTE_COLORS.has(body.color as FanNoteColor)
    ? (body.color as FanNoteColor)
    : 'pink';
  const sticker: FanNoteSticker = VALID_FAN_NOTE_STICKERS.has(body.sticker as FanNoteSticker)
    ? (body.sticker as FanNoteSticker)
    : 'rose';

  // สุ่มองศาเอียงเบา ๆ (-2.8 ถึง +2.8 องศา) ให้เหมือนโน้ตที่แปะจริงบนบอร์ด
  const randBytes = new Uint8Array(1);
  crypto.getRandomValues(randBytes);
  const rotation = Math.round(((randBytes[0] / 255) * 5.6 - 2.8) * 10) / 10;

  const inserted = await c.env.DB.prepare(
    `INSERT INTO fan_notes (author_name, message, color, sticker, rotation, likes_count, is_pinned, is_hidden)
     VALUES (?, ?, ?, ?, ?, 0, 0, 0)
     RETURNING id, author_name, message, color, sticker, rotation, likes_count, is_pinned, is_hidden, xevie_reply, created_at`
  )
    .bind(authorName, message, color, sticker, rotation)
    .first<FanNoteDbRow>();

  if (!inserted) {
    return c.json({ error: 'ไม่สามารถแปะโน้ตได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง' }, 500);
  }

  return c.json({ note: mapFanNoteRow(inserted, false) }, 201);
});

publicRoutes.post('/api/fan-notes/:id/like', async (c) => {
  if (!verifyOriginAndCsrf(c)) {
    return c.json({ error: 'คำขอไม่ผ่านการตรวจสอบแหล่งที่มา' }, 403);
  }

  await ensureFanNotesInitialized(c.env.DB);
  const id = parsePositiveIntId(c.req.param('id'));
  if (!id) {
    return c.json({ error: 'รหัสโน้ตไม่ถูกต้อง' }, 400);
  }

  const ip = getClientIp(c);
  const rl = await checkRateLimit(c.env.DB, `fan_note_like:${ip}:${id}`, 1, 86_400);
  if (!rl.allowed) {
    const existing = await c.env.DB.prepare(
      'SELECT likes_count FROM fan_notes WHERE id = ? AND is_hidden = 0'
    )
      .bind(id)
      .first<{ likes_count: number }>();
    return c.json({
      alreadyLiked: true,
      likes_count: Number(existing?.likes_count) || 0,
    });
  }

  const updated = await c.env.DB.prepare(
    `UPDATE fan_notes
     SET likes_count = likes_count + 1
     WHERE id = ? AND is_hidden = 0
     RETURNING likes_count`
  )
    .bind(id)
    .first<{ likes_count: number }>();

  if (!updated) {
    return c.json({ error: 'ไม่พบโน้ตที่ต้องการ' }, 404);
  }

  return c.json({
    alreadyLiked: false,
    likes_count: Number(updated.likes_count) || 0,
  });
});

// ======================== EVENTS (โซนอีเว้นท์ คลิป & แจกของ) ========================

publicRoutes.get('/api/events', async (c) => {
  await ensureEventsInitialized(c.env.DB);
  const res = await c.env.DB.prepare(
    `SELECT id, title, category, status, description, media_url, video_embed_url,
            external_url, external_label, event_date_label, is_pinned, is_active,
            sort_order, created_at, updated_at
     FROM events
     WHERE is_active = 1
     ORDER BY is_pinned DESC, sort_order ASC, id DESC`
  ).all<EventDbRow>();

  return c.json({
    events: (res.results || []).map(mapEventRow),
  });
});

// เสิร์ฟเฉพาะไฟล์สาธารณะจาก MEDIA_BUCKET ด้วย whitelist เท่านั้น (ห้ามเข้าถึง SLIPS_BUCKET เด็ดขาด)
// รองรับ HTTP Range request (206 Partial Content) เพื่อให้คลิปวิดีโอขนาดใหญ่เล่นและกรอเวลาได้ลื่นไหล
publicRoutes.get('/media/*', async (c) => {
  let key = '';
  try {
    key = decodeURIComponent(c.req.path.replace(/^\/media\//, ''));
  } catch {
    return c.notFound();
  }
  if (key.includes('..') || !/^(images|wallpapers)\/[a-zA-Z0-9._-]+$/.test(key)) {
    return c.notFound();
  }

  const rangeHeader = c.req.header('range');
  const object = rangeHeader
    ? await c.env.MEDIA_BUCKET.get(key, { range: c.req.raw.headers })
    : await c.env.MEDIA_BUCKET.get(key);

  if (!object) {
    return c.notFound();
  }

  const headers = new Headers();
  headers.set('Content-Type', object.httpMetadata?.contentType || 'application/octet-stream');
  headers.set('Accept-Ranges', 'bytes');
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('Content-Security-Policy', "default-src 'none'; sandbox");
  headers.set('Cache-Control', 'public, max-age=31536000, immutable');

  if (rangeHeader && object.range) {
    const r = object.range as { offset?: number; length?: number; suffix?: number };
    const total = object.size;
    let start = 0;
    let end = total - 1;
    if (typeof r.suffix === 'number') {
      start = Math.max(0, total - r.suffix);
      end = total - 1;
    } else {
      start = r.offset ?? 0;
      end = r.length !== undefined ? Math.min(total - 1, start + r.length - 1) : total - 1;
    }
    const contentLength = Math.max(0, end - start + 1);
    headers.set('Content-Range', `bytes ${start}-${end}/${total}`);
    headers.set('Content-Length', String(contentLength));
    return new Response(object.body, { status: 206, headers });
  }

  headers.set('Content-Length', String(object.size));
  return new Response(object.body, { status: 200, headers });
});
