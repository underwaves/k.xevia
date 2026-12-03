import { Hono, type Context } from 'hono';
import type { Env, SessionInfo } from '../types';
import {
  ensureAdminBootstrapped,
  ensureArtGalleryInitialized,
  ensureEventsInitialized,
  ensureFanNotesInitialized,
  ensureProductDownloadColumn,
  getMergedSiteConfig,
  mapArtGalleryRow,
  mapEventRow,
  mapFanNoteRow,
  mapProductRow,
  saveSiteConfigOverrides,
  seedMissingDefaultArtGallery,
  VALID_EVENT_CATEGORIES,
  VALID_EVENT_STATUSES,
  type ArtGalleryDbRow,
  type EventDbRow,
  type FanNoteDbRow,
  type ProductDbRow,
} from '../db';
import {
  ADMIN_COOKIE,
  buildClearCookie,
  buildSessionCookie,
  checkRateLimit,
  createSession,
  generateRandomHex,
  getClientIp,
  getSession,
  hashPassword,
  MAX_MULTIPART_MEDIA_BYTES,
  MAX_PASSWORD_LENGTH,
  parsePositiveIntId,
  sanitizeExternalUrl,
  sanitizeMediaUrl,
  sanitizeWallpaperKey,
  validateImageFile,
  validateMediaHeader,
  validateWallpaperFile,
  verifyOriginAndCsrf,
  verifyPassword,
  verifyPasswordConstantTime,
} from '../security';
import type { SiteConfig } from '../../src/config/site.config';
import type { OrderAdminView, OrderStatus } from '../../src/types';

export const adminRoutes = new Hono<{ Bindings: Env }>();

function isHttpsRequest(url: string): boolean {
  return url.startsWith('https://');
}

async function requireAdmin(
  c: Context<{ Bindings: Env }>,
  requireCsrf = false
): Promise<{ session: SessionInfo } | { response: Response }> {
  const session = await getSession(c, 'admin');
  if (!session) {
    return { response: c.json({ error: 'กรุณาเข้าสู่ระบบผู้ดูแลร้าน' }, 401) };
  }
  if (requireCsrf && !verifyOriginAndCsrf(c, session.csrfToken)) {
    return { response: c.json({ error: 'คำขอไม่ผ่านการตรวจสอบความปลอดภัย (CSRF)' }, 403) };
  }
  return { session };
}

adminRoutes.get('/api/admin/me', async (c) => {
  await ensureAdminBootstrapped(c.env);
  const session = await getSession(c, 'admin');
  if (!session) {
    return c.json({ authenticated: false, admin: null, csrfToken: null });
  }
  const admin = await c.env.DB.prepare('SELECT id, username FROM admin_users WHERE id = ?')
    .bind(session.userId)
    .first<{ id: number; username: string }>();
  if (!admin) {
    return c.json({ authenticated: false, admin: null, csrfToken: null });
  }
  return c.json({ authenticated: true, admin, csrfToken: session.csrfToken });
});

