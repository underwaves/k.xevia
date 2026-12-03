import { Hono } from 'hono';
import type { Env } from '../types';
import { getMergedSiteConfig } from '../db';
import {
  buildClearCookie,
  buildSessionCookie,
  checkRateLimit,
  createSession,
  CUSTOMER_COOKIE,
  getClientIp,
  getSession,
  hashPassword,
  MAX_PASSWORD_LENGTH,
  parsePositiveIntId,
  verifyOriginAndCsrf,
  verifyPasswordConstantTime,
} from '../security';

export const customerRoutes = new Hono<{ Bindings: Env }>();

function isHttpsRequest(url: string): boolean {
  return url.startsWith('https://');
}

customerRoutes.get('/api/auth/me', async (c) => {
  const session = await getSession(c, 'customer');
  if (!session) {
    return c.json({ authenticated: false, customer: null, csrfToken: null });
  }

  const customer = await c.env.DB.prepare(
    'SELECT id, email, display_name FROM customers WHERE id = ?'
  )
    .bind(session.userId)
    .first<{ id: number; email: string; display_name: string }>();

  if (!customer) {
    return c.json({ authenticated: false, customer: null, csrfToken: null });
  }

  return c.json({
    authenticated: true,
    customer,
    csrfToken: session.csrfToken,
  });
});

customerRoutes.post('/api/auth/register', async (c) => {
  const config = await getMergedSiteConfig(c.env.DB, c.env.SITE_URL);
  if (!config.features.enableCustomerAccounts) {
    return c.json({ error: 'ระบบบัญชีลูกค้าถูกปิดใช้งานอยู่' }, 403);
  }
  if (!verifyOriginAndCsrf(c)) {
    return c.json({ error: 'คำขอไม่ผ่านการตรวจสอบแหล่งที่มา' }, 403);
  }

  const ip = getClientIp(c);
  const rl = await checkRateLimit(c.env.DB, `cust_reg:${ip}`, 10, 600);
  if (!rl.allowed) {
    return c.json({ error: 'สมัครสมาชิกถี่เกินไป กรุณารอสักครู่' }, 429);
  }

  const body = await c.req
    .json<{ email?: string; display_name?: string; password?: string }>()
    .catch(() => ({} as { email?: string; display_name?: string; password?: string }));

  const email = (body.email || '').trim().toLowerCase();
  const displayName = (body.display_name || '').trim();
  const password = body.password || '';

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    return c.json({ error: 'กรุณากรอกอีเมลให้ถูกต้อง' }, 400);
  }
  if (displayName.length < 2 || displayName.length > 60) {
    return c.json({ error: 'กรุณากรอกชื่อที่แสดง (2–60 ตัวอักษร)' }, 400);
  }
  if (password.length < 8 || password.length > MAX_PASSWORD_LENGTH) {
    return c.json({ error: `รหัสผ่านต้องมี 8–${MAX_PASSWORD_LENGTH} ตัวอักษร` }, 400);
  }

  const existing = await c.env.DB.prepare('SELECT id FROM customers WHERE email = ?')
    .bind(email)
    .first();
  if (existing) {
    return c.json({ error: 'อีเมลนี้ถูกใช้งานแล้ว กรุณาเข้าสู่ระบบ' }, 409);
  }

  const passwordHash = await hashPassword(password);
  const res = await c.env.DB.prepare(
    'INSERT INTO customers (email, display_name, password_hash) VALUES (?, ?, ?)'
  )
    .bind(email, displayName, passwordHash)
    .run();

  const userId = Number(res.meta.last_row_id);
  const { sessionId, csrfToken, maxAgeSeconds } = await createSession(
    c.env.DB,
    'customer',
    userId
  );

  c.header(
    'Set-Cookie',
    buildSessionCookie(CUSTOMER_COOKIE, sessionId, maxAgeSeconds, isHttpsRequest(c.req.url))
  );

  return c.json(
    {
      authenticated: true,
      customer: { id: userId, email, display_name: displayName },
      csrfToken,
    },
    201
  );
});

