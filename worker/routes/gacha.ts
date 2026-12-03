import { Hono, type Context } from 'hono';
import type { Env, SessionInfo } from '../types';
import {
  ensureGachaInitialized,
  getMergedSiteConfig,
  mapGachaPrizeRow,
  seedDefaultGachaPrizes,
  type GachaPrizeDbRow,
} from '../db';
import {
  checkRateLimit,
  generateOrderCode,
  generateRandomHex,
  generateTopupCode,
  getClientIp,
  getSession,
  parsePositiveIntId,
  sanitizeGachaDigitalKey,
  sanitizeMediaUrl,
  validateSlipFile,
  validateWallpaperFile,
  verifyOriginAndCsrf,
} from '../security';
import type {
  GachaClaimStatus,
  GachaDrawRecord,
  GachaRewardType,
  GachaTier,
  GachaTopupAdminView,
  GachaTopupPublicView,
  GachaTopupStatus,
} from '../../src/types';

export const gachaRoutes = new Hono<{ Bindings: Env }>();

/** สุ่มเลขทศนิยม [0, 1) ด้วย CSPRNG ฝั่งเซิร์ฟเวอร์ (Unbiased 53-bit float) */
function cryptoRandomFloat(): number {
  const buf = new Uint32Array(2);
  crypto.getRandomValues(buf);
  const hi = buf[0] >>> 5; // 27 bits
  const lo = buf[1] >>> 6; // 26 bits
  return (hi * 67108864 + lo) / 9007199254740992;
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

interface DrawJoinedRow {
  id: number;
  prize_id: number | null;
  tier: string;
  prize_name: string;
  prize_image_url: string;
  reward_type: string;
  digital_file_key: string | null;
  digital_filename: string | null;
  live_digital_file_key: string | null;
  live_digital_filename: string | null;
  claim_status: string;
  claimed_order_code: string | null;
  pull_batch_id: string;
  created_at: string;
}

function mapDrawRow(row: DrawJoinedRow): GachaDrawRecord {
  const validTiers = new Set<GachaTier>(['ssr', 'r', 'n']);
  const tier: GachaTier = validTiers.has(row.tier as GachaTier) ? (row.tier as GachaTier) : 'n';
  const rewardType: GachaRewardType = row.reward_type === 'digital' ? 'digital' : 'physical';
  const effectiveKey = row.live_digital_file_key || row.digital_file_key || null;
  const effectiveFilename = row.live_digital_filename || row.digital_filename || null;
  const validClaim = new Set<GachaClaimStatus>(['unclaimed', 'claimed', 'digital_ready']);
  const claimStatus: GachaClaimStatus = validClaim.has(row.claim_status as GachaClaimStatus)
    ? (row.claim_status as GachaClaimStatus)
    : rewardType === 'digital'
      ? 'digital_ready'
      : 'unclaimed';

  return {
    id: Number(row.id),
    prize_id: row.prize_id ? Number(row.prize_id) : null,
    tier,
    prize_name: String(row.prize_name || ''),
    prize_image_url: String(row.prize_image_url || ''),
    reward_type: rewardType,
    digital_filename: effectiveFilename ? String(effectiveFilename) : null,
    has_digital_file: Boolean(effectiveKey),
    claim_status: claimStatus,
    claimed_order_code: row.claimed_order_code ? String(row.claimed_order_code) : null,
    pull_batch_id: String(row.pull_batch_id || ''),
    created_at: String(row.created_at || ''),
  };
}

async function getCustomerDraws(db: D1Database, customerId: number, limit = 100): Promise<GachaDrawRecord[]> {
  const res = await db
    .prepare(
      `SELECT d.*, p.digital_file_key AS live_digital_file_key, p.digital_filename AS live_digital_filename
       FROM gacha_draws d
       LEFT JOIN gacha_prizes p ON p.id = d.prize_id
       WHERE d.customer_id = ?
       ORDER BY d.id DESC
       LIMIT ?`
    )
    .bind(customerId, limit)
    .all<DrawJoinedRow>();

  return (res.results || []).map(mapDrawRow);
}

/** คืนค่าวันที่ปัจจุบันตามเวลาไทย (UTC+7) ในรูปแบบ YYYY-MM-DD สำหรับรีเซ็ตสุ่มฟรีรายวัน */
function getThailandDateKey(): string {
  const thTime = new Date(Date.now() + 7 * 60 * 60 * 1000);
  return thTime.toISOString().slice(0, 10);
}

async function getOrCreateWallet(db: D1Database, customerId: number) {
  await db
    .prepare(
      'INSERT OR IGNORE INTO gacha_wallets (customer_id, tickets, pity_count, total_pulls) VALUES (?, 0, 0, 0)'
    )
    .bind(customerId)
    .run();

  const row = await db
    .prepare(
      'SELECT tickets, pity_count, total_pulls, last_daily_free_date FROM gacha_wallets WHERE customer_id = ?'
    )
    .bind(customerId)
    .first<{
      tickets: number;
      pity_count: number;
      total_pulls: number;
      last_daily_free_date: string | null;
    }>();

  const todayTh = getThailandDateKey();
  const lastFreeDate = row?.last_daily_free_date || null;

  return {
    tickets: Number(row?.tickets) || 0,
    pity_count: Number(row?.pity_count) || 0,
    total_pulls: Number(row?.total_pulls) || 0,
    daily_free_available: lastFreeDate !== todayTh,
    last_daily_free_date: lastFreeDate,
  };
}

// ======================== PUBLIC & CUSTOMER GACHA API ========================

gachaRoutes.get('/api/gacha/pool', async (c) => {
  await ensureGachaInitialized(c.env.DB);
  const [prizesRes, customerSession] = await Promise.all([
    c.env.DB.prepare(
      `SELECT * FROM gacha_prizes
       WHERE is_active = 1
       ORDER BY CASE tier WHEN 'ssr' THEN 1 WHEN 'r' THEN 2 ELSE 3 END ASC, sort_order ASC, id ASC`
    ).all<GachaPrizeDbRow>(),
    getSession(c, 'customer'),
  ]);

  const prizes = (prizesRes.results || []).map((r) => mapGachaPrizeRow(r, false));

  if (!customerSession) {
    return c.json({
      authenticated: false,
      prizes,
      wallet: null,
      myDraws: [],
      myTopups: [],
    });
  }

  const [wallet, myDraws, topupsRes] = await Promise.all([
    getOrCreateWallet(c.env.DB, customerSession.userId),
    getCustomerDraws(c.env.DB, customerSession.userId, 120),
    c.env.DB.prepare(
      `SELECT id, topup_code, pack_label, tickets_count, amount, status, admin_note, created_at, updated_at
       FROM gacha_ticket_orders
       WHERE customer_id = ?
       ORDER BY id DESC
       LIMIT 30`
    )
      .bind(customerSession.userId)
      .all<Record<string, unknown>>(),
  ]);

  const myTopups: GachaTopupPublicView[] = (topupsRes.results || []).map((t) => ({
    id: Number(t.id),
    topup_code: String(t.topup_code),
    pack_label: String(t.pack_label),
    tickets_count: Number(t.tickets_count) || 0,
    amount: Number(t.amount) || 0,
    status: String(t.status) as GachaTopupStatus,
    admin_note: t.admin_note ? String(t.admin_note) : null,
    created_at: String(t.created_at),
    updated_at: String(t.updated_at),
  }));

  return c.json({
    authenticated: true,
    prizes,
    wallet,
    myDraws,
    myTopups,
  });
});

// ลูกค้าซื้อตั๋วสุ่มพร้อมแนบสลิป
gachaRoutes.post('/api/gacha/topups', async (c) => {
  await ensureGachaInitialized(c.env.DB);
  const session = await getSession(c, 'customer');
  if (!session) {
    return c.json({ error: 'กรุณาเข้าสู่ระบบก่อนเติมตั๋วสุ่ม' }, 401);
  }
  if (!verifyOriginAndCsrf(c, session.csrfToken)) {
    return c.json({ error: 'คำขอไม่ผ่านการตรวจสอบความปลอดภัย (CSRF)' }, 403);
  }

  const rl = await checkRateLimit(c.env.DB, `gacha_topup:${session.userId}`, 10, 600);
  if (!rl.allowed) {
    return c.json({ error: 'ส่งคำขอเติมตั๋วถี่เกินไป กรุณารอสักครู่แล้วลองใหม่' }, 429);
  }

  const formData = await c.req.formData().catch(() => null);
  if (!formData) {
    return c.json({ error: 'รูปแบบข้อมูลไม่ถูกต้อง' }, 400);
  }

  const payloadRaw = formData.get('payload');
  const slipFile = formData.get('slip');

  if (typeof payloadRaw !== 'string' || payloadRaw.length > 8192) {
    return c.json({ error: 'ข้อมูลแพ็กตั๋วไม่ถูกต้อง' }, 400);
  }
  if (!(slipFile instanceof File)) {
    return c.json({ error: 'กรุณาแนบรูปสลิปการโอนเงินก่อนส่งคำขอเติมตั๋ว' }, 400);
  }

  let payload: { pack_id?: string; custom_tickets?: number; note?: string };
  try {
    payload = JSON.parse(payloadRaw);
  } catch {
    return c.json({ error: 'ข้อมูลแพ็กตั๋วผิดรูปแบบ' }, 400);
  }

  const config = await getMergedSiteConfig(c.env.DB, c.env.SITE_URL);
  if (!config.features.enableGacha) {
    return c.json({ error: 'ตู้สุ่มวิญญาณปิดให้บริการชั่วคราว' }, 403);
  }

  let packLabel = '';
  let ticketsCount = 0;
  let amount = 0;

  if (payload.pack_id && payload.pack_id !== 'custom') {
    const found = config.gacha.packs.find((p) => p.id === payload.pack_id);
    if (!found) {
      return c.json({ error: 'ไม่พบแพ็กตั๋วสุ่มที่เลือก' }, 400);
    }
    packLabel = found.label;
    ticketsCount = Math.max(1, Math.floor(found.tickets));
    amount = Math.max(0, Math.floor(found.price));
  } else {
    const customQty = Math.floor(Number(payload.custom_tickets) || 0);
    if (customQty < 1 || customQty > 200) {
      return c.json({ error: 'จำนวนตั๋วที่ต้องการเติมต้องอยู่ระหว่าง 1–200 ดวง' }, 400);
    }
    ticketsCount = customQty;
    amount = Math.max(0, config.gacha.singlePrice * customQty);
    packLabel = `ตั๋วสุ่มวิญญาณ ×${customQty} ดวง`;
  }

  const validatedSlip = await validateSlipFile(slipFile);
  if (!validatedSlip.ok) {
    return c.json({ error: validatedSlip.error }, 400);
  }

  let topupCode = generateTopupCode();
  for (let i = 0; i < 5; i++) {
    const exists = await c.env.DB.prepare('SELECT 1 FROM gacha_ticket_orders WHERE topup_code = ?')
      .bind(topupCode)
      .first();
    if (!exists) break;
    topupCode = generateTopupCode();
  }

  const slipKey = `slips/gacha/${topupCode}/${generateRandomHex(16)}.${validatedSlip.data.extension}`;
  await c.env.SLIPS_BUCKET.put(slipKey, validatedSlip.data.bytes, {
    httpMetadata: { contentType: validatedSlip.data.mimeType },
  });

  const note = (payload.note || '').trim().slice(0, 300) || null;

  try {
    await getOrCreateWallet(c.env.DB, session.userId);
    const res = await c.env.DB.prepare(
      `INSERT INTO gacha_ticket_orders (
        topup_code, customer_id, pack_label, tickets_count, amount, slip_file_key, customer_note, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 'pending')`
    )
      .bind(topupCode, session.userId, packLabel, ticketsCount, amount, slipKey, note)
      .run();

    return c.json(
      {
        id: Number(res.meta.last_row_id),
        topup_code: topupCode,
        pack_label: packLabel,
        tickets_count: ticketsCount,
        amount,
        status: 'pending',
      },
      201
    );
  } catch {
    await c.env.SLIPS_BUCKET.delete(slipKey).catch(() => {});
    return c.json({ error: 'ไม่สามารถบันทึกคำขอเติมตั๋วได้ กรุณาลองใหม่อีกครั้ง' }, 500);
  }
});

// สุ่มของรางวัลจริงบนเซิร์ฟเวอร์ (หักตั๋ว คำนวณเรท + การันตี Pity + ตัดสต็อกของลิมิเต็ด)
gachaRoutes.post('/api/gacha/draw', async (c) => {
  await ensureGachaInitialized(c.env.DB);
  const session = await getSession(c, 'customer');
  if (!session) {
    return c.json({ error: 'กรุณาเข้าสู่ระบบก่อนกดสุ่มด้วยตั๋วจริง' }, 401);
  }
  if (!verifyOriginAndCsrf(c, session.csrfToken)) {
    return c.json({ error: 'คำขอไม่ผ่านการตรวจสอบความปลอดภัย (CSRF)' }, 403);
  }

  const rl = await checkRateLimit(c.env.DB, `gacha_draw:${session.userId}`, 30, 60);
  if (!rl.allowed) {
    return c.json({ error: 'กดสุ่มเร็วเกินไป กรุณารอสักครู่แล้วลองใหม่' }, 429);
  }

  const body = await c.req
    .json<{ count?: number; use_daily_free?: boolean }>()
    .catch(() => ({} as { count?: number; use_daily_free?: boolean }));
  const useDailyFree = Boolean(body.use_daily_free);
  const count = useDailyFree ? 1 : body.count === 10 ? 10 : body.count === 1 ? 1 : 0;
  if (count !== 1 && count !== 10) {
    return c.json({ error: 'รองรับการสุ่มครั้งละ 1 หรือ 10 ดวงเท่านั้น' }, 400);
  }

  const config = await getMergedSiteConfig(c.env.DB, c.env.SITE_URL);
  if (!config.features.enableGacha) {
    return c.json({ error: 'ตู้สุ่มวิญญาณปิดให้บริการชั่วคราว' }, 403);
  }

  // ตรวจสอบว่ามีของรางวัลเปิดใช้งานและยังมีสต็อกเหลืออยู่ก่อนหักตั๋ว
  const loadAvailablePrizes = async () => {
    const res = await c.env.DB.prepare(
      `SELECT * FROM gacha_prizes
       WHERE is_active = 1 AND (stock IS NULL OR stock > 0)
       ORDER BY id ASC`
    ).all<GachaPrizeDbRow>();
    return res.results || [];
  };

  let available = await loadAvailablePrizes();
  if (available.length === 0) {
    return c.json({ error: 'ขณะนี้ของรางวัลในตู้สุ่มหมดชั่วคราว กรุณาติดต่อผู้ดูแลร้าน' }, 409);
  }

  const initialWallet = await getOrCreateWallet(c.env.DB, session.userId);
  const prevDailyFreeDate = initialWallet.last_daily_free_date;
  const todayTh = getThailandDateKey();
  const ticketCost = useDailyFree ? 0 : count === 10 ? Math.max(1, config.gacha.tenTicketCost || 10) : 1;

  if (useDailyFree) {
    // หักสิทธิ์สุ่มฟรีรายวันแบบ Atomic (1 ครั้งต่อวันตามเวลาไทย UTC+7)
    const freeClaimRes = await c.env.DB.prepare(
      `UPDATE gacha_wallets
       SET last_daily_free_date = ?, updated_at = datetime('now')
       WHERE customer_id = ? AND (last_daily_free_date IS NULL OR last_daily_free_date != ?)`
    )
      .bind(todayTh, session.userId, todayTh)
      .run();

    if ((freeClaimRes.meta?.changes ?? 0) === 0) {
      return c.json(
        {
          error: 'วันนี้คุณใช้สิทธิ์สุ่มฟรีรายวันครบแล้ว (รีเซ็ต 00:00 น.) สามารถใช้ตั๋วสุ่มต่อได้เลยค่ะ',
          code: 'DAILY_FREE_USED',
        },
        400
      );
    }
  } else {
    // หักตั๋วแบบ Atomic ป้องกันการกดซ้ำพร้อมกัน
    const deductRes = await c.env.DB.prepare(
      `UPDATE gacha_wallets
       SET tickets = tickets - ?, updated_at = datetime('now')
       WHERE customer_id = ? AND tickets >= ?`
    )
      .bind(ticketCost, session.userId, ticketCost)
      .run();

    if ((deductRes.meta?.changes ?? 0) === 0) {
      return c.json(
        {
          error: `ตั๋วสุ่มไม่เพียงพอ (ต้องใช้ ${ticketCost} ตั๋ว) กรุณาเติมตั๋วสุ่มก่อนกดสุ่ม`,
          code: 'NO_TICKETS',
        },
        400
      );
    }
  }

  const walletBefore = await c.env.DB.prepare(
    'SELECT tickets, pity_count, total_pulls FROM gacha_wallets WHERE customer_id = ?'
  )
    .bind(session.userId)
    .first<{ tickets: number; pity_count: number; total_pulls: number }>();

  let pity = Number(walletBefore?.pity_count) || 0;
  const pityThreshold = Math.max(1, config.gacha.pityThreshold || 10);
  const ssrRate = Math.max(0, config.gacha.tiers.ssr.rate);
  const rRate = Math.max(0, config.gacha.tiers.r.rate);
  const nRate = Math.max(0, config.gacha.tiers.n.rate);
  const rateSum = ssrRate + rRate + nRate || 100;

  const batchId = generateRandomHex(8);
  const drawnIds: number[] = [];

  try {
    for (let i = 0; i < count; i++) {
      let chosenRow: GachaPrizeDbRow | null = null;

      for (let attempt = 0; attempt < 4 && !chosenRow; attempt++) {
        if (attempt > 0) {
          available = await loadAvailablePrizes();
        }
        if (available.length === 0) {
          throw new Error('OUT_OF_PRIZES');
        }

        const byTier: Record<GachaTier, GachaPrizeDbRow[]> = {
          ssr: available.filter((p) => p.tier === 'ssr'),
          r: available.filter((p) => p.tier === 'r'),
          n: available.filter((p) => p.tier === 'n'),
        };

        const rollPct = cryptoRandomFloat() * rateSum;
        let targetTier: GachaTier =
          rollPct < ssrRate ? 'ssr' : rollPct < ssrRate + rRate ? 'r' : 'n';

        // ระบบการันตี Pity: หากครบกำหนดโดยยังไม่ได้ R/SSR จะบังคับยกระดับอย่างน้อยเป็น R (หรือ SSR หากไม่มี R)
        if (targetTier === 'n' && pity + 1 >= pityThreshold) {
          targetTier = byTier.r.length > 0 ? 'r' : byTier.ssr.length > 0 ? 'ssr' : 'n';
        }

        // กรณีระดับที่สุ่มได้ของหมดสต็อก ให้เลื่อนไปหาระดับใกล้เคียงที่มีของเหลืออยู่
        const fallbackOrder: Record<GachaTier, GachaTier[]> = {
          ssr: ['ssr', 'r', 'n'],
          r: ['r', 'ssr', 'n'],
          n: ['n', 'r', 'ssr'],
        };
        const resolvedTier =
          fallbackOrder[targetTier].find((t) => byTier[t].length > 0) || 'n';
        const pool = byTier[resolvedTier];

        const totalWeight = pool.reduce((sum, item) => sum + Math.max(1, Number(item.weight) || 1), 0);
        let pickVal = cryptoRandomFloat() * totalWeight;
        let candidate = pool[pool.length - 1];
        for (const item of pool) {
          pickVal -= Math.max(1, Number(item.weight) || 1);
          if (pickVal <= 0) {
            candidate = item;
            break;
          }
        }

        if (candidate.stock !== null && candidate.stock !== undefined) {
          const stockRes = await c.env.DB.prepare(
            `UPDATE gacha_prizes
             SET stock = stock - 1, updated_at = datetime('now')
             WHERE id = ? AND stock > 0`
          )
            .bind(candidate.id)
            .run();

          if ((stockRes.meta?.changes ?? 0) === 0) {
            continue;
          }
          candidate = { ...candidate, stock: candidate.stock - 1 };
          available = available
            .map((p) => (p.id === candidate.id ? candidate : p))
            .filter((p) => p.stock === null || p.stock > 0);
        }

        chosenRow = candidate;
      }

      if (!chosenRow) {
        throw new Error('OUT_OF_PRIZES');
      }

      pity = chosenRow.tier === 'n' ? pity + 1 : 0;
      const rewardType: GachaRewardType =
        chosenRow.reward_type === 'digital' ? 'digital' : 'physical';
      const claimStatus: GachaClaimStatus =
        rewardType === 'digital' ? 'digital_ready' : 'unclaimed';

      const ins = await c.env.DB.prepare(
        `INSERT INTO gacha_draws (
          customer_id, prize_id, tier, prize_name, prize_image_url,
          reward_type, digital_file_key, digital_filename, claim_status, pull_batch_id
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
        .bind(
          session.userId,
          chosenRow.id,
          chosenRow.tier,
          chosenRow.name,
          chosenRow.image_url || '',
          rewardType,
          chosenRow.digital_file_key || null,
          chosenRow.digital_filename || null,
          claimStatus,
          batchId
        )
        .run();

      drawnIds.push(Number(ins.meta.last_row_id));
    }

    await c.env.DB.prepare(
      `UPDATE gacha_wallets
       SET pity_count = ?, total_pulls = total_pulls + ?, updated_at = datetime('now')
       WHERE customer_id = ?`
    )
      .bind(pity, count, session.userId)
      .run();
  } catch (err) {
    // คืนตั๋วหรือสิทธิ์ฟรีรายวันหากเกิดข้อผิดพลาดกลางคัน
    if (useDailyFree && drawnIds.length === 0) {
      await c.env.DB.prepare(
        `UPDATE gacha_wallets
         SET last_daily_free_date = ?, updated_at = datetime('now')
         WHERE customer_id = ?`
      )
        .bind(prevDailyFreeDate, session.userId)
        .run()
        .catch(() => {});
    } else {
      const unused =
        drawnIds.length === 0
          ? ticketCost
          : Math.max(0, Math.floor(((count - drawnIds.length) / count) * ticketCost));
      if (unused > 0) {
        await c.env.DB.prepare(
          `UPDATE gacha_wallets
           SET tickets = tickets + ?, pity_count = ?, total_pulls = total_pulls + ?, updated_at = datetime('now')
           WHERE customer_id = ?`
        )
          .bind(unused, pity, drawnIds.length, session.userId)
          .run()
          .catch(() => {});
      }
    }
    if (drawnIds.length === 0) {
      return c.json(
        {
          error:
            err instanceof Error && err.message === 'OUT_OF_PRIZES'
              ? 'ของรางวัลในตู้สุ่มหมดสต็อกแล้ว ระบบได้คืนสิทธิ์ให้เรียบร้อย'
              : 'เกิดข้อผิดพลาดระหว่างสุ่ม ระบบได้คืนสิทธิ์ให้เรียบร้อยแล้ว',
        },
        409
      );
    }
  }

  const [wallet, myDraws, prizesRes] = await Promise.all([
    getOrCreateWallet(c.env.DB, session.userId),
    getCustomerDraws(c.env.DB, session.userId, 120),
    c.env.DB.prepare(
      `SELECT * FROM gacha_prizes
       WHERE is_active = 1
       ORDER BY CASE tier WHEN 'ssr' THEN 1 WHEN 'r' THEN 2 ELSE 3 END ASC, sort_order ASC, id ASC`
    ).all<GachaPrizeDbRow>(),
  ]);

  const drawnSet = new Set(drawnIds);
  const results = myDraws
    .filter((d) => drawnSet.has(d.id))
    .sort((a, b) => drawnIds.indexOf(a.id) - drawnIds.indexOf(b.id));

  return c.json({
    wallet,
    results,
    myDraws,
    prizes: (prizesRes.results || []).map((r) => mapGachaPrizeRow(r, false)),
  });
});

// ดาวน์โหลดไฟล์ของรางวัลดิจิทัลสำหรับผู้ที่สุ่มได้จริงเท่านั้น
gachaRoutes.get('/api/gacha/draws/:id/download', async (c) => {
  await ensureGachaInitialized(c.env.DB);
  const session = await getSession(c, 'customer');
  if (!session) {
    return c.json({ error: 'กรุณาเข้าสู่ระบบเพื่อดาวน์โหลดของรางวัล' }, 401);
  }

  const id = parsePositiveIntId(c.req.param('id'));
  if (!id) {
    return c.json({ error: 'รหัสรายการของรางวัลไม่ถูกต้อง' }, 400);
  }

  const row = await c.env.DB.prepare(
    `SELECT d.*, p.digital_file_key AS live_digital_file_key, p.digital_filename AS live_digital_filename
     FROM gacha_draws d
     LEFT JOIN gacha_prizes p ON p.id = d.prize_id
     WHERE d.id = ? AND d.customer_id = ?`
  )
    .bind(id, session.userId)
    .first<DrawJoinedRow>();

  if (!row || row.reward_type !== 'digital') {
    return c.json({ error: 'ไม่พบของรางวัลดิจิทัลรายการนี้ในบัญชีของคุณ' }, 404);
  }

  const fileKey = row.live_digital_file_key || row.digital_file_key;
  const rawName = row.live_digital_filename || row.digital_filename || `${row.prize_name}.png`;

  if (!fileKey) {
    return c.json(
      { error: 'รายการนี้ยังอยู่ระหว่างรอผู้ดูแลร้านอัปโหลดไฟล์ดิจิทัลตัวจริง กรุณาลองใหม่ภายหลัง' },
      404
    );
  }

  const obj = await c.env.MEDIA_BUCKET.get(fileKey);
  if (!obj) {
    return c.json({ error: 'ไม่พบไฟล์ในระบบจัดเก็บ กรุณาแจ้งผู้ดูแลร้าน' }, 404);
  }

  const safeFilename = rawName.replace(/["\r\n]/g, '');
  const headers = new Headers();
  headers.set('Content-Type', obj.httpMetadata?.contentType || 'application/octet-stream');
  headers.set('Content-Disposition', `attachment; filename="${encodeURIComponent(safeFilename)}"`);
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('Content-Security-Policy', "default-src 'none'; sandbox");
  headers.set('Cache-Control', 'private, no-store, max-age=0');

  return new Response(obj.body, { headers });
});

// ลูกค้ากดขอรับของรางวัลประเภทจัดส่งจริง -> สร้างเป็นออเดอร์ XV-... ติดตามเลขพัสดุได้ทันที
gachaRoutes.post('/api/gacha/claim-shipment', async (c) => {
  await ensureGachaInitialized(c.env.DB);
  const session = await getSession(c, 'customer');
  if (!session) {
    return c.json({ error: 'กรุณาเข้าสู่ระบบก่อนแจ้งที่อยู่จัดส่งของรางวัล' }, 401);
  }
  if (!verifyOriginAndCsrf(c, session.csrfToken)) {
    return c.json({ error: 'คำขอไม่ผ่านการตรวจสอบความปลอดภัย (CSRF)' }, 403);
  }

  const rl = await checkRateLimit(c.env.DB, `gacha_claim:${session.userId}`, 10, 600);
  if (!rl.allowed) {
    return c.json({ error: 'ส่งคำขอรับของรางวัลถี่เกินไป กรุณารอสักครู่' }, 429);
  }

  const formData = await c.req.formData().catch(() => null);
  if (!formData) {
    return c.json({ error: 'รูปแบบข้อมูลไม่ถูกต้อง' }, 400);
  }

  const payloadRaw = formData.get('payload');
  const slipFile = formData.get('slip');
  if (typeof payloadRaw !== 'string' || payloadRaw.length > 16384) {
    return c.json({ error: 'ข้อมูลการจัดส่งไม่ถูกต้อง' }, 400);
  }

  let payload: {
    draw_ids?: number[];
    customer_name?: string;
    phone?: string;
    address_line?: string;
    province?: string;
    postal_code?: string;
    note?: string;
  };
  try {
    payload = JSON.parse(payloadRaw);
  } catch {
    return c.json({ error: 'ข้อมูลการจัดส่งผิดรูปแบบ' }, 400);
  }

  const drawIds = Array.isArray(payload.draw_ids)
    ? Array.from(
        new Set(
          payload.draw_ids
            .map((n) => Number(n))
            .filter((n) => Number.isInteger(n) && n > 0)
        )
      ).slice(0, 100)
    : [];

  if (drawIds.length === 0) {
    return c.json({ error: 'กรุณาเลือกของรางวัลที่ต้องการให้จัดส่งอย่างน้อย 1 ชิ้น' }, 400);
  }

  const customerName = (payload.customer_name || '').trim();
  const phoneDigits = (payload.phone || '').replace(/[\s-]/g, '');
  const addressLine = (payload.address_line || '').trim();
  const province = (payload.province || '').trim();
  const postalCode = (payload.postal_code || '').trim();
  const note = (payload.note || '').trim().slice(0, 400);

  if (customerName.length < 2 || customerName.length > 120) {
    return c.json({ error: 'กรุณากรอกชื่อผู้รับ (2–120 ตัวอักษร)' }, 400);
  }
  if (!/^\d{9,10}$/.test(phoneDigits)) {
    return c.json({ error: 'เบอร์โทรศัพท์ต้องเป็นตัวเลข 9–10 หลัก' }, 400);
  }
  if (addressLine.length < 5 || addressLine.length > 400) {
    return c.json({ error: 'กรุณากรอกที่อยู่สำหรับจัดส่งให้ครบถ้วน' }, 400);
  }
  if (province.length < 2 || province.length > 80) {
    return c.json({ error: 'กรุณากรอกจังหวัด' }, 400);
  }
  if (!/^\d{5}$/.test(postalCode)) {
    return c.json({ error: 'รหัสไปรษณีย์ต้องเป็นตัวเลข 5 หลัก' }, 400);
  }

  const config = await getMergedSiteConfig(c.env.DB, c.env.SITE_URL);
  const shippingFee = Math.max(0, Math.floor(Number(config.gacha.claimShippingFee) || 0));

  let slipKey: string | null = null;
  let validatedSlipBytes: { bytes: ArrayBuffer; mimeType: string; extension: string } | null = null;

  if (shippingFee > 0) {
    if (!(slipFile instanceof File)) {
      return c.json(
        { error: `กรุณาแนบสลิปค่าจัดส่งของรางวัล (${shippingFee} บาท)` },
        400
      );
    }
    const validated = await validateSlipFile(slipFile);
    if (!validated.ok) {
      return c.json({ error: validated.error }, 400);
    }
    validatedSlipBytes = validated.data;
  }

  // ตรวจสอบว่ารายการรางวัลทั้งหมดเป็นของลูกค้ารายนี้ และยังไม่ได้เคลม
  const placeholders = drawIds.map(() => '?').join(',');
  const drawsRes = await c.env.DB.prepare(
    `SELECT id, prize_id, tier, prize_name, prize_image_url
     FROM gacha_draws
     WHERE customer_id = ? AND reward_type = 'physical' AND claim_status = 'unclaimed'
       AND id IN (${placeholders})`
  )
    .bind(session.userId, ...drawIds)
    .all<{
      id: number;
      prize_id: number | null;
      tier: string;
      prize_name: string;
      prize_image_url: string;
    }>();

  const validDraws = drawsRes.results || [];
  if (validDraws.length !== drawIds.length) {
    return c.json(
      { error: 'ของรางวัลบางรายการถูกแจ้งจัดส่งไปแล้วหรือไม่สามารถเคลมได้ กรุณารีเฟรชหน้า' },
      409
    );
  }

  let orderCode = generateOrderCode();
  for (let i = 0; i < 5; i++) {
    const exists = await c.env.DB.prepare('SELECT 1 FROM orders WHERE order_code = ?')
      .bind(orderCode)
      .first();
    if (!exists) break;
    orderCode = generateOrderCode();
  }

  if (validatedSlipBytes) {
    slipKey = `slips/${orderCode}/${generateRandomHex(16)}.${validatedSlipBytes.extension}`;
    await c.env.SLIPS_BUCKET.put(slipKey, validatedSlipBytes.bytes, {
      httpMetadata: { contentType: validatedSlipBytes.mimeType },
    });
  }

  // ล็อกสถานะของรางวัลแบบ Atomic ก่อนสร้างออเดอร์
  const claimedIds: number[] = [];
  for (const d of validDraws) {
    const upd = await c.env.DB.prepare(
      `UPDATE gacha_draws
       SET claim_status = 'claimed', claimed_order_code = ?
       WHERE id = ? AND customer_id = ? AND claim_status = 'unclaimed'`
    )
      .bind(orderCode, d.id, session.userId)
      .run();

    if ((upd.meta?.changes ?? 0) === 0) {
      for (const prevId of claimedIds) {
        await c.env.DB.prepare(
          `UPDATE gacha_draws SET claim_status = 'unclaimed', claimed_order_code = NULL WHERE id = ?`
        )
          .bind(prevId)
          .run()
          .catch(() => {});
      }
      if (slipKey) await c.env.SLIPS_BUCKET.delete(slipKey).catch(() => {});
      return c.json({ error: 'ของรางวัลบางรายการถูกเคลมซ้ำ กรุณาลองใหม่อีกครั้ง' }, 409);
    }
    claimedIds.push(d.id);
  }

  const phoneLast4 = phoneDigits.slice(-4);
  const initialStatus = shippingFee === 0 ? 'preparing' : 'received';
  const combinedNote = `[จัดส่งรางวัลกาชา ${validDraws.length} ชิ้น]${note ? ' ' + note : ''}`;

  try {
    const insOrder = await c.env.DB.prepare(
      `INSERT INTO orders (
        order_code, customer_id, customer_name, phone, phone_last4,
        address_line, province, postal_code, note,
        subtotal, shipping_fee, total, has_preorder, slip_file_key, status, is_demo
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, 0, ?, ?, 0)`
    )
      .bind(
        orderCode,
        session.userId,
        customerName,
        phoneDigits,
        phoneLast4,
        addressLine,
        province,
        postalCode,
        combinedNote,
        shippingFee,
        shippingFee,
        slipKey,
        initialStatus
      )
      .run();

    const orderId = Number(insOrder.meta.last_row_id);

    // รวมจำนวนรางวัลที่ชื่อและระดับเดียวกันเพื่อแสดงในใบออเดอร์อย่างเป็นระเบียบ
    const grouped = new Map<
      string,
      { tier: string; name: string; image: string; qty: number }
    >();
    for (const d of validDraws) {
      const k = `${d.tier}::${d.prize_name}`;
      const existing = grouped.get(k);
      if (existing) {
        existing.qty += 1;
      } else {
        grouped.set(k, {
          tier: d.tier.toUpperCase(),
          name: d.prize_name,
          image: d.prize_image_url || '',
          qty: 1,
        });
      }
    }

    for (const g of grouped.values()) {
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
          JSON.stringify({ ประเภท: 'ของรางวัลตู้สุ่มวิญญาณเจ้าสาว' }),
          g.qty,
          g.image
        )
        .run();
    }
  } catch {
    for (const prevId of claimedIds) {
      await c.env.DB.prepare(
        `UPDATE gacha_draws SET claim_status = 'unclaimed', claimed_order_code = NULL WHERE id = ?`
      )
        .bind(prevId)
        .run()
        .catch(() => {});
    }
    if (slipKey) await c.env.SLIPS_BUCKET.delete(slipKey).catch(() => {});
    return c.json({ error: 'ไม่สามารถบันทึกคำขอจัดส่งของรางวัลได้ กรุณาลองใหม่อีกครั้ง' }, 500);
  }

  const myDraws = await getCustomerDraws(c.env.DB, session.userId, 120);

  return c.json(
    {
      order_code: orderCode,
      shipping_fee: shippingFee,
      phone_last4: phoneLast4,
      claimed_count: validDraws.length,
      myDraws,
    },
    201
  );
});

// ======================== ADMIN GACHA MANAGEMENT API ========================

gachaRoutes.get('/api/admin/gacha/overview', async (c) => {
  const auth = await requireAdmin(c);
  if ('response' in auth) return auth.response;

  await ensureGachaInitialized(c.env.DB);

  const [prizesRes, topupsRes, drawsRes, statsRes] = await Promise.all([
    c.env.DB.prepare(
      `SELECT * FROM gacha_prizes
       ORDER BY CASE tier WHEN 'ssr' THEN 1 WHEN 'r' THEN 2 ELSE 3 END ASC, sort_order ASC, id ASC`
    ).all<GachaPrizeDbRow>(),
    c.env.DB.prepare(
      `SELECT t.*, c.email AS customer_email, c.display_name AS customer_name
       FROM gacha_ticket_orders t
       LEFT JOIN customers c ON c.id = t.customer_id
       ORDER BY CASE t.status WHEN 'pending' THEN 0 ELSE 1 END ASC, t.id DESC
       LIMIT 150`
    ).all<Record<string, unknown>>(),
    c.env.DB.prepare(
      `SELECT d.id, d.tier, d.prize_name, d.reward_type, d.claim_status, d.claimed_order_code, d.created_at,
              c.email AS customer_email, c.display_name AS customer_name
       FROM gacha_draws d
       LEFT JOIN customers c ON c.id = d.customer_id
       ORDER BY d.id DESC
       LIMIT 80`
    ).all<Record<string, unknown>>(),
    c.env.DB.prepare(
      `SELECT
        (SELECT COUNT(*) FROM gacha_ticket_orders WHERE status = 'pending') AS pending_topups,
        (SELECT COUNT(*) FROM gacha_draws) AS total_draws,
        (SELECT COUNT(*) FROM gacha_draws WHERE reward_type = 'physical' AND claim_status = 'unclaimed') AS unclaimed_physical`
    ).first<{ pending_topups: number; total_draws: number; unclaimed_physical: number }>(),
  ]);

  const topups: GachaTopupAdminView[] = (topupsRes.results || []).map((t) => ({
    id: Number(t.id),
    topup_code: String(t.topup_code),
    customer_id: Number(t.customer_id),
    customer_email: String(t.customer_email || '-'),
    customer_name: String(t.customer_name || 'ลูกค้า'),
    pack_label: String(t.pack_label),
    tickets_count: Number(t.tickets_count) || 0,
    amount: Number(t.amount) || 0,
    customer_note: t.customer_note ? String(t.customer_note) : null,
    has_slip: Boolean(t.slip_file_key),
    status: String(t.status) as GachaTopupStatus,
    admin_note: t.admin_note ? String(t.admin_note) : null,
    created_at: String(t.created_at),
    updated_at: String(t.updated_at),
  }));

  return c.json({
    prizes: (prizesRes.results || []).map((r) => mapGachaPrizeRow(r, true)),
    topups,
    recentDraws: drawsRes.results || [],
    stats: {
      pendingTopups: Number(statsRes?.pending_topups) || 0,
      totalDraws: Number(statsRes?.total_draws) || 0,
      unclaimedPhysical: Number(statsRes?.unclaimed_physical) || 0,
    },
  });
});

// ดูสลิปเติมตั๋วเฉพาะผู้ดูแลร้าน
gachaRoutes.get('/api/admin/gacha/topups/:id/slip', async (c) => {
  const auth = await requireAdmin(c);
  if ('response' in auth) return auth.response;

  const id = parsePositiveIntId(c.req.param('id'));
  if (!id) return c.json({ error: 'รหัสคำขอไม่ถูกต้อง' }, 400);

  const row = await c.env.DB.prepare('SELECT slip_file_key FROM gacha_ticket_orders WHERE id = ?')
    .bind(id)
    .first<{ slip_file_key: string | null }>();

  if (!row?.slip_file_key) {
    return c.json({ error: 'ไม่พบไฟล์สลิปสำหรับรายการนี้' }, 404);
  }

  const obj = await c.env.SLIPS_BUCKET.get(row.slip_file_key);
  if (!obj) {
    return c.json({ error: 'ไม่พบไฟล์สลิปในพื้นที่จัดเก็บ' }, 404);
  }

  const headers = new Headers();
  headers.set('Content-Type', obj.httpMetadata?.contentType || 'image/jpeg');
  headers.set('Cache-Control', 'private, no-store, max-age=0');
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('X-Frame-Options', 'DENY');
  headers.set('Content-Security-Policy', "default-src 'none'; sandbox");
  return new Response(obj.body, { headers });
});

// แอดมินอนุมัติคำขอเติมตั๋ว -> เพิ่มตั๋วเข้าบัญชีลูกค้าแบบ Atomic ครั้งเดียวเท่านั้น
gachaRoutes.post('/api/admin/gacha/topups/:id/approve', async (c) => {
  const auth = await requireAdmin(c, true);
  if ('response' in auth) return auth.response;

  await ensureGachaInitialized(c.env.DB);
  const id = parsePositiveIntId(c.req.param('id'));
  if (!id) return c.json({ error: 'รหัสคำขอไม่ถูกต้อง' }, 400);

  const body = await c.req
    .json<{ admin_note?: string }>()
    .catch(() => ({} as { admin_note?: string }));
  const adminNote = (body.admin_note || '').trim().slice(0, 240) || null;

  const row = await c.env.DB.prepare(
    'SELECT id, customer_id, tickets_count, status FROM gacha_ticket_orders WHERE id = ?'
  )
    .bind(id)
    .first<{ id: number; customer_id: number; tickets_count: number; status: string }>();

  if (!row) return c.json({ error: 'ไม่พบคำขอเติมตั๋วนี้' }, 404);
  if (row.status !== 'pending') {
    return c.json({ error: 'คำขอนี้ได้รับการดำเนินการไปแล้ว' }, 409);
  }

  const upd = await c.env.DB.prepare(
    `UPDATE gacha_ticket_orders
     SET status = 'approved', admin_note = ?, updated_at = datetime('now')
     WHERE id = ? AND status = 'pending'`
  )
    .bind(adminNote, id)
    .run();

  if ((upd.meta?.changes ?? 0) === 0) {
    return c.json({ error: 'คำขอนี้ได้รับการดำเนินการไปแล้ว' }, 409);
  }

  await c.env.DB.prepare(
    `INSERT INTO gacha_wallets (customer_id, tickets, pity_count, total_pulls, updated_at)
     VALUES (?, ?, 0, 0, datetime('now'))
     ON CONFLICT(customer_id) DO UPDATE SET
       tickets = tickets + excluded.tickets,
       updated_at = datetime('now')`
  )
    .bind(row.customer_id, Math.max(1, Number(row.tickets_count) || 1))
    .run();

  return c.json({ ok: true });
});

gachaRoutes.post('/api/admin/gacha/topups/:id/reject', async (c) => {
  const auth = await requireAdmin(c, true);
  if ('response' in auth) return auth.response;

  await ensureGachaInitialized(c.env.DB);
  const id = parsePositiveIntId(c.req.param('id'));
  if (!id) return c.json({ error: 'รหัสคำขอไม่ถูกต้อง' }, 400);

  const body = await c.req
    .json<{ admin_note?: string }>()
    .catch(() => ({} as { admin_note?: string }));
  const adminNote =
    (body.admin_note || '').trim().slice(0, 240) || 'สลิปไม่ถูกต้องหรือยอดโอนไม่ตรง';

  const upd = await c.env.DB.prepare(
    `UPDATE gacha_ticket_orders
     SET status = 'rejected', admin_note = ?, updated_at = datetime('now')
     WHERE id = ? AND status = 'pending'`
  )
    .bind(adminNote, id)
    .run();

  if ((upd.meta?.changes ?? 0) === 0) {
    return c.json({ error: 'ไม่พบคำขอที่รอดำเนินการ หรือดำเนินการไปแล้ว' }, 409);
  }

  return c.json({ ok: true });
});

// แอดมินเพิ่ม/ปรับจำนวนตั๋วให้ลูกค้าโดยตรงด้วยอีเมล
gachaRoutes.post('/api/admin/gacha/grant-tickets', async (c) => {
  const auth = await requireAdmin(c, true);
  if ('response' in auth) return auth.response;

  await ensureGachaInitialized(c.env.DB);
  const body = await c.req
    .json<{ email?: string; tickets?: number }>()
    .catch(() => ({} as { email?: string; tickets?: number }));

  const email = (body.email || '').trim().toLowerCase();
  const delta = Math.floor(Number(body.tickets) || 0);

  if (!email) return c.json({ error: 'กรุณาระบุอีเมลบัญชีลูกค้า' }, 400);
  if (delta === 0 || Math.abs(delta) > 1000) {
    return c.json({ error: 'จำนวนตั๋วต้องไม่เป็น 0 (สูงสุด ±1,000 ดวงต่อครั้ง)' }, 400);
  }

  const cust = await c.env.DB.prepare(
    'SELECT id, email, display_name FROM customers WHERE email = ?'
  )
    .bind(email)
    .first<{ id: number; email: string; display_name: string }>();

  if (!cust) {
    return c.json({ error: `ไม่พบบัญชีลูกค้าที่ใช้อีเมล ${email}` }, 404);
  }

  await getOrCreateWallet(c.env.DB, cust.id);
  await c.env.DB.prepare(
    `UPDATE gacha_wallets
     SET tickets = MAX(0, tickets + ?), updated_at = datetime('now')
     WHERE customer_id = ?`
  )
    .bind(delta, cust.id)
    .run();

  const updated = await getOrCreateWallet(c.env.DB, cust.id);
  return c.json({
    ok: true,
    customer: cust,
    tickets: updated.tickets,
  });
});

// อัปโหลดไฟล์รางวัลดิจิทัลเข้าพื้นที่ส่วนตัว gacha-digital/*
gachaRoutes.post('/api/admin/upload/gacha-digital', async (c) => {
  const auth = await requireAdmin(c, true);
  if ('response' in auth) return auth.response;

  const formData = await c.req.formData().catch(() => null);
  const file = formData?.get('file');
  if (!(file instanceof File)) {
    return c.json({ error: 'กรุณาเลือกไฟล์ของรางวัลดิจิทัล' }, 400);
  }

  const validated = await validateWallpaperFile(file);
  if (!validated.ok) {
    return c.json({ error: validated.error }, 400);
  }

  const key = `gacha-digital/${Date.now()}-${generateRandomHex(12)}.${validated.extension}`;
  await c.env.MEDIA_BUCKET.put(key, validated.bytes, {
    httpMetadata: { contentType: validated.mimeType },
  });

  return c.json({ fileKey: key, filename: file.name }, 201);
});

// CRUD ของรางวัลในตู้สุ่ม
gachaRoutes.post('/api/admin/gacha/prizes', async (c) => {
  const auth = await requireAdmin(c, true);
  if ('response' in auth) return auth.response;

  await ensureGachaInitialized(c.env.DB);
  const body = await c.req
    .json<Record<string, unknown>>()
    .catch(() => ({}) as Record<string, unknown>);

  const name = String(body.name || '').trim().slice(0, 140);
  if (!name) return c.json({ error: 'กรุณากรอกชื่อของรางวัล' }, 400);

  const rawTier = String(body.tier || 'n').toLowerCase();
  const tier: GachaTier = rawTier === 'ssr' || rawTier === 'r' ? rawTier : 'n';
  const description = String(body.description || '').trim().slice(0, 500);

  const rawImageUrl = String(body.image_url || '').trim();
  const imageUrl = rawImageUrl ? sanitizeMediaUrl(rawImageUrl) : '';
  if (rawImageUrl && !imageUrl) {
    return c.json({ error: 'ลิงก์รูปภาพไม่ถูกต้อง' }, 400);
  }

  const rewardType: GachaRewardType = body.reward_type === 'digital' ? 'digital' : 'physical';
  const digitalFileKey =
    rewardType === 'digital' ? sanitizeGachaDigitalKey(body.digital_file_key) : null;
  const digitalFilename =
    rewardType === 'digital' && body.digital_filename
      ? String(body.digital_filename).trim().slice(0, 140)
      : null;

  const weight = Math.max(1, Math.min(10000, Math.floor(Number(body.weight) || 100)));
  const stock =
    body.stock === null || body.stock === undefined || body.stock === ''
      ? null
      : Math.max(0, Math.floor(Number(body.stock) || 0));
  const sortOrder = Math.floor(Number(body.sort_order) || 0);
  const isActive = body.is_active === false ? 0 : 1;
  const isDemo = body.is_demo ? 1 : 0;

  const res = await c.env.DB.prepare(
    `INSERT INTO gacha_prizes (
      tier, name, description, image_url, reward_type,
      digital_file_key, digital_filename, weight, stock, sort_order, is_active, is_demo
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(
      tier,
      name,
      description,
      imageUrl || '',
      rewardType,
      digitalFileKey,
      digitalFilename,
      weight,
      stock,
      sortOrder,
      isActive,
      isDemo
    )
    .run();

  return c.json({ id: Number(res.meta.last_row_id) }, 201);
});

gachaRoutes.put('/api/admin/gacha/prizes/:id', async (c) => {
  const auth = await requireAdmin(c, true);
  if ('response' in auth) return auth.response;

  await ensureGachaInitialized(c.env.DB);
  const id = parsePositiveIntId(c.req.param('id'));
  if (!id) return c.json({ error: 'รหัสของรางวัลไม่ถูกต้อง' }, 400);

  const existing = await c.env.DB.prepare('SELECT * FROM gacha_prizes WHERE id = ?')
    .bind(id)
    .first<GachaPrizeDbRow>();
  if (!existing) return c.json({ error: 'ไม่พบของรางวัลที่ต้องการแก้ไข' }, 404);

  const body = await c.req
    .json<Record<string, unknown>>()
    .catch(() => ({}) as Record<string, unknown>);
  const name = String(body.name || '').trim().slice(0, 140);
  if (!name) return c.json({ error: 'กรุณากรอกชื่อของรางวัล' }, 400);

  const rawTier = String(body.tier || existing.tier).toLowerCase();
  const tier: GachaTier = rawTier === 'ssr' || rawTier === 'r' ? rawTier : 'n';
  const description = String(body.description ?? existing.description ?? '').trim().slice(0, 500);

  const rawImageUrl =
    body.image_url !== undefined ? String(body.image_url || '').trim() : existing.image_url;
  const imageUrl = rawImageUrl ? sanitizeMediaUrl(rawImageUrl) : '';
  if (rawImageUrl && !imageUrl) {
    return c.json({ error: 'ลิงก์รูปภาพไม่ถูกต้อง' }, 400);
  }

  const rewardType: GachaRewardType = body.reward_type === 'digital' ? 'digital' : 'physical';
  let digitalFileKey: string | null = null;
  let digitalFilename: string | null = null;

  if (rewardType === 'digital') {
    if (body.digital_file_key !== undefined) {
      digitalFileKey = body.digital_file_key
        ? sanitizeGachaDigitalKey(body.digital_file_key)
        : null;
    } else {
      digitalFileKey = existing.digital_file_key;
    }
    digitalFilename =
      body.digital_filename !== undefined
        ? body.digital_filename
          ? String(body.digital_filename).trim().slice(0, 140)
          : null
        : existing.digital_filename;
  }

  const weight = Math.max(1, Math.min(10000, Math.floor(Number(body.weight ?? existing.weight) || 100)));
  const stock =
    body.stock === null || body.stock === ''
      ? null
      : body.stock === undefined
        ? existing.stock
        : Math.max(0, Math.floor(Number(body.stock) || 0));
  const sortOrder = Math.floor(Number(body.sort_order ?? existing.sort_order) || 0);
  const isActive = body.is_active === undefined ? existing.is_active : body.is_active ? 1 : 0;
  const isDemo = body.is_demo === undefined ? existing.is_demo : body.is_demo ? 1 : 0;

  await c.env.DB.prepare(
    `UPDATE gacha_prizes SET
      tier = ?, name = ?, description = ?, image_url = ?, reward_type = ?,
      digital_file_key = ?, digital_filename = ?, weight = ?, stock = ?,
      sort_order = ?, is_active = ?, is_demo = ?, updated_at = datetime('now')
     WHERE id = ?`
  )
    .bind(
      tier,
      name,
      description,
      imageUrl || '',
      rewardType,
      digitalFileKey,
      digitalFilename,
      weight,
      stock,
      sortOrder,
      isActive,
      isDemo,
      id
    )
    .run();

  return c.json({ ok: true });
});

gachaRoutes.delete('/api/admin/gacha/prizes/:id', async (c) => {
  const auth = await requireAdmin(c, true);
  if ('response' in auth) return auth.response;

  await ensureGachaInitialized(c.env.DB);
  const id = parsePositiveIntId(c.req.param('id'));
  if (!id) return c.json({ error: 'รหัสของรางวัลไม่ถูกต้อง' }, 400);

  await c.env.DB.prepare('DELETE FROM gacha_prizes WHERE id = ?').bind(id).run();
  return c.json({ ok: true });
});

gachaRoutes.post('/api/admin/gacha/prizes/restore-defaults', async (c) => {
  const auth = await requireAdmin(c, true);
  if ('response' in auth) return auth.response;

  await ensureGachaInitialized(c.env.DB);
  const added = await seedDefaultGachaPrizes(c.env.DB);
  return c.json({ ok: true, added });
});

gachaRoutes.post('/api/admin/gacha/prizes/reorder', async (c) => {
  const auth = await requireAdmin(c, true);
  if ('response' in auth) return auth.response;

  await ensureGachaInitialized(c.env.DB);
  const body = await c.req
    .json<{ ids?: number[] }>()
    .catch(() => ({ ids: [] as number[] }));

  const ids = Array.isArray(body.ids)
    ? body.ids.map((n) => Number(n)).filter((n) => Number.isInteger(n) && n > 0).slice(0, 300)
    : [];
  if (ids.length === 0) return c.json({ error: 'ไม่พบลำดับรายการที่ต้องการบันทึก' }, 400);

  const stmts = ids.map((id, idx) =>
    c.env.DB.prepare(
      "UPDATE gacha_prizes SET sort_order = ?, updated_at = datetime('now') WHERE id = ?"
    ).bind(idx + 1, id)
  );
  await c.env.DB.batch(stmts);
  return c.json({ ok: true });
});
