import type { Context } from 'hono';
import type { Env, SessionInfo } from './types';

const PBKDF2_ITERATIONS = 100_000;
const SESSION_TTL_DAYS_ADMIN = 3;
const SESSION_TTL_DAYS_CUSTOMER = 14;
export const MAX_PASSWORD_LENGTH = 128;

// Dummy PBKDF2 hash ใช้ป้องกัน timing attack เมื่อไม่พบบัญชีผู้ใช้
const DUMMY_PASSWORD_HASH =
  'pbkdf2$100000$000102030405060708090a0b0c0d0e0f$000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f';

export const ADMIN_COOKIE = 'xevie_admin_session';
export const CUSTOMER_COOKIE = 'xevie_customer_session';

export function parsePositiveIntId(raw: string | undefined): number | null {
  if (!raw || !/^\d+$/.test(raw)) return null;
  const num = Number(raw);
  return Number.isSafeInteger(num) && num > 0 ? num : null;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function hexToBytes(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

function timingSafeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

export function generateRandomHex(byteLength = 32): string {
  const arr = new Uint8Array(byteLength);
  crypto.getRandomValues(arr);
  return bytesToHex(arr);
}

export function generateOrderCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const arr = new Uint8Array(7);
  crypto.getRandomValues(arr);
  let code = 'XV-';
  for (let i = 0; i < arr.length; i++) {
    code += alphabet[arr[i] % alphabet.length];
  }
  return code;
}

export function generateTopupCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const arr = new Uint8Array(7);
  crypto.getRandomValues(arr);
  let code = 'GT-';
  for (let i = 0; i < arr.length; i++) {
    code += alphabet[arr[i] % alphabet.length];
  }
  return code;
}

export async function hashPassword(password: string): Promise<string> {
  const salt = new Uint8Array(16);
  crypto.getRandomValues(salt);
  const enc = new TextEncoder();
  const baseKey = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, [
    'deriveBits',
  ]);
  const derived = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations: PBKDF2_ITERATIONS, hash: 'SHA-256' },
    baseKey,
    256
  );
  return `pbkdf2$${PBKDF2_ITERATIONS}$${bytesToHex(salt)}$${bytesToHex(new Uint8Array(derived))}`;
}

export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  if (!password || password.length > MAX_PASSWORD_LENGTH) return false;
  const parts = storedHash.split('$');
  if (parts.length !== 4 || parts[0] !== 'pbkdf2') return false;
  const iterations = Number(parts[1]);
  if (!Number.isFinite(iterations) || iterations < 10_000 || iterations > 500_000) return false;
  const salt = hexToBytes(parts[2]);
  const expected = hexToBytes(parts[3]);
  const enc = new TextEncoder();
  const baseKey = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, [
    'deriveBits',
  ]);
  const derived = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' },
    baseKey,
    expected.length * 8
  );
  return timingSafeEqual(new Uint8Array(derived), expected);
}

export async function verifyPasswordConstantTime(
  password: string,
  storedHash: string | null | undefined
): Promise<boolean> {
  if (!storedHash) {
    await verifyPassword(password.slice(0, MAX_PASSWORD_LENGTH) || 'dummy-check', DUMMY_PASSWORD_HASH);
    return false;
  }
  return verifyPassword(password, storedHash);
}

export function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const map: Record<string, string> = {};
  if (!cookieHeader) return map;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (!key) continue;
    try {
      map[key] = decodeURIComponent(val);
    } catch {
      map[key] = val;
    }
  }
  return map;
}

export function buildSessionCookie(
  name: string,
  value: string,
  maxAgeSeconds: number,
  isHttps: boolean
): string {
  const parts = [
    `${name}=${encodeURIComponent(value)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAgeSeconds}`,
  ];
  if (isHttps) parts.push('Secure');
  return parts.join('; ');
}

export function buildClearCookie(name: string, isHttps: boolean): string {
  return buildSessionCookie(name, '', 0, isHttps);
}