adminRoutes.post('/api/admin/login', async (c) => {
  await ensureAdminBootstrapped(c.env);
  if (!verifyOriginAndCsrf(c)) {
    return c.json({ error: 'คำขอไม่ผ่านการตรวจสอบแหล่งที่มา' }, 403);
  }

  const ip = getClientIp(c);
  const rl = await checkRateLimit(c.env.DB, `admin_login:${ip}`, 10, 900);
  if (!rl.allowed) {
    return c.json({ error: 'พยายามเข้าสู่ระบบหลายครั้งเกินไป กรุณารอ 15 นาที' }, 429);
  }

  const body = await c.req
    .json<{ username?: string; password?: string }>()
    .catch(() => ({} as { username?: string; password?: string }));
  const username = (body.username || '').trim().slice(0, 64);
  const password = body.password || '';

  if (username) {
    const userRl = await checkRateLimit(
      c.env.DB,
      `admin_login_user:${username.toLowerCase()}`,
      10,
      900
    );
    if (!userRl.allowed) {
      return c.json({ error: 'พยายามเข้าสู่ระบบหลายครั้งเกินไป กรุณารอ 15 นาที' }, 429);
    }
  }

  const user = await c.env.DB.prepare(
    'SELECT id, username, password_hash FROM admin_users WHERE username = ?'
  )
    .bind(username)
    .first<{ id: number; username: string; password_hash: string }>();

  const valid = await verifyPasswordConstantTime(password, user?.password_hash);
  if (!user || !valid) {
    return c.json({ error: 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง' }, 401);
  }

  const { sessionId, csrfToken, maxAgeSeconds } = await createSession(c.env.DB, 'admin', user.id);
  c.header(
    'Set-Cookie',
    buildSessionCookie(ADMIN_COOKIE, sessionId, maxAgeSeconds, isHttpsRequest(c.req.url))
  );

  return c.json({
    authenticated: true,
    admin: { id: user.id, username: user.username },
    csrfToken,
  });
});

adminRoutes.post('/api/admin/logout', async (c) => {
  const session = await getSession(c, 'admin');
  if (session) {
    if (!verifyOriginAndCsrf(c, session.csrfToken)) {
      return c.json({ error: 'CSRF token ไม่ถูกต้อง' }, 403);
    }
    await c.env.DB.prepare('DELETE FROM sessions WHERE id = ?').bind(session.sessionId).run();
  }
  c.header('Set-Cookie', buildClearCookie(ADMIN_COOKIE, isHttpsRequest(c.req.url)));
  return c.json({ ok: true });
});

adminRoutes.post('/api/admin/change-password', async (c) => {
  const auth = await requireAdmin(c, true);
  if ('response' in auth) return auth.response;

  const ip = getClientIp(c);
  const rl = await checkRateLimit(c.env.DB, `admin_chpass:${ip}`, 8, 900);
  if (!rl.allowed) {
    return c.json({ error: 'ลองเปลี่ยนรหัสผ่านหลายครั้งเกินไป กรุณารอ 15 นาที' }, 429);
  }

  const body = await c.req
    .json<{ current_password?: string; new_password?: string }>()
    .catch(() => ({} as { current_password?: string; new_password?: string }));

  const currentPassword = body.current_password || '';
  const newPassword = body.new_password || '';
  if (newPassword.length < 8 || newPassword.length > MAX_PASSWORD_LENGTH) {
    return c.json({ error: `รหัสผ่านใหม่ต้องมี 8–${MAX_PASSWORD_LENGTH} ตัวอักษร` }, 400);
  }

  const user = await c.env.DB.prepare('SELECT id, password_hash FROM admin_users WHERE id = ?')
    .bind(auth.session.userId)
    .first<{ id: number; password_hash: string }>();
  if (!user || !(await verifyPassword(currentPassword, user.password_hash))) {
    return c.json({ error: 'รหัสผ่านเดิมไม่ถูกต้อง' }, 400);
  }

  const nextHash = await hashPassword(newPassword);
  await c.env.DB.prepare('UPDATE admin_users SET password_hash = ? WHERE id = ?')
    .bind(nextHash, user.id)
    .run();

  // เพิกถอนเซสชันเดิมทั้งหมดของผู้ดูแลคนนี้ แล้วออก session + CSRF token ใหม่ทันที
  await c.env.DB.prepare("DELETE FROM sessions WHERE user_type = 'admin' AND user_id = ?")
    .bind(user.id)
    .run();

  const { sessionId, csrfToken, maxAgeSeconds } = await createSession(c.env.DB, 'admin', user.id);
  c.header(
    'Set-Cookie',
    buildSessionCookie(ADMIN_COOKIE, sessionId, maxAgeSeconds, isHttpsRequest(c.req.url))
  );

  return c.json({ ok: true, csrfToken });
});

// ======================== ORDERS & SLIPS ========================

adminRoutes.get('/api/admin/orders', async (c) => {
  const auth = await requireAdmin(c);
  if ('response' in auth) return auth.response;

  const status = c.req.query('status');
  const q = c.req.query('q')?.trim();

  const where: string[] = ['1=1'];
  const binds: unknown[] = [];

  if (status && status !== 'all') {
    where.push('status = ?');
    binds.push(status);
  }
  if (q) {
    where.push('(order_code LIKE ? OR customer_name LIKE ? OR phone LIKE ? OR tracking_number LIKE ?)');
    binds.push(`%${q}%`, `%${q}%`, `%${q}%`, `%${q}%`);
  }

  const sql = `SELECT * FROM orders WHERE ${where.join(' AND ')} ORDER BY created_at DESC, id DESC`;
  const stmt = c.env.DB.prepare(sql);
  const res = await (binds.length ? stmt.bind(...binds) : stmt).all<Record<string, unknown>>();

  const orders: OrderAdminView[] = [];
  for (const row of res.results || []) {
    const itemsRes = await c.env.DB.prepare(
      'SELECT id, product_id, product_slug, product_name, zone, selected_options_json, unit_price, quantity, image_url FROM order_items WHERE order_id = ?'
    )
      .bind(row.id)
      .all<Record<string, unknown>>();

    orders.push({
      id: Number(row.id),
      order_code: String(row.order_code),
      customer_name: String(row.customer_name),
      phone: String(row.phone),
      address_line: String(row.address_line),
      province: String(row.province),
      postal_code: String(row.postal_code),
      note: row.note ? String(row.note) : null,
      subtotal: Number(row.subtotal),
      shipping_fee: Number(row.shipping_fee),
      total: Number(row.total),
      has_preorder: Boolean(row.has_preorder),
      slip_file_key: row.slip_file_key ? String(row.slip_file_key) : null,
      has_slip: Boolean(row.slip_file_key),
      status: String(row.status) as OrderStatus,
      carrier_name: row.carrier_name ? String(row.carrier_name) : null,
      tracking_number: row.tracking_number ? String(row.tracking_number) : null,
      admin_note: row.admin_note ? String(row.admin_note) : null,
      is_demo: Boolean(row.is_demo),
      created_at: String(row.created_at),
      updated_at: String(row.updated_at),
      items: (itemsRes.results || []).map((it) => ({
        id: Number(it.id),
        product_id: Number(it.product_id),
        product_slug: String(it.product_slug),
        product_name: String(it.product_name),
        zone: String(it.zone) as OrderAdminView['items'][number]['zone'],
        selected_options: (() => {
          try {
            return JSON.parse(String(it.selected_options_json || '{}'));
          } catch {
            return {};
          }
        })(),
        unit_price: Number(it.unit_price),
        quantity: Number(it.quantity),
        image_url: String(it.image_url || ''),
      })),
    });
  }

  return c.json({ orders });
});

// เสิร์ฟรูปสลิปเฉพาะผู้ดูแลร้านเท่านั้น (ห้ามแคชสาธารณะ)
adminRoutes.get('/api/admin/orders/:id/slip', async (c) => {
  const auth = await requireAdmin(c);
  if ('response' in auth) return auth.response;

  const id = parsePositiveIntId(c.req.param('id'));
  if (!id) return c.json({ error: 'รหัสออเดอร์ไม่ถูกต้อง' }, 400);
  const order = await c.env.DB.prepare('SELECT slip_file_key FROM orders WHERE id = ?')
    .bind(id)
    .first<{ slip_file_key: string | null }>();

  if (!order?.slip_file_key) {
    return c.json({ error: 'ไม่มีไฟล์สลิปสำหรับออเดอร์นี้' }, 404);
  }

  const obj = await c.env.SLIPS_BUCKET.get(order.slip_file_key);
  if (!obj) {
    return c.json({ error: 'ไม่พบไฟล์สลิปในที่จัดเก็บ' }, 404);
  }

  const headers = new Headers();
  headers.set('Content-Type', obj.httpMetadata?.contentType || 'image/jpeg');
  headers.set('Cache-Control', 'private, no-store, max-age=0');
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('X-Frame-Options', 'DENY');
  headers.set('Content-Security-Policy', "default-src 'none'; sandbox");
  return new Response(obj.body, { headers });
});

adminRoutes.patch('/api/admin/orders/:id', async (c) => {
  const auth = await requireAdmin(c, true);
  if ('response' in auth) return auth.response;

  const id = parsePositiveIntId(c.req.param('id'));
  if (!id) return c.json({ error: 'รหัสออเดอร์ไม่ถูกต้อง' }, 400);
  const body = await c.req
    .json<{
      status?: OrderStatus;
      carrier_name?: string | null;
      tracking_number?: string | null;
      admin_note?: string | null;
    }>()
    .catch(() => ({} as Record<string, unknown>));

  const allowedStatuses = new Set<OrderStatus>([
    'received',
    'slip_verified',
    'preparing',
    'shipped',
    'delivered',
    'slip_invalid',
    'cancelled',
  ]);

  const existing = await c.env.DB.prepare('SELECT id, status FROM orders WHERE id = ?')
    .bind(id)
    .first<{ id: number; status: OrderStatus }>();
  if (!existing) {
    return c.json({ error: 'ไม่พบออเดอร์' }, 404);
  }

  const nextStatus =
    typeof body.status === 'string' && allowedStatuses.has(body.status as OrderStatus)
      ? (body.status as OrderStatus)
      : existing.status;

  const carrierName =
    body.carrier_name !== undefined ? String(body.carrier_name || '').trim() || null : undefined;
  const trackingNumber =
    body.tracking_number !== undefined
      ? String(body.tracking_number || '').trim() || null
      : undefined;
  const adminNote =
    body.admin_note !== undefined ? String(body.admin_note || '').trim() || null : undefined;

  // ถ้าเปลี่ยนสถานะเป็นยกเลิกครั้งแรก ให้คืนสต็อกสินค้าพร้อมส่ง
  if (nextStatus === 'cancelled' && existing.status !== 'cancelled') {
    const items = await c.env.DB.prepare(
      "SELECT product_id, quantity FROM order_items WHERE order_id = ? AND zone = 'sale'"
    )
      .bind(id)
      .all<{ product_id: number; quantity: number }>();
    for (const item of items.results || []) {
      await c.env.DB.prepare('UPDATE products SET stock = stock + ? WHERE id = ?')
        .bind(item.quantity, item.product_id)
        .run();
    }
  } else if (existing.status === 'cancelled' && nextStatus !== 'cancelled') {
    // หากเปลี่ยนกลับจากยกเลิกเป็นสถานะใช้งาน ให้หักสต็อกสินค้าพร้อมส่งกลับ (ป้องกันคืนสต็อกซ้ำ)
    const items = await c.env.DB.prepare(
      "SELECT product_id, quantity FROM order_items WHERE order_id = ? AND zone = 'sale'"
    )
      .bind(id)
      .all<{ product_id: number; quantity: number }>();
    const deducted: Array<{ product_id: number; quantity: number }> = [];
    for (const item of items.results || []) {
      const res = await c.env.DB.prepare(
        'UPDATE products SET stock = stock - ? WHERE id = ? AND stock >= ?'
      )
        .bind(item.quantity, item.product_id, item.quantity)
        .run();
      if ((res.meta?.changes ?? 0) === 0) {
        for (const prev of deducted) {
          await c.env.DB.prepare('UPDATE products SET stock = stock + ? WHERE id = ?')
            .bind(prev.quantity, prev.product_id)
            .run();
        }
        return c.json(
          { error: 'สต็อกสินค้าพร้อมส่งไม่เพียงพอสำหรับเปลี่ยนสถานะออเดอร์นี้กลับจากการยกเลิก' },
          409
        );
      }
      deducted.push(item);
    }
  }

  await c.env.DB.prepare(
    `UPDATE orders SET
      status = ?,
      carrier_name = COALESCE(?, carrier_name),
      tracking_number = COALESCE(?, tracking_number),
      admin_note = COALESCE(?, admin_note),
      updated_at = datetime('now')
     WHERE id = ?`
  )
    .bind(
      nextStatus,
      carrierName === undefined ? null : carrierName,
      trackingNumber === undefined ? null : trackingNumber,
      adminNote === undefined ? null : adminNote,
      id
    )
    .run();

  // หากต้องการล้างค่า carrier/tracking/note ที่ส่งมาเป็น "" ชัดเจน
  if (body.carrier_name === '') {
    await c.env.DB.prepare('UPDATE orders SET carrier_name = NULL WHERE id = ?').bind(id).run();
  }
  if (body.tracking_number === '') {
    await c.env.DB.prepare('UPDATE orders SET tracking_number = NULL WHERE id = ?').bind(id).run();
  }
  if (body.admin_note === '') {
    await c.env.DB.prepare('UPDATE orders SET admin_note = NULL WHERE id = ?').bind(id).run();
  }

  return c.json({ ok: true, status: nextStatus });
});

adminRoutes.delete('/api/admin/orders/:id', async (c) => {
  const auth = await requireAdmin(c, true);
  if ('response' in auth) return auth.response;

  const id = parsePositiveIntId(c.req.param('id'));
  if (!id) return c.json({ error: 'รหัสออเดอร์ไม่ถูกต้อง' }, 400);
  const order = await c.env.DB.prepare('SELECT slip_file_key FROM orders WHERE id = ?')
    .bind(id)
    .first<{ slip_file_key: string | null }>();

  if (order?.slip_file_key) {
    await c.env.SLIPS_BUCKET.delete(order.slip_file_key);
  }
  await c.env.DB.prepare('DELETE FROM orders WHERE id = ?').bind(id).run();
  return c.json({ ok: true });
});

function escapeCsvCell(value: unknown): string {
  let str = String(value ?? '');
  // ป้องกัน CSV formula injection
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

adminRoutes.get('/api/admin/orders/export.csv', async (c) => {
  const auth = await requireAdmin(c);
  if ('response' in auth) return auth.response;

  const res = await c.env.DB.prepare(
    'SELECT * FROM orders ORDER BY created_at DESC, id DESC'
  ).all<Record<string, unknown>>();

  const header = [
    'รหัสออเดอร์',
    'วันที่สั่งซื้อ',
    'สถานะ',
    'ชื่อผู้รับ',
    'เบอร์โทร',
    'ที่อยู่',
    'จังหวัด',
    'รหัสไปรษณีย์',
    'รายการสินค้า',
    'ค่าสินค้า',
    'ค่าจัดส่ง',
    'ยอดรวม',
    'ขนส่ง',
    'เลขพัสดุ',
    'หมายเหตุลูกค้า',
    'หมายเหตุผู้ดูแล',
  ];

  const lines: string[] = [header.map(escapeCsvCell).join(',')];

  for (const row of res.results || []) {
    const itemsRes = await c.env.DB.prepare(
      'SELECT product_name, selected_options_json, quantity FROM order_items WHERE order_id = ?'
    )
      .bind(row.id)
      .all<{ product_name: string; selected_options_json: string; quantity: number }>();

    const itemSummary = (itemsRes.results || [])
      .map((it) => {
        let optStr = '';
        try {
          const opts = JSON.parse(it.selected_options_json) as Record<string, string>;
          const vals = Object.values(opts);
          if (vals.length) optStr = ` (${vals.join(', ')})`;
        } catch {
          optStr = '';
        }
        return `${it.product_name}${optStr} x${it.quantity}`;
      })
      .join(' | ');

    lines.push(
      [
        row.order_code,
        row.created_at,
        row.status,
        row.customer_name,
        row.phone,
        row.address_line,
        row.province,
        row.postal_code,
        itemSummary,
        row.subtotal,
        row.shipping_fee,
        row.total,
        row.carrier_name ?? '',
        row.tracking_number ?? '',
        row.note ?? '',
        row.admin_note ?? '',
      ]
        .map(escapeCsvCell)
        .join(',')
    );
  }

  // ใส่ UTF-8 BOM เพื่อให้เปิดภาษาไทยใน Excel ได้ไม่เพี้ยน
  const csv = `\uFEFF${lines.join('\r\n')}`;
  return new Response(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="xevie-orders-${new Date().toISOString().slice(0, 10)}.csv"`,
      'Cache-Control': 'private, no-store',
    },
  });
});

// ======================== PRODUCTS & CATEGORIES ========================

const PRODUCT_SELECT = `
  SELECT p.*, c.name AS category_name
  FROM products p
  LEFT JOIN categories c ON c.id = p.category_id
`;

adminRoutes.get('/api/admin/products', async (c) => {
  const auth = await requireAdmin(c);
  if ('response' in auth) return auth.response;

  await ensureProductDownloadColumn(c.env.DB);
  const res = await c.env.DB.prepare(`${PRODUCT_SELECT} ORDER BY p.id DESC`).all<ProductDbRow>();
  return c.json({ products: (res.results || []).map(mapProductRow) });
});

function slugify(input: string): string {
  const cleaned = input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\u0E00-\u0E7F\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return cleaned || `item-${Date.now()}`;
}

function sanitizeProductOptions(raw: unknown): Array<{ name: string; required: boolean; choices: string[] }> {
  if (!Array.isArray(raw)) return [];
  return raw
    .slice(0, 20)
    .map((g) => {
      const rec = (g && typeof g === 'object' ? g : {}) as Record<string, unknown>;
      const name = String(rec.name || '').trim().slice(0, 80);
      const required = Boolean(rec.required);
      const choices = Array.isArray(rec.choices)
        ? rec.choices
            .slice(0, 50)
            .map((ch) => String(ch || '').trim().slice(0, 80))
            .filter(Boolean)
        : [];
      return { name, required, choices };
    })
    .filter((g) => g.name.length > 0 && g.choices.length > 0);
}

adminRoutes.post('/api/admin/products', async (c) => {
  const auth = await requireAdmin(c, true);
  if ('response' in auth) return auth.response;

  const body = await c.req
    .json<Record<string, unknown>>()
    .catch(() => ({}) as Record<string, unknown>);
  const name = String(body.name || '').trim();
  const zone = String(body.zone || 'sale');
  if (!name) return c.json({ error: 'กรุณากรอกชื่อสินค้า' }, 400);
  if (!['preorder', 'giveaway', 'sale'].includes(zone)) {
    return c.json({ error: 'โซนสินค้าไม่ถูกต้อง' }, 400);
  }

  let slug = slugify(String(body.slug || name));
  const dup = await c.env.DB.prepare('SELECT id FROM products WHERE slug = ?').bind(slug).first();
  if (dup) slug = `${slug}-${Date.now().toString(36)}`;

  const categoryId = body.category_id ? Number(body.category_id) : null;
  const price = zone === 'giveaway' ? 0 : Math.max(0, Math.floor(Number(body.price) || 0));
  const images = Array.isArray(body.images)
    ? body.images.map((u) => sanitizeMediaUrl(u)).filter((u): u is string => Boolean(u))
    : [];
  const description = String(body.description || '');
  const options = sanitizeProductOptions(body.options);
  const stock =
    zone === 'sale'
      ? Math.max(0, Math.floor(Number(body.stock ?? 0)))
      : body.stock === null || body.stock === '' || body.stock === undefined
        ? null
        : Math.max(0, Math.floor(Number(body.stock)));
  const preorderCloseAt = body.preorder_close_at ? String(body.preorder_close_at) : null;
  const estimatedShipAt = body.estimated_ship_at ? String(body.estimated_ship_at) : null;
  const downloadFileKey = sanitizeWallpaperKey(body.download_file_key);
  const downloadFilename = body.download_filename ? String(body.download_filename) : null;
  await ensureProductDownloadColumn(c.env.DB);
  const deviceTag =
    body.device_tag && ['mobile', 'desktop', 'both'].includes(String(body.device_tag))
      ? String(body.device_tag)
      : null;
  const allowDownload = body.allow_download ? 1 : 0;
  const isFeatured = body.is_featured ? 1 : 0;
  const isActive = body.is_active === false ? 0 : 1;
  const isDemo = body.is_demo ? 1 : 0;

  const res = await c.env.DB.prepare(
    `INSERT INTO products (
      slug, name, zone, category_id, price, images_json, description, options_json,
      stock, preorder_close_at, estimated_ship_at, download_file_key, download_filename,
      device_tag, allow_download, is_featured, is_active, is_demo
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(
      slug,
      name,
      zone,
      categoryId,
      price,
      JSON.stringify(images),
      description,
      JSON.stringify(options),
      stock,
      preorderCloseAt,
      estimatedShipAt,
      downloadFileKey,
      downloadFilename,
      deviceTag,
      allowDownload,
      isFeatured,
      isActive,
      isDemo
    )
    .run();

  return c.json({ id: Number(res.meta.last_row_id), slug }, 201);
});

adminRoutes.put('/api/admin/products/:id', async (c) => {
  const auth = await requireAdmin(c, true);
  if ('response' in auth) return auth.response;

  const id = parsePositiveIntId(c.req.param('id'));
  if (!id) return c.json({ error: 'รหัสสินค้าไม่ถูกต้อง' }, 400);
  const existing = await c.env.DB.prepare('SELECT id FROM products WHERE id = ?').bind(id).first();
  if (!existing) return c.json({ error: 'ไม่พบสินค้า' }, 404);

  const body = await c.req
    .json<Record<string, unknown>>()
    .catch(() => ({}) as Record<string, unknown>);
  const name = String(body.name || '').trim();
  const zone = String(body.zone || 'sale');
  if (!name) return c.json({ error: 'กรุณากรอกชื่อสินค้า' }, 400);
  if (!['preorder', 'giveaway', 'sale'].includes(zone)) {
    return c.json({ error: 'โซนสินค้าไม่ถูกต้อง' }, 400);
  }

  const slug = slugify(String(body.slug || name));
  const dup = await c.env.DB.prepare('SELECT id FROM products WHERE slug = ? AND id != ?')
    .bind(slug, id)
    .first();
  if (dup) return c.json({ error: 'Slug นี้ถูกใช้กับสินค้าอื่นแล้ว' }, 409);

  const categoryId = body.category_id ? Number(body.category_id) : null;
  const price = zone === 'giveaway' ? 0 : Math.max(0, Math.floor(Number(body.price) || 0));
  const images = Array.isArray(body.images)
    ? body.images.map((u) => sanitizeMediaUrl(u)).filter((u): u is string => Boolean(u))
    : [];
  const description = String(body.description || '');
  const options = sanitizeProductOptions(body.options);
  const stock =
    zone === 'sale'
      ? Math.max(0, Math.floor(Number(body.stock ?? 0)))
      : body.stock === null || body.stock === '' || body.stock === undefined
        ? null
        : Math.max(0, Math.floor(Number(body.stock)));
  const preorderCloseAt = body.preorder_close_at ? String(body.preorder_close_at) : null;
  const estimatedShipAt = body.estimated_ship_at ? String(body.estimated_ship_at) : null;
  const downloadFileKey = sanitizeWallpaperKey(body.download_file_key);
  const downloadFilename = body.download_filename ? String(body.download_filename) : null;
  await ensureProductDownloadColumn(c.env.DB);
  const deviceTag =
    body.device_tag && ['mobile', 'desktop', 'both'].includes(String(body.device_tag))
      ? String(body.device_tag)
      : null;
  const allowDownload = body.allow_download ? 1 : 0;
  const isFeatured = body.is_featured ? 1 : 0;
  const isActive = body.is_active === false ? 0 : 1;
  const isDemo = body.is_demo ? 1 : 0;

  await c.env.DB.prepare(
    `UPDATE products SET
      slug = ?, name = ?, zone = ?, category_id = ?, price = ?, images_json = ?,
      description = ?, options_json = ?, stock = ?, preorder_close_at = ?,
      estimated_ship_at = ?, download_file_key = ?, download_filename = ?,
      device_tag = ?, allow_download = ?, is_featured = ?, is_active = ?, is_demo = ?,
      updated_at = datetime('now')
     WHERE id = ?`
  )
    .bind(
      slug,
      name,
      zone,
      categoryId,
      price,
      JSON.stringify(images),
      description,
      JSON.stringify(options),
      stock,
      preorderCloseAt,
      estimatedShipAt,
      downloadFileKey,
      downloadFilename,
      deviceTag,
      allowDownload,
      isFeatured,
      isActive,
      isDemo,
      id
    )
    .run();

  return c.json({ ok: true });
});

adminRoutes.patch('/api/admin/products/:id/download-permission', async (c) => {
  const auth = await requireAdmin(c, true);
  if ('response' in auth) return auth.response;

  await ensureProductDownloadColumn(c.env.DB);
  const id = parsePositiveIntId(c.req.param('id'));
  if (!id) return c.json({ error: 'รหัสสินค้าไม่ถูกต้อง' }, 400);

  const body = await c.req
    .json<{ allow_download?: boolean }>()
    .catch(() => ({}) as { allow_download?: boolean });
  const nextVal = body.allow_download ? 1 : 0;

  await c.env.DB.prepare(
    "UPDATE products SET allow_download = ?, updated_at = datetime('now') WHERE id = ?"
  )
    .bind(nextVal, id)
    .run();

  return c.json({ ok: true, allow_download: Boolean(nextVal) });
});

adminRoutes.delete('/api/admin/products/:id', async (c) => {
  const auth = await requireAdmin(c, true);
  if ('response' in auth) return auth.response;

  const id = parsePositiveIntId(c.req.param('id'));
  if (!id) return c.json({ error: 'รหัสสินค้าไม่ถูกต้อง' }, 400);
  await c.env.DB.prepare('DELETE FROM products WHERE id = ?').bind(id).run();
  return c.json({ ok: true });
});

// ======================== FILE UPLOADS (PUBLIC MEDIA) ========================

adminRoutes.post('/api/admin/upload/image', async (c) => {
  const auth = await requireAdmin(c, true);
  if ('response' in auth) return auth.response;

  const formData = await c.req.formData().catch(() => null);
  const file = formData?.get('file');
  if (!(file instanceof File)) {
    return c.json({ error: 'กรุณาเลือกไฟล์รูปภาพ' }, 400);
  }

  const validated = await validateImageFile(file);
  if (!validated.ok) {
    return c.json({ error: validated.error }, 400);
  }

  const key = `images/${Date.now()}-${generateRandomHex(8)}.${validated.data.extension}`;
  await c.env.MEDIA_BUCKET.put(key, validated.data.bytes, {
    httpMetadata: { contentType: validated.data.mimeType },
  });

  return c.json({ url: `/media/${key}`, key }, 201);
});

// อัปโหลดไฟล์สื่อขนาดใหญ่ (สูงสุด 300 MB) แบบแบ่งชิ้นผ่าน R2 Multipart Upload
adminRoutes.post('/api/admin/upload/multipart/init', async (c) => {
  const auth = await requireAdmin(c, true);
  if ('response' in auth) return auth.response;

  const body = await c.req
    .json<{ filename?: string; contentType?: string; size?: number; headerHex?: string }>()
    .catch(() => ({} as Record<string, unknown>));

  const filename = String(body.filename || '').slice(0, 200);
  const contentType = String(body.contentType || '').slice(0, 100);
  const size = Number(body.size) || 0;
  const headerHex = String(body.headerHex || '').replace(/[^0-9a-fA-F]/g, '');

  if (size <= 0) {
    return c.json({ error: 'ไฟล์ว่างเปล่า กรุณาเลือกไฟล์ใหม่' }, 400);
  }
  if (size > MAX_MULTIPART_MEDIA_BYTES) {
    return c.json({ error: 'ขนาดไฟล์เกิน 300 MB กรุณาลดขนาดไฟล์ก่อนอัปโหลด' }, 400);
  }
  if (headerHex.length < 8 || headerHex.length > 64 || headerHex.length % 2 !== 0) {
    return c.json({ error: 'ไม่สามารถตรวจสอบหัวไฟล์ได้ กรุณาลองใหม่อีกครั้ง' }, 400);
  }

  const headerBytes = new Uint8Array(headerHex.length / 2);
  for (let i = 0; i < headerBytes.length; i++) {
    headerBytes[i] = parseInt(headerHex.slice(i * 2, i * 2 + 2), 16);
  }

  const checked = validateMediaHeader(headerBytes, filename, contentType);
  if (!checked.ok) {
    return c.json({ error: checked.error }, 400);
  }

  const key = `images/${Date.now()}-${generateRandomHex(8)}.${checked.extension}`;
  const multipart = await c.env.MEDIA_BUCKET.createMultipartUpload(key, {
    httpMetadata: { contentType: checked.mimeType },
  });

  return c.json({
    uploadId: multipart.uploadId,
    key,
    url: `/media/${key}`,
  });
});

adminRoutes.put('/api/admin/upload/multipart/part', async (c) => {
  const auth = await requireAdmin(c, true);
  if ('response' in auth) return auth.response;

  const uploadId = (c.req.query('uploadId') || '').trim();
  const key = (c.req.query('key') || '').trim();
  const partNumber = parsePositiveIntId(c.req.query('partNumber'));

  if (!uploadId || !key || !partNumber || partNumber > 10000) {
    return c.json({ error: 'พารามิเตอร์ชิ้นส่วนไฟล์ไม่ถูกต้อง' }, 400);
  }
  if (key.includes('..') || !/^images\/[a-zA-Z0-9._-]+$/.test(key)) {
    return c.json({ error: 'เส้นทางไฟล์ไม่ถูกต้อง' }, 400);
  }

  const chunk = await c.req.arrayBuffer();
  if (chunk.byteLength === 0 || chunk.byteLength > 20 * 1024 * 1024) {
    return c.json({ error: 'ขนาดชิ้นส่วนไฟล์ไม่ถูกต้อง' }, 400);
  }

  const multipart = c.env.MEDIA_BUCKET.resumeMultipartUpload(key, uploadId);
  const uploadedPart = await multipart.uploadPart(partNumber, chunk);

  return c.json({
    partNumber: uploadedPart.partNumber,
    etag: uploadedPart.etag,
  });
});

adminRoutes.post('/api/admin/upload/multipart/complete', async (c) => {
  const auth = await requireAdmin(c, true);
  if ('response' in auth) return auth.response;

  const body = await c.req
    .json<{ uploadId?: string; key?: string; parts?: Array<{ partNumber: number; etag: string }> }>()
    .catch(() => ({} as { uploadId?: string; key?: string; parts?: Array<{ partNumber: number; etag: string }> }));

  const uploadId = String(body.uploadId || '').trim();
  const key = String(body.key || '').trim();
  const parts = Array.isArray(body.parts) ? body.parts : [];

  if (!uploadId || !key || parts.length === 0) {
    return c.json({ error: 'ข้อมูลการรวมไฟล์ไม่ครบถ้วน' }, 400);
  }
  if (key.includes('..') || !/^images\/[a-zA-Z0-9._-]+$/.test(key)) {
    return c.json({ error: 'เส้นทางไฟล์ไม่ถูกต้อง' }, 400);
  }

  const multipart = c.env.MEDIA_BUCKET.resumeMultipartUpload(key, uploadId);
  await multipart.complete(
    parts.map((p) => ({ partNumber: Number(p.partNumber), etag: String(p.etag) }))
  );

  return c.json({ ok: true, key, url: `/media/${key}` }, 201);
});

adminRoutes.post('/api/admin/upload/multipart/abort', async (c) => {
  const auth = await requireAdmin(c, true);
  if ('response' in auth) return auth.response;

  const body = await c.req
    .json<{ uploadId?: string; key?: string }>()
    .catch(() => ({} as { uploadId?: string; key?: string }));
  const uploadId = String(body.uploadId || '').trim();
  const key = String(body.key || '').trim();

  if (uploadId && key && !key.includes('..') && /^images\/[a-zA-Z0-9._-]+$/.test(key)) {
    await c.env.MEDIA_BUCKET.resumeMultipartUpload(key, uploadId)
      .abort()
      .catch(() => {});
  }
  return c.json({ ok: true });
});

adminRoutes.post('/api/admin/upload/wallpaper', async (c) => {
  const auth = await requireAdmin(c, true);
  if ('response' in auth) return auth.response;

  const formData = await c.req.formData().catch(() => null);
  const file = formData?.get('file');
  if (!(file instanceof File)) {
    return c.json({ error: 'กรุณาเลือกไฟล์ Wallpaper' }, 400);
  }

  const validated = await validateWallpaperFile(file);
  if (!validated.ok) {
    return c.json({ error: validated.error }, 400);
  }

  const key = `wallpapers/${Date.now()}-${generateRandomHex(8)}.${validated.extension}`;
  await c.env.MEDIA_BUCKET.put(key, validated.bytes, {
    httpMetadata: { contentType: validated.mimeType },
  });

  return c.json({ fileKey: key, filename: file.name }, 201);
});

// ======================== CATEGORIES ========================

adminRoutes.get('/api/admin/categories', async (c) => {
  const auth = await requireAdmin(c);
  if ('response' in auth) return auth.response;

  const res = await c.env.DB.prepare(
    'SELECT id, name, slug, sort_order FROM categories ORDER BY sort_order ASC, id ASC'
  ).all();
  return c.json({ categories: res.results || [] });
});

adminRoutes.post('/api/admin/categories', async (c) => {
  const auth = await requireAdmin(c, true);
  if ('response' in auth) return auth.response;

  const body = await c.req.json<{ name?: string }>().catch(() => ({} as { name?: string }));
  const name = (body.name || '').trim();
  if (!name) return c.json({ error: 'กรุณากรอกชื่อประเภทสินค้า' }, 400);

  const slug = slugify(name);
  try {
    const res = await c.env.DB.prepare(
      'INSERT INTO categories (name, slug, sort_order) VALUES (?, ?, 99)'
    )
      .bind(name, slug)
      .run();
    return c.json({ id: Number(res.meta.last_row_id), name, slug }, 201);
  } catch {
    return c.json({ error: 'ชื่อประเภทสินค้านี้มีอยู่แล้ว' }, 409);
  }
});

adminRoutes.delete('/api/admin/categories/:id', async (c) => {
  const auth = await requireAdmin(c, true);
  if ('response' in auth) return auth.response;

  const id = parsePositiveIntId(c.req.param('id'));
  if (!id) return c.json({ error: 'รหัสประเภทสินค้าไม่ถูกต้อง' }, 400);
  await c.env.DB.prepare('DELETE FROM categories WHERE id = ?').bind(id).run();
  return c.json({ ok: true });
});

// ======================== CREDITS ========================

adminRoutes.get('/api/admin/credits', async (c) => {
  const auth = await requireAdmin(c);
  if ('response' in auth) return auth.response;

  const res = await c.env.DB.prepare(
    'SELECT id, role, artist_name, profile_url, image_url, sort_order FROM credits ORDER BY sort_order ASC, id ASC'
  ).all();
  return c.json({ credits: res.results || [] });
});

adminRoutes.post('/api/admin/credits', async (c) => {
  const auth = await requireAdmin(c, true);
  if ('response' in auth) return auth.response;

  const body = await c.req
    .json<{
      role?: string;
      artist_name?: string | null;
      profile_url?: string | null;
      image_url?: string | null;
      sort_order?: number;
    }>()
    .catch(() => ({} as Record<string, unknown>));

  const role = String(body.role || '').trim().slice(0, 120);
  if (!role) return c.json({ error: 'กรุณาระบุบทบาทเครดิต' }, 400);

  const artistName = String(body.artist_name || '').trim().slice(0, 120) || null;
  const rawProfileUrl = String(body.profile_url || '').trim();
  const profileUrl = rawProfileUrl ? sanitizeExternalUrl(rawProfileUrl) : null;
  if (rawProfileUrl && !profileUrl) {
    return c.json({ error: 'ลิงก์โปรไฟล์ต้องขึ้นต้นด้วย https:// หรือ http://' }, 400);
  }
  const rawImageUrl = body.image_url ? String(body.image_url).trim() : '';
  const imageUrl = rawImageUrl ? sanitizeMediaUrl(rawImageUrl) : null;
  if (rawImageUrl && !imageUrl) {
    return c.json({ error: 'ลิงก์รูปภาพไม่ถูกต้อง (ต้องเป็นพาธสื่อของร้านหรือ https://)' }, 400);
  }
  const sortOrder = Number(body.sort_order) || 0;

  const res = await c.env.DB.prepare(
    'INSERT INTO credits (role, artist_name, profile_url, image_url, sort_order) VALUES (?, ?, ?, ?, ?)'
  )
    .bind(role, artistName, profileUrl, imageUrl, sortOrder)
    .run();

  return c.json({ id: Number(res.meta.last_row_id) }, 201);
});

adminRoutes.put('/api/admin/credits/:id', async (c) => {
  const auth = await requireAdmin(c, true);
  if ('response' in auth) return auth.response;

  const id = parsePositiveIntId(c.req.param('id'));
  if (!id) return c.json({ error: 'รหัสเครดิตไม่ถูกต้อง' }, 400);
  const body = await c.req
    .json<{
      role?: string;
      artist_name?: string | null;
      profile_url?: string | null;
      image_url?: string | null;
      sort_order?: number;
    }>()
    .catch(() => ({} as Record<string, unknown>));

  const role = String(body.role || '').trim().slice(0, 120);
  if (!role) return c.json({ error: 'กรุณาระบุบทบาทเครดิต' }, 400);

  const artistName = String(body.artist_name || '').trim().slice(0, 120) || null;
  const rawProfileUrl = String(body.profile_url || '').trim();
  const profileUrl = rawProfileUrl ? sanitizeExternalUrl(rawProfileUrl) : null;
  if (rawProfileUrl && !profileUrl) {
    return c.json({ error: 'ลิงก์โปรไฟล์ต้องขึ้นต้นด้วย https:// หรือ http://' }, 400);
  }
  const rawImageUrl =
    body.image_url !== undefined && body.image_url !== null ? String(body.image_url).trim() : '';
  const imageUrl = rawImageUrl ? sanitizeMediaUrl(rawImageUrl) : null;
  if (rawImageUrl && !imageUrl) {
    return c.json({ error: 'ลิงก์รูปภาพไม่ถูกต้อง (ต้องเป็นพาธสื่อของร้านหรือ https://)' }, 400);
  }
  const sortOrder = Number(body.sort_order) || 0;

  await c.env.DB.prepare(
    'UPDATE credits SET role = ?, artist_name = ?, profile_url = ?, image_url = ?, sort_order = ? WHERE id = ?'
  )
    .bind(role, artistName, profileUrl, imageUrl, sortOrder, id)
    .run();

  return c.json({ ok: true });
});

adminRoutes.delete('/api/admin/credits/:id', async (c) => {
  const auth = await requireAdmin(c, true);
  if ('response' in auth) return auth.response;

  const id = parsePositiveIntId(c.req.param('id'));
  if (!id) return c.json({ error: 'รหัสเครดิตไม่ถูกต้อง' }, 400);
  await c.env.DB.prepare('DELETE FROM credits WHERE id = ?').bind(id).run();
  return c.json({ ok: true });
});

// ======================== OFFICIAL ART GALLERY ========================

const ALLOWED_ART_CATEGORIES = new Set(['promo', 'character', 'chibi', 'community']);

adminRoutes.get('/api/admin/art-gallery', async (c) => {
  const auth = await requireAdmin(c);
  if ('response' in auth) return auth.response;

  await ensureArtGalleryInitialized(c.env.DB);
  const res = await c.env.DB.prepare(
    `SELECT id, slug, title, category, image_url, fit, download_url, allow_download, sort_order, is_active
     FROM art_gallery_items
     ORDER BY sort_order ASC, id ASC`
  ).all<ArtGalleryDbRow>();
  return c.json({ items: (res.results || []).map(mapArtGalleryRow) });
});

adminRoutes.post('/api/admin/art-gallery', async (c) => {
  const auth = await requireAdmin(c, true);
  if ('response' in auth) return auth.response;

  await ensureArtGalleryInitialized(c.env.DB);
  const body = await c.req
    .json<{
      title?: string;
      category?: string;
      image_url?: string;
      fit?: string;
      download_url?: string | null;
      allow_download?: boolean;
      sort_order?: number;
      is_active?: boolean;
      prepend?: boolean;
    }>()
    .catch(() => ({}) as Record<string, unknown>);

  const title = String(body.title || '').trim().slice(0, 160);
  if (!title) return c.json({ error: 'กรุณากรอกชื่อผลงานอาร์ต' }, 400);

  const rawCategory = String(body.category || 'promo');
  const category = ALLOWED_ART_CATEGORIES.has(rawCategory) ? rawCategory : 'promo';
  const fit = body.fit === 'contain' ? 'contain' : 'cover';

  const rawImageUrl = String(body.image_url || '').trim();
  const imageUrl = sanitizeMediaUrl(rawImageUrl);
  if (!imageUrl) {
    return c.json({ error: 'กรุณาอัปโหลดรูปภาพหรือระบุลิงก์รูปภาพที่ถูกต้อง' }, 400);
  }

  const rawDownloadUrl = body.download_url ? String(body.download_url).trim() : '';
  const downloadUrl = rawDownloadUrl ? sanitizeMediaUrl(rawDownloadUrl) : null;
  if (rawDownloadUrl && !downloadUrl) {
    return c.json({ error: 'ลิงก์ไฟล์ดาวน์โหลดไม่ถูกต้อง' }, 400);
  }

  let sortOrder = Number(body.sort_order);
  if (!Number.isFinite(sortOrder)) {
    if (body.prepend) {
      await c.env.DB.prepare('UPDATE art_gallery_items SET sort_order = sort_order + 1').run();
      sortOrder = 1;
    } else {
      const maxRow = await c.env.DB.prepare(
        'SELECT COALESCE(MAX(sort_order), 0) as max_sort FROM art_gallery_items'
      ).first<{ max_sort: number }>();
      sortOrder = (Number(maxRow?.max_sort) || 0) + 1;
    }
  }

  const allowDownload = body.allow_download ? 1 : 0;
  const isActive = body.is_active === false ? 0 : 1;
  const slug = `${slugify(title)}-${Date.now().toString(36)}`;

  const res = await c.env.DB.prepare(
    `INSERT INTO art_gallery_items (
      slug, title, category, image_url, fit, download_url, allow_download, sort_order, is_active
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(slug, title, category, imageUrl, fit, downloadUrl, allowDownload, sortOrder, isActive)
    .run();

  return c.json({ id: Number(res.meta.last_row_id) }, 201);
});

adminRoutes.put('/api/admin/art-gallery/:id', async (c) => {
  const auth = await requireAdmin(c, true);
  if ('response' in auth) return auth.response;

  await ensureArtGalleryInitialized(c.env.DB);
  const id = parsePositiveIntId(c.req.param('id'));
  if (!id) return c.json({ error: 'รหัสผลงานไม่ถูกต้อง' }, 400);

  const existing = await c.env.DB.prepare('SELECT id FROM art_gallery_items WHERE id = ?')
    .bind(id)
    .first();
  if (!existing) return c.json({ error: 'ไม่พบรายการผลงานอาร์ต' }, 404);

  const body = await c.req
    .json<{
      title?: string;
      category?: string;
      image_url?: string;
      fit?: string;
      download_url?: string | null;
      allow_download?: boolean;
      sort_order?: number;
      is_active?: boolean;
    }>()
    .catch(() => ({}) as Record<string, unknown>);

  const title = String(body.title || '').trim().slice(0, 160);
  if (!title) return c.json({ error: 'กรุณากรอกชื่อผลงานอาร์ต' }, 400);

  const rawCategory = String(body.category || 'promo');
  const category = ALLOWED_ART_CATEGORIES.has(rawCategory) ? rawCategory : 'promo';
  const fit = body.fit === 'contain' ? 'contain' : 'cover';

  const rawImageUrl = String(body.image_url || '').trim();
  const imageUrl = sanitizeMediaUrl(rawImageUrl);
  if (!imageUrl) {
    return c.json({ error: 'ลิงก์รูปภาพไม่ถูกต้อง (ต้องเป็นพาธสื่อของร้านหรือ https://)' }, 400);
  }

  const rawDownloadUrl =
    body.download_url !== undefined && body.download_url !== null
      ? String(body.download_url).trim()
      : '';
  const downloadUrl = rawDownloadUrl ? sanitizeMediaUrl(rawDownloadUrl) : null;
  if (rawDownloadUrl && !downloadUrl) {
    return c.json({ error: 'ลิงก์ไฟล์ดาวน์โหลดไม่ถูกต้อง' }, 400);
  }

  const allowDownload = body.allow_download ? 1 : 0;
  const sortOrder = Math.floor(Number(body.sort_order) || 0);
  const isActive = body.is_active === false ? 0 : 1;

  await c.env.DB.prepare(
    `UPDATE art_gallery_items SET
      title = ?,
      category = ?,
      image_url = ?,
      fit = ?,
      download_url = ?,
      allow_download = ?,
      sort_order = ?,
      is_active = ?,
      updated_at = datetime('now')
     WHERE id = ?`
  )
    .bind(title, category, imageUrl, fit, downloadUrl, allowDownload, sortOrder, isActive, id)
    .run();

  return c.json({ ok: true });
});

adminRoutes.delete('/api/admin/art-gallery/:id', async (c) => {
  const auth = await requireAdmin(c, true);
  if ('response' in auth) return auth.response;

  await ensureArtGalleryInitialized(c.env.DB);
  const id = parsePositiveIntId(c.req.param('id'));
  if (!id) return c.json({ error: 'รหัสผลงานไม่ถูกต้อง' }, 400);
  await c.env.DB.prepare('DELETE FROM art_gallery_items WHERE id = ?').bind(id).run();
  return c.json({ ok: true });
});

adminRoutes.post('/api/admin/art-gallery/reorder', async (c) => {
  const auth = await requireAdmin(c, true);
  if ('response' in auth) return auth.response;

  await ensureArtGalleryInitialized(c.env.DB);
  const body = await c.req
    .json<{ ids?: number[] }>()
    .catch(() => ({ ids: [] as number[] }));

  const ids = Array.isArray(body.ids)
    ? body.ids.map((n) => Number(n)).filter((n) => Number.isInteger(n) && n > 0).slice(0, 500)
    : [];
  if (ids.length === 0) return c.json({ error: 'ไม่พบลำดับรายการที่ต้องการบันทึก' }, 400);

  const stmts = ids.map((id, idx) =>
    c.env.DB.prepare(
      "UPDATE art_gallery_items SET sort_order = ?, updated_at = datetime('now') WHERE id = ?"
    ).bind(idx + 1, id)
  );
  await c.env.DB.batch(stmts);
  return c.json({ ok: true });
});

adminRoutes.post('/api/admin/art-gallery/restore-defaults', async (c) => {
  const auth = await requireAdmin(c, true);
  if ('response' in auth) return auth.response;

  const added = await seedMissingDefaultArtGallery(c.env.DB);
  return c.json({ ok: true, added });
});

// ======================== FAN NOTES (บอร์ดโน้ตแฟนคลับ) ========================

adminRoutes.get('/api/admin/fan-notes', async (c) => {
  const auth = await requireAdmin(c);
  if ('response' in auth) return auth.response;

  await ensureFanNotesInitialized(c.env.DB);
  const res = await c.env.DB.prepare(
    `SELECT id, author_name, message, color, sticker, rotation, likes_count, is_pinned, is_hidden, xevie_reply, created_at
     FROM fan_notes
     ORDER BY is_pinned DESC, id DESC
     LIMIT 500`
  ).all<FanNoteDbRow>();

  return c.json({
    notes: (res.results || []).map((r) => mapFanNoteRow(r, true)),
  });
});

adminRoutes.patch('/api/admin/fan-notes/:id', async (c) => {
  const auth = await requireAdmin(c, true);
  if ('response' in auth) return auth.response;

  await ensureFanNotesInitialized(c.env.DB);
  const id = parsePositiveIntId(c.req.param('id'));
  if (!id) return c.json({ error: 'รหัสโน้ตไม่ถูกต้อง' }, 400);

  const existing = await c.env.DB.prepare(
    'SELECT id, is_pinned, is_hidden, xevie_reply FROM fan_notes WHERE id = ?'
  )
    .bind(id)
    .first<{
      id: number;
      is_pinned: number;
      is_hidden: number;
      xevie_reply: string | null;
    }>();

  if (!existing) return c.json({ error: 'ไม่พบโน้ตที่ต้องการแก้ไข' }, 404);

  const body = await c.req
    .json<{
      is_pinned?: boolean;
      is_hidden?: boolean;
      xevie_reply?: string | null;
    }>()
    .catch(() => ({} as { is_pinned?: boolean; is_hidden?: boolean; xevie_reply?: string | null }));

  const nextPinned =
    body.is_pinned !== undefined ? (body.is_pinned ? 1 : 0) : existing.is_pinned;
  const nextHidden =
    body.is_hidden !== undefined ? (body.is_hidden ? 1 : 0) : existing.is_hidden;
  const nextReply =
    body.xevie_reply !== undefined
      ? String(body.xevie_reply || '').trim().slice(0, 240) || null
      : existing.xevie_reply;

  const updated = await c.env.DB.prepare(
    `UPDATE fan_notes
     SET is_pinned = ?, is_hidden = ?, xevie_reply = ?
     WHERE id = ?
     RETURNING id, author_name, message, color, sticker, rotation, likes_count, is_pinned, is_hidden, xevie_reply, created_at`
  )
    .bind(nextPinned, nextHidden, nextReply, id)
    .first<FanNoteDbRow>();

  return c.json({
    ok: true,
    note: updated ? mapFanNoteRow(updated, true) : null,
  });
});

adminRoutes.delete('/api/admin/fan-notes/:id', async (c) => {
  const auth = await requireAdmin(c, true);
  if ('response' in auth) return auth.response;

  await ensureFanNotesInitialized(c.env.DB);
  const id = parsePositiveIntId(c.req.param('id'));
  if (!id) return c.json({ error: 'รหัสโน้ตไม่ถูกต้อง' }, 400);

  await c.env.DB.prepare('DELETE FROM fan_notes WHERE id = ?').bind(id).run();
  return c.json({ ok: true });
});

// ======================== EVENTS (โซนอีเว้นท์ คลิป & แจกของ) ========================

adminRoutes.get('/api/admin/events', async (c) => {
  const auth = await requireAdmin(c);
  if ('response' in auth) return auth.response;

  await ensureEventsInitialized(c.env.DB);
  const res = await c.env.DB.prepare(
    `SELECT id, title, category, status, description, media_url, video_embed_url,
            external_url, external_label, event_date_label, is_pinned, is_active,
            sort_order, created_at, updated_at
     FROM events
     ORDER BY is_pinned DESC, sort_order ASC, id DESC`
  ).all<EventDbRow>();

  return c.json({ events: (res.results || []).map(mapEventRow) });
});

adminRoutes.post('/api/admin/events', async (c) => {
  const auth = await requireAdmin(c, true);
  if ('response' in auth) return auth.response;

  await ensureEventsInitialized(c.env.DB);
  const body = await c.req
    .json<Record<string, unknown>>()
    .catch(() => ({} as Record<string, unknown>));

  const title = String(body.title || '').trim().slice(0, 160);
  if (!title) return c.json({ error: 'กรุณาระบุชื่ออีเว้นท์หรือกิจกรรม' }, 400);

  const category = VALID_EVENT_CATEGORIES.has(body.category as never)
    ? String(body.category)
    : 'giveaway';
  const status = VALID_EVENT_STATUSES.has(body.status as never) ? String(body.status) : 'active';
  const description = String(body.description || '').trim().slice(0, 2000);
  const mediaUrl = body.media_url ? sanitizeMediaUrl(body.media_url) : null;
  const videoEmbedUrl = body.video_embed_url
    ? sanitizeMediaUrl(body.video_embed_url) || sanitizeExternalUrl(body.video_embed_url) || null
    : null;
  const externalUrl = body.external_url ? sanitizeExternalUrl(body.external_url) || null : null;
  const externalLabel = String(body.external_label || '').trim().slice(0, 60) || null;
  const eventDateLabel = String(body.event_date_label || '').trim().slice(0, 80) || null;
  const isPinned = body.is_pinned ? 1 : 0;
  const isActive = body.is_active === false ? 0 : 1;
  const sortOrder = Math.max(0, Math.min(9999, Math.floor(Number(body.sort_order) || 0)));

  const inserted = await c.env.DB.prepare(
    `INSERT INTO events (
      title, category, status, description, media_url, video_embed_url,
      external_url, external_label, event_date_label, is_pinned, is_active, sort_order
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    RETURNING *`
  )
    .bind(
      title,
      category,
      status,
      description,
      mediaUrl,
      videoEmbedUrl,
      externalUrl,
      externalLabel,
      eventDateLabel,
      isPinned,
      isActive,
      sortOrder
    )
    .first<EventDbRow>();

  return c.json({ ok: true, event: inserted ? mapEventRow(inserted) : null }, 201);
});

adminRoutes.put('/api/admin/events/:id', async (c) => {
  const auth = await requireAdmin(c, true);
  if ('response' in auth) return auth.response;

  await ensureEventsInitialized(c.env.DB);
  const id = parsePositiveIntId(c.req.param('id'));
  if (!id) return c.json({ error: 'รหัสอีเว้นท์ไม่ถูกต้อง' }, 400);

  const body = await c.req
    .json<Record<string, unknown>>()
    .catch(() => ({} as Record<string, unknown>));

  const title = String(body.title || '').trim().slice(0, 160);
  if (!title) return c.json({ error: 'กรุณาระบุชื่ออีเว้นท์หรือกิจกรรม' }, 400);

  const category = VALID_EVENT_CATEGORIES.has(body.category as never)
    ? String(body.category)
    : 'giveaway';
  const status = VALID_EVENT_STATUSES.has(body.status as never) ? String(body.status) : 'active';
  const description = String(body.description || '').trim().slice(0, 2000);
  const mediaUrl = body.media_url ? sanitizeMediaUrl(body.media_url) : null;
  const videoEmbedUrl = body.video_embed_url
    ? sanitizeMediaUrl(body.video_embed_url) || sanitizeExternalUrl(body.video_embed_url) || null
    : null;
  const externalUrl = body.external_url ? sanitizeExternalUrl(body.external_url) || null : null;
  const externalLabel = String(body.external_label || '').trim().slice(0, 60) || null;
  const eventDateLabel = String(body.event_date_label || '').trim().slice(0, 80) || null;
  const isPinned = body.is_pinned ? 1 : 0;
  const isActive = body.is_active === false ? 0 : 1;
  const sortOrder = Math.max(0, Math.min(9999, Math.floor(Number(body.sort_order) || 0)));

  const updated = await c.env.DB.prepare(
    `UPDATE events
     SET title = ?, category = ?, status = ?, description = ?, media_url = ?, video_embed_url = ?,
         external_url = ?, external_label = ?, event_date_label = ?, is_pinned = ?, is_active = ?,
         sort_order = ?, updated_at = datetime('now')
     WHERE id = ?
     RETURNING *`
  )
    .bind(
      title,
      category,
      status,
      description,
      mediaUrl,
      videoEmbedUrl,
      externalUrl,
      externalLabel,
      eventDateLabel,
      isPinned,
      isActive,
      sortOrder,
      id
    )
    .first<EventDbRow>();

  if (!updated) return c.json({ error: 'ไม่พบอีเว้นท์ที่ต้องการแก้ไข' }, 404);
  return c.json({ ok: true, event: mapEventRow(updated) });
});

adminRoutes.delete('/api/admin/events/:id', async (c) => {
  const auth = await requireAdmin(c, true);
  if ('response' in auth) return auth.response;

  await ensureEventsInitialized(c.env.DB);
  const id = parsePositiveIntId(c.req.param('id'));
  if (!id) return c.json({ error: 'รหัสอีเว้นท์ไม่ถูกต้อง' }, 400);

  await c.env.DB.prepare('DELETE FROM events WHERE id = ?').bind(id).run();
  return c.json({ ok: true });
});

// ======================== SETTINGS ========================

adminRoutes.get('/api/admin/settings', async (c) => {
  const auth = await requireAdmin(c);
  if ('response' in auth) return auth.response;

  const config = await getMergedSiteConfig(c.env.DB, c.env.SITE_URL);
  return c.json({ config });
});

adminRoutes.put('/api/admin/settings', async (c) => {
  const auth = await requireAdmin(c, true);
  if ('response' in auth) return auth.response;

  const body = await c.req.json<{ config?: SiteConfig }>().catch(() => ({} as { config?: SiteConfig }));
  if (!body.config) {
    return c.json({ error: 'ไม่พบข้อมูลตั้งค่า' }, 400);
  }

  await saveSiteConfigOverrides(c.env.DB, body.config);
  const saved = await getMergedSiteConfig(c.env.DB, c.env.SITE_URL);
  return c.json({ config: saved });
});