customerRoutes.post('/api/auth/login', async (c) => {
  const config = await getMergedSiteConfig(c.env.DB, c.env.SITE_URL);
  if (!config.features.enableCustomerAccounts) {
    return c.json({ error: 'ระบบบัญชีลูกค้าถูกปิดใช้งานอยู่' }, 403);
  }
  if (!verifyOriginAndCsrf(c)) {
    return c.json({ error: 'คำขอไม่ผ่านการตรวจสอบแหล่งที่มา' }, 403);
  }

  const ip = getClientIp(c);
  const rl = await checkRateLimit(c.env.DB, `cust_login:${ip}`, 10, 600);
  if (!rl.allowed) {
    return c.json({ error: 'พยายามเข้าสู่ระบบหลายครั้งเกินไป กรุณารอสักครู่' }, 429);
  }

  const body = await c.req
    .json<{ email?: string; password?: string }>()
    .catch(() => ({} as { email?: string; password?: string }));
  const email = (body.email || '').trim().toLowerCase().slice(0, 254);
  const password = body.password || '';

  if (email) {
    const acctRl = await checkRateLimit(c.env.DB, `cust_login_email:${email}`, 12, 900);
    if (!acctRl.allowed) {
      return c.json({ error: 'พยายามเข้าสู่ระบบหลายครั้งเกินไป กรุณารอสักครู่' }, 429);
    }
  }

  const user = await c.env.DB.prepare(
    'SELECT id, email, display_name, password_hash FROM customers WHERE email = ?'
  )
    .bind(email)
    .first<{ id: number; email: string; display_name: string; password_hash: string }>();

  const valid = await verifyPasswordConstantTime(password, user?.password_hash);
  if (!user || !valid) {
    return c.json({ error: 'อีเมลหรือรหัสผ่านไม่ถูกต้อง' }, 401);
  }

  const { sessionId, csrfToken, maxAgeSeconds } = await createSession(
    c.env.DB,
    'customer',
    user.id
  );

  c.header(
    'Set-Cookie',
    buildSessionCookie(CUSTOMER_COOKIE, sessionId, maxAgeSeconds, isHttpsRequest(c.req.url))
  );

  return c.json({
    authenticated: true,
    customer: { id: user.id, email: user.email, display_name: user.display_name },
    csrfToken,
  });
});

customerRoutes.post('/api/auth/logout', async (c) => {
  const session = await getSession(c, 'customer');
  if (session) {
    if (!verifyOriginAndCsrf(c, session.csrfToken)) {
      return c.json({ error: 'CSRF token ไม่ถูกต้อง' }, 403);
    }
    await c.env.DB.prepare('DELETE FROM sessions WHERE id = ?').bind(session.sessionId).run();
  }
  c.header('Set-Cookie', buildClearCookie(CUSTOMER_COOKIE, isHttpsRequest(c.req.url)));
  return c.json({ ok: true });
});

customerRoutes.get('/api/account/addresses', async (c) => {
  const session = await getSession(c, 'customer');
  if (!session) return c.json({ error: 'กรุณาเข้าสู่ระบบ' }, 401);

  const res = await c.env.DB.prepare(
    `SELECT id, label, recipient_name, phone, address_line, province, postal_code, is_default
     FROM customer_addresses WHERE customer_id = ? ORDER BY is_default DESC, id DESC`
  )
    .bind(session.userId)
    .all();

  return c.json({
    addresses: (res.results || []).map((row: Record<string, unknown>) => ({
      ...row,
      is_default: Boolean(row.is_default),
    })),
  });
});