export async function createSession(
  db: D1Database,
  userType: 'admin' | 'customer',
  userId: number
): Promise<{ sessionId: string; csrfToken: string; maxAgeSeconds: number }> {
  const sessionId = generateRandomHex(32);
  const csrfToken = generateRandomHex(24);
  const ttlDays = userType === 'admin' ? SESSION_TTL_DAYS_ADMIN : SESSION_TTL_DAYS_CUSTOMER;
  const maxAgeSeconds = ttlDays * 24 * 60 * 60;
  const nowIso = new Date().toISOString();
  const expiresAt = new Date(Date.now() + maxAgeSeconds * 1000).toISOString();

  await db.prepare('DELETE FROM sessions WHERE expires_at <= ?').bind(nowIso).run();

  await db
    .prepare(
      'INSERT INTO sessions (id, user_type, user_id, csrf_token, expires_at) VALUES (?, ?, ?, ?, ?)'
    )
    .bind(sessionId, userType, userId, csrfToken, expiresAt)
    .run();

  return { sessionId, csrfToken, maxAgeSeconds };
}

export async function getSession(
  c: Context<{ Bindings: Env }>,
  userType: 'admin' | 'customer'
): Promise<SessionInfo | null> {
  const cookieName = userType === 'admin' ? ADMIN_COOKIE : CUSTOMER_COOKIE;
  const cookies = parseCookies(c.req.header('cookie'));
  const sessionId = cookies[cookieName];
  if (!sessionId || sessionId.length < 32) return null;

  const row = await c.env.DB.prepare(
    'SELECT id, user_type, user_id, csrf_token, expires_at FROM sessions WHERE id = ? AND user_type = ?'
  )
    .bind(sessionId, userType)
    .first<{
      id: string;
      user_type: 'admin' | 'customer';
      user_id: number;
      csrf_token: string;
      expires_at: string;
    }>();

  if (!row) return null;
  if (new Date(row.expires_at).getTime() <= Date.now()) {
    await c.env.DB.prepare('DELETE FROM sessions WHERE id = ?').bind(sessionId).run();
    return null;
  }

  return {
    sessionId: row.id,
    userType: row.user_type,
    userId: row.user_id,
    csrfToken: row.csrf_token,
  };
}

export function verifyOriginAndCsrf(
  c: Context<{ Bindings: Env }>,
  expectedCsrfToken?: string
): boolean {
  const secFetchSite = c.req.header('sec-fetch-site')?.toLowerCase();
  if (secFetchSite === 'cross-site') {
    return false;
  }

  const origin = c.req.header('origin');
  const referer = c.req.header('referer');
  const host = c.req.header('host');
  let originMatched = false;

  if (host) {
    if (origin) {
      try {
        if (new URL(origin).host !== host) return false;
        originMatched = true;
      } catch {
        return false;
      }
    } else if (referer) {
      try {
        if (new URL(referer).host !== host) return false;
        originMatched = true;
      } catch {
        return false;
      }
    } else if (secFetchSite && secFetchSite !== 'same-origin' && secFetchSite !== 'none') {
      return false;
    }
  }

  if (expectedCsrfToken) {
    const provided = c.req.header('x-csrf-token') || '';
    if (!provided || provided.length !== expectedCsrfToken.length) return false;
    const enc = new TextEncoder();
    return timingSafeEqual(enc.encode(provided), enc.encode(expectedCsrfToken));
  }

  // สำหรับคำขอเปลี่ยนข้อมูลที่ไม่มี CSRF token (เช่น login/register/create order)
  // หากเบราว์เซอร์ส่งคำขอมาต้องยืนยันได้ว่าเป็น same-origin
  if (host && !originMatched && secFetchSite && secFetchSite !== 'same-origin') {
    return false;
  }

  return true;
}

export function sanitizeWallpaperKey(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.includes('..')) return null;
  return /^wallpapers\/[a-zA-Z0-9._-]+$/.test(trimmed) ? trimmed : null;
}

export function sanitizeGachaDigitalKey(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.includes('..')) return null;
  return /^(gacha-digital|wallpapers)\/[a-zA-Z0-9._-]+$/.test(trimmed) ? trimmed : null;
}

export function sanitizeExternalUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return '';
  }
  return '';
}

