import { Hono } from 'hono';
import type { Env } from './types';
import { publicRoutes } from './routes/public';
import { customerRoutes } from './routes/customer';
import { adminRoutes } from './routes/admin';
import { gachaRoutes } from './routes/gacha';

const app = new Hono<{ Bindings: Env }>();

// Security headers สำหรับทุก response (รวมถึง response ที่สร้างเองและ ASSETS)
app.use('*', async (c, next) => {
  await next();
  const res = c.res;
  const headers = new Headers(res.headers);
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  if (!headers.has('X-Frame-Options')) {
    headers.set('X-Frame-Options', 'SAMEORIGIN');
  }
  headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  headers.set('X-XSS-Protection', '0');

  if (c.req.url.startsWith('https://')) {
    headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }

  const path = c.req.path;
  if (
    path.startsWith('/api/admin/') ||
    path.startsWith('/api/account/') ||
    path.startsWith('/api/auth/') ||
    path.startsWith('/api/orders') ||
    path.startsWith('/api/gacha/') ||
    path.startsWith('/api/fan-notes') ||
    path.startsWith('/api/events')
  ) {
    headers.set('Cache-Control', 'private, no-store, max-age=0');
  }

  c.res = new Response(res.body, {
    status: res.status,
    statusText: res.statusText,
    headers,
  });
});

// จัดการ error ภายในไม่ให้หลุด stack trace หรือข้อความฐานข้อมูลออกไป
app.onError((err, c) => {
  console.error('Unhandled worker error:', err instanceof Error ? err.message : 'unknown');
  if (c.req.path.startsWith('/api/')) {
    return c.json({ error: 'เกิดข้อผิดพลาดภายในระบบ กรุณาลองใหม่อีกครั้ง' }, 500);
  }
  return c.text('Internal Server Error', 500);
});

app.route('/', publicRoutes);
app.route('/', customerRoutes);
app.route('/', adminRoutes);
app.route('/', gachaRoutes);

app.all('/api/*', (c) => c.json({ error: 'ไม่พบเส้นทาง API ที่ร้องขอ' }, 404));

// Fallback สำหรับ SPA assets เมื่อรันผ่าน Cloudflare Workers
app.all('*', async (c) => {
  if (c.env.ASSETS) {
    return c.env.ASSETS.fetch(c.req.raw);
  }
  return c.notFound();
});

export default app;