customerRoutes.post('/api/account/addresses', async (c) => {
  const session = await getSession(c, 'customer');
  if (!session) return c.json({ error: 'กรุณาเข้าสู่ระบบ' }, 401);
  if (!verifyOriginAndCsrf(c, session.csrfToken)) {
    return c.json({ error: 'CSRF token ไม่ถูกต้อง' }, 403);
  }

  const body = await c.req
    .json<{
      label?: string;
      recipient_name?: string;
      phone?: string;
      address_line?: string;
      province?: string;
      postal_code?: string;
      is_default?: boolean;
    }>()
    .catch(() => ({} as Record<string, unknown>));

  const label = String(body.label || 'ที่อยู่จัดส่ง').trim().slice(0, 40);
  const recipientName = String(body.recipient_name || '').trim();
  const phoneDigits = String(body.phone || '').replace(/[\s-]/g, '');
  const addressLine = String(body.address_line || '').trim();
  const province = String(body.province || '').trim();
  const postalCode = String(body.postal_code || '').trim();
  const isDefault = Boolean(body.is_default);

  if (recipientName.length < 2 || recipientName.length > 120) {
    return c.json({ error: 'กรุณากรอกชื่อผู้รับ (2–120 ตัวอักษร)' }, 400);
  }
  if (!/^\d{9,10}$/.test(phoneDigits)) return c.json({ error: 'เบอร์โทรศัพท์ต้องเป็นตัวเลข 9–10 หลัก' }, 400);
  if (addressLine.length < 5 || addressLine.length > 400) {
    return c.json({ error: 'กรุณากรอกที่อยู่ให้ครบถ้วน (5–400 ตัวอักษร)' }, 400);
  }
  if (province.length < 2 || province.length > 80) {
    return c.json({ error: 'กรุณากรอกจังหวัด' }, 400);
  }
  if (!/^\d{5}$/.test(postalCode)) return c.json({ error: 'รหัสไปรษณีย์ต้องเป็นตัวเลข 5 หลัก' }, 400);

  const countRow = await c.env.DB.prepare(
    'SELECT COUNT(*) as cnt FROM customer_addresses WHERE customer_id = ?'
  )
    .bind(session.userId)
    .first<{ cnt: number }>();
  if ((countRow?.cnt ?? 0) >= 20) {
    return c.json({ error: 'บันทึกที่อยู่ได้สูงสุด 20 รายการต่อบัญชี' }, 400);
  }

  if (isDefault) {
    await c.env.DB.prepare('UPDATE customer_addresses SET is_default = 0 WHERE customer_id = ?')
      .bind(session.userId)
      .run();
  }

  const res = await c.env.DB.prepare(
    `INSERT INTO customer_addresses (
      customer_id, label, recipient_name, phone, address_line, province, postal_code, is_default
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(
      session.userId,
      label,
      recipientName,
      phoneDigits,
      addressLine,
      province,
      postalCode,
      isDefault ? 1 : 0
    )
    .run();

  return c.json({ id: Number(res.meta.last_row_id) }, 201);
});

customerRoutes.delete('/api/account/addresses/:id', async (c) => {
  const session = await getSession(c, 'customer');
  if (!session) return c.json({ error: 'กรุณาเข้าสู่ระบบ' }, 401);
  if (!verifyOriginAndCsrf(c, session.csrfToken)) {
    return c.json({ error: 'CSRF token ไม่ถูกต้อง' }, 403);
  }

  const id = parsePositiveIntId(c.req.param('id'));
  if (!id) return c.json({ error: 'รหัสที่อยู่ไม่ถูกต้อง' }, 400);
  await c.env.DB.prepare('DELETE FROM customer_addresses WHERE id = ? AND customer_id = ?')
    .bind(id, session.userId)
    .run();

  return c.json({ ok: true });
});

customerRoutes.get('/api/account/orders', async (c) => {
  const session = await getSession(c, 'customer');
  if (!session) return c.json({ error: 'กรุณาเข้าสู่ระบบ' }, 401);

  const ordersRes = await c.env.DB.prepare(
    `SELECT id, order_code, status, subtotal, shipping_fee, total, has_preorder,
            carrier_name, tracking_number, admin_note, created_at, updated_at
     FROM orders WHERE customer_id = ? ORDER BY created_at DESC`
  )
    .bind(session.userId)
    .all<{
      id: number;
      order_code: string;
      status: string;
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

  const orders = [];
  for (const row of ordersRes.results || []) {
    const itemsRes = await c.env.DB.prepare(
      'SELECT id, product_id, product_slug, product_name, zone, selected_options_json, unit_price, quantity, image_url FROM order_items WHERE order_id = ?'
    )
      .bind(row.id)
      .all<Record<string, unknown>>();

    orders.push({
      order_code: row.order_code,
      status: row.status,
      subtotal: row.subtotal,
      shipping_fee: row.shipping_fee,
      total: row.total,
      has_preorder: Boolean(row.has_preorder),
      carrier_name: row.carrier_name,
      tracking_number: row.tracking_number,
      admin_note: row.admin_note,
      created_at: row.created_at,
      updated_at: row.updated_at,
      items: (itemsRes.results || []).map((it) => ({
        ...it,
        selected_options: (() => {
          try {
            return JSON.parse(String(it.selected_options_json || '{}'));
          } catch {
            return {};
          }
        })(),
      })),
    });
  }

  return c.json({ orders });
});