export function sanitizeMediaUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.includes('..')) return null;
  if (/^placeholder:[a-z0-9-]+$/i.test(trimmed)) return trimmed;
  if (/^\/(media\/(images|wallpapers)|art|assets|wallpapers)\/[a-zA-Z0-9._-]+$/.test(trimmed)) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:') return parsed.toString();
  } catch {
    return null;
  }
  return null;
}

export function getClientIp(c: Context<{ Bindings: Env }>): string {
  return (
    c.req.header('cf-connecting-ip') ||
    c.req.header('x-forwarded-for')?.split(',')[0]?.trim() ||
    'local'
  );
}

export async function checkRateLimit(
  db: D1Database,
  key: string,
  maxAttempts: number,
  windowSeconds: number
): Promise<{ allowed: boolean; remaining: number; retryAfterSeconds: number }> {
  const nowSec = Math.floor(Date.now() / 1000);
  const existing = await db
    .prepare('SELECT attempts, window_start FROM rate_limits WHERE key = ?')
    .bind(key)
    .first<{ attempts: number; window_start: number }>();

  if (!existing || nowSec - existing.window_start >= windowSeconds) {
    // ล้าง record เก่าที่หมดอายุนานเกิน 24 ชั่วโมง เพื่อไม่ให้ตารางบวม
    await db
      .prepare('DELETE FROM rate_limits WHERE window_start < ?')
      .bind(nowSec - 86_400)
      .run()
      .catch(() => {});
    await db
      .prepare(
        'INSERT INTO rate_limits (key, attempts, window_start) VALUES (?, 1, ?) ON CONFLICT(key) DO UPDATE SET attempts = 1, window_start = excluded.window_start'
      )
      .bind(key, nowSec)
      .run();
    return { allowed: true, remaining: maxAttempts - 1, retryAfterSeconds: 0 };
  }

  if (existing.attempts >= maxAttempts) {
    const retryAfterSeconds = Math.max(1, windowSeconds - (nowSec - existing.window_start));
    return { allowed: false, remaining: 0, retryAfterSeconds };
  }

  const next = existing.attempts + 1;
  await db
    .prepare('UPDATE rate_limits SET attempts = ? WHERE key = ?')
    .bind(next, key)
    .run();

  return { allowed: true, remaining: Math.max(0, maxAttempts - next), retryAfterSeconds: 0 };
}

export interface ValidatedImage {
  bytes: ArrayBuffer;
  mimeType: string;
  extension: string;
}

export const MAX_IMAGE_BYTES = 25 * 1024 * 1024; // 25 MB สำหรับอัปโหลดครั้งเดียว
export const MAX_MULTIPART_MEDIA_BYTES = 300 * 1024 * 1024; // 300 MB สำหรับอัปโหลดคลิปวิดีโอแบบแบ่งชิ้น (R2 Multipart)
const MAX_SLIP_BYTES = 5 * 1024 * 1024; // 5 MB สำหรับสลิปโอนเงินของลูกค้า (JPG/PNG/WebP เท่านั้น)

export async function validateSlipFile(
  file: File
): Promise<{ ok: true; data: ValidatedImage } | { ok: false; error: string }> {
  if (file.size === 0) {
    return { ok: false, error: 'ไฟล์สลิปว่างเปล่า กรุณาเลือกไฟล์ใหม่' };
  }
  if (file.size > MAX_SLIP_BYTES) {
    return { ok: false, error: 'ขนาดไฟล์สลิปเกิน 5 MB กรุณาย่อขนาดไฟล์ก่อนแนบ' };
  }

  const allowedMimes = new Set(['image/jpeg', 'image/png', 'image/webp']);
  if (!allowedMimes.has(file.type)) {
    return {
      ok: false,
      error: 'รองรับเฉพาะไฟล์รูปสลิป JPG, PNG หรือ WebP เท่านั้น',
    };
  }

  const bytes = await file.arrayBuffer();
  const header = new Uint8Array(bytes.slice(0, 12));

  const isPng =
    header.length >= 8 &&
    header[0] === 0x89 &&
    header[1] === 0x50 &&
    header[2] === 0x4e &&
    header[3] === 0x47;
  const isJpeg =
    header.length >= 3 && header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff;
  const isWebp =
    header.length >= 12 &&
    header[0] === 0x52 &&
    header[1] === 0x49 &&
    header[2] === 0x46 &&
    header[3] === 0x46 &&
    header[8] === 0x57 &&
    header[9] === 0x45 &&
    header[10] === 0x42 &&
    header[11] === 0x50;

  if (isPng) return { ok: true, data: { bytes, mimeType: 'image/png', extension: 'png' } };
  if (isJpeg) return { ok: true, data: { bytes, mimeType: 'image/jpeg', extension: 'jpg' } };
  if (isWebp) return { ok: true, data: { bytes, mimeType: 'image/webp', extension: 'webp' } };

  return {
    ok: false,
    error: 'เนื้อหาไฟล์สลิปไม่ถูกต้อง กรุณาแนบไฟล์ภาพ JPG, PNG หรือ WebP',
  };
}

export function validateMediaHeader(
  header: Uint8Array,
  fileName: string,
  mimeType: string
): { ok: true; mimeType: string; extension: string } | { ok: false; error: string } {
  const allowedMimes = new Set([
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif',
    'image/avif',
    'video/mp4',
    'video/webm',
    'video/quicktime',
    'video/x-m4v',
  ]);
  const isMovExt = /\.mov$/i.test(fileName || '');
  const isOctetOrEmpty = !mimeType || mimeType === 'application/octet-stream';
  if (
    !allowedMimes.has(mimeType) &&
    !(isOctetOrEmpty && /\.(mov|mp4|webm|png|jpe?g|webp|gif|avif)$/i.test(fileName || ''))
  ) {
    return {
      ok: false,
      error: 'รองรับไฟล์ภาพ (JPG, PNG, WebP, GIF) หรือคลิปสั้น (MP4, WebM, MOV) เท่านั้น',
    };
  }

  const isPng =
    header.length >= 8 &&
    header[0] === 0x89 &&
    header[1] === 0x50 &&
    header[2] === 0x4e &&
    header[3] === 0x47;
  const isJpeg = header.length >= 3 && header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff;
  const isGif =
    header.length >= 4 &&
    header[0] === 0x47 &&
    header[1] === 0x49 &&
    header[2] === 0x46 &&
    header[3] === 0x38;
  const isWebp =
    header.length >= 12 &&
    header[0] === 0x52 &&
    header[1] === 0x49 &&
    header[2] === 0x46 &&
    header[3] === 0x46 &&
    header[8] === 0x57 &&
    header[9] === 0x45 &&
    header[10] === 0x42 &&
    header[11] === 0x50;
  const isAvif =
    header.length >= 12 &&
    header[4] === 0x66 &&
    header[5] === 0x74 &&
    header[6] === 0x79 &&
    header[7] === 0x70 &&
    header[8] === 0x61 &&
    header[9] === 0x76 &&
    header[10] === 0x69; // 'ftypavi' (avif/avis)
  const isFtyp =
    !isAvif &&
    header.length >= 8 &&
    header[4] === 0x66 &&
    header[5] === 0x74 &&
    header[6] === 0x79 &&
    header[7] === 0x70; // 'ftyp'
  const isQtFtyp =
    isFtyp &&
    header.length >= 10 &&
    header[8] === 0x71 &&
    header[9] === 0x74; // 'ftypqt'
  const boxTag =
    header.length >= 8
      ? String.fromCharCode(header[4], header[5], header[6], header[7])
      : '';
  const isLegacyMov =
    boxTag === 'moov' ||
    boxTag === 'wide' ||
    boxTag === 'mdat' ||
    boxTag === 'free' ||
    boxTag === 'skip' ||
    boxTag === 'pnot';
  const isWebm =
    header.length >= 4 &&
    header[0] === 0x1a &&
    header[1] === 0x45 &&
    header[2] === 0xdf &&
    header[3] === 0xa3; // EBML

  if (isPng) return { ok: true, mimeType: 'image/png', extension: 'png' };
  if (isJpeg) return { ok: true, mimeType: 'image/jpeg', extension: 'jpg' };
  if (isWebp) return { ok: true, mimeType: 'image/webp', extension: 'webp' };
  if (isGif) return { ok: true, mimeType: 'image/gif', extension: 'gif' };
  if (isAvif) return { ok: true, mimeType: 'image/avif', extension: 'avif' };
  if (isQtFtyp || isLegacyMov || (isFtyp && (mimeType === 'video/quicktime' || isMovExt))) {
    return { ok: true, mimeType: 'video/quicktime', extension: 'mov' };
  }
  if (isFtyp) return { ok: true, mimeType: 'video/mp4', extension: 'mp4' };
  if (isWebm) return { ok: true, mimeType: 'video/webm', extension: 'webm' };

  return {
    ok: false,
    error: 'เนื้อหาไฟล์ไม่ถูกต้อง กรุณาอัปโหลดไฟล์ภาพ (JPG, PNG, WebP, GIF) หรือคลิปสั้น (MP4, WebM, MOV)',
  };
}

export async function validateImageFile(
  file: File
): Promise<{ ok: true; data: ValidatedImage } | { ok: false; error: string }> {
  if (file.size === 0) {
    return { ok: false, error: 'ไฟล์ว่างเปล่า กรุณาเลือกไฟล์ใหม่' };
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return { ok: false, error: 'ขนาดไฟล์เกิน 25 MB กรุณาลดขนาดไฟล์ก่อนแนบ' };
  }

  const bytes = await file.arrayBuffer();
  const header = new Uint8Array(bytes.slice(0, 16));
  const checked = validateMediaHeader(header, file.name || '', file.type || '');
  if (!checked.ok) return checked;

  return {
    ok: true,
    data: { bytes, mimeType: checked.mimeType, extension: checked.extension },
  };
}

const MAX_WALLPAPER_BYTES = 25 * 1024 * 1024; // 25 MB

export async function validateWallpaperFile(
  file: File
): Promise<{ ok: true; bytes: ArrayBuffer; mimeType: string; extension: string } | { ok: false; error: string }> {
  if (file.size === 0) return { ok: false, error: 'ไฟล์ว่างเปล่า' };
  if (file.size > MAX_WALLPAPER_BYTES) {
    return { ok: false, error: 'ไฟล์ Wallpaper ต้องมีขนาดไม่เกิน 25 MB' };
  }

  const ext = file.name.split('.').pop()?.toLowerCase() || '';
  const allowed: Record<string, string> = {
    png: 'image/png',
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    webp: 'image/webp',
    zip: 'application/zip',
    pdf: 'application/pdf',
  };

  const mime = allowed[ext];
  if (!mime) {
    return { ok: false, error: 'รองรับเฉพาะไฟล์ PNG, JPG, WebP, ZIP หรือ PDF' };
  }

  const bytes = await file.arrayBuffer();
  const h = new Uint8Array(bytes.slice(0, 12));

  const isPng = h.length >= 8 && h[0] === 0x89 && h[1] === 0x50 && h[2] === 0x4e && h[3] === 0x47;
  const isJpeg = h.length >= 3 && h[0] === 0xff && h[1] === 0xd8 && h[2] === 0xff;
  const isWebp =
    h.length >= 12 &&
    h[0] === 0x52 &&
    h[1] === 0x49 &&
    h[2] === 0x46 &&
    h[3] === 0x46 &&
    h[8] === 0x57 &&
    h[9] === 0x45 &&
    h[10] === 0x42 &&
    h[11] === 0x50;
  const isZip = h.length >= 4 && h[0] === 0x50 && h[1] === 0x4b && (h[2] === 0x03 || h[2] === 0x05);
  const isPdf = h.length >= 5 && h[0] === 0x25 && h[1] === 0x50 && h[2] === 0x44 && h[3] === 0x46 && h[4] === 0x2d;

  const validContent =
    (ext === 'png' && isPng) ||
    ((ext === 'jpg' || ext === 'jpeg') && isJpeg) ||
    (ext === 'webp' && isWebp) ||
    (ext === 'zip' && isZip) ||
    (ext === 'pdf' && isPdf);

  if (!validContent) {
    return { ok: false, error: 'เนื้อหาไฟล์ไม่ตรงกับนามสกุลที่อนุญาต (PNG, JPG, WebP, ZIP, PDF)' };
  }

  return { ok: true, bytes, mimeType: mime, extension: ext === 'jpeg' ? 'jpg' : ext };
}
