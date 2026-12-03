import type { GachaTier } from '@/types';

const TIER_ORDER: GachaTier[] = ['ssr', 'r', 'n'];

const DEFAULT_TIER_COLORS: Record<GachaTier, string> = {
  ssr: '#d8c183',
  r: '#d9a3bb',
  n: '#9fb4c9',
};

export interface GraveyardSceneItem {
  tier: GachaTier;
}

export interface GraveyardSceneOptions {
  tierColors?: Partial<Record<GachaTier, string>>;
  captions?: {
    shaking: string;
    rising: string;
    ssr: string;
    r: string;
    n: string;
  };
  onCaptionChange?: (caption: string) => void;
}

interface GraveDef {
  x: number;
  y: number;
  s: number;
  rel: number;
  type: number;
}

interface CrackDef {
  a: number;
  l: number;
  side: -1 | 1;
}

interface SpiritDef {
  tier: GachaTier;
  col: string;
  grave: number;
  t0: number;
  dur: number;
  ph: number;
  trail: Array<{ x: number; y: number }>;
  yT: number;
  dx: number;
  amp: number;
  cracks: CrackDef[];
}

interface RingDef {
  g: number;
  t0: number;
  col: string;
  max: number;
}

interface EmberParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  l: number;
  m: number;
  col: string;
  sz: number;
}

function hexToRgba(hexColor: string, alpha: number): string {
  const clean = (hexColor || '#9fb4c9').replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((ch) => ch + ch)
          .join('')
      : clean.slice(0, 6);
  const v = parseInt(full, 16);
  if (Number.isNaN(v)) return `rgba(159,180,201,${alpha})`;
  return `rgba(${(v >> 16) & 255},${(v >> 8) & 255},${v & 255},${alpha})`;
}

function clamp(x: number, a: number, b: number): number {
  return x < a ? a : x > b ? b : x;
}

function easeOut(x: number): number {
  const u = clamp(x, 0, 1);
  return 1 - Math.pow(1 - u, 3);
}

function easeIn(x: number): number {
  const u = clamp(x, 0, 1);
  return u * u * u;
}

function sstep(a: number, b: number, x: number): number {
  const u = clamp((x - a) / (b - a), 0, 1);
  return u * u * (3 - 2 * u);
}

function lcg(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

/**
 * ฉากอนิเมชั่นสุสานเต็มจอ (Canvas 2D) อ้างอิง xevie-gacha-handoff/reference/gacha-reference.html
 * - วาดฉากหลังและหลุมศพลง offscreen canvas ครั้งเดียวแล้ว drawImage ทุกเฟรม
 * - วิญญาณลอยขึ้นจากหลุมศพตามระดับความหายาก (N -> R -> SSR) พร้อมหมอก แสงแตกพื้น วงคลื่น และแฟลชสีระดับสูงสุด
 * - รองรับ resize, จำกัดอนุภาคบนจอมือถือ และหยุด/เดินเวลาต่อเมื่อสลับแท็บ (visibilitychange)
 */
export function runGraveyardScene(
  cv: HTMLCanvasElement,
  results: GraveyardSceneItem[],
  options: GraveyardSceneOptions,
  done: () => void
): { skip: () => void; destroy: () => void } {
  const ctx = cv.getContext('2d');
  if (!ctx || results.length === 0) {
    done();
    return { skip: () => {}, destroy: () => {} };
  }
  const mainCtx: CanvasRenderingContext2D = ctx;

  const TC: Record<GachaTier, string> = {
    ssr: options.tierColors?.ssr || DEFAULT_TIER_COLORS.ssr,
    r: options.tierColors?.r || DEFAULT_TIER_COLORS.r,
    n: options.tierColors?.n || DEFAULT_TIER_COLORS.n,
  };

  const captions = {
    shaking: options.captions?.shaking || 'ดินตรงนั้น… กำลังสั่น',
    rising: options.captions?.rising || 'มีบางสิ่งลอยขึ้นมาจากหลุม…',
    ssr: options.captions?.ssr || 'ดวงนี้… สว่างเหลือเกิน',
    r: options.captions?.r || 'เธอหยิบของฝากมาให้…',
    n: options.captions?.n || 'เหลือแค่เศษความทรงจำ…',
  };

  let W = 0;
  let H = 0;
  let dpr = 1;
  const bg = document.createElement('canvas');
  const gl = document.createElement('canvas');
  const n = results.length;

  let graves: GraveDef[] = [];
  let spirits: SpiritDef[] = [];
  const parts: EmberParticle[] = [];
  let rings: RingDef[] = [];

  let T0 = 0;
  let raf = 0;
  let ended = false;
  let destroyed = false;
  let lastCap = '';
  let lastNow = 0;
  let hiddenSince = 0;
  let best: GachaTier = 'n';

  for (const r of results) {
    if (TIER_ORDER.indexOf(r.tier) < TIER_ORDER.indexOf(best)) {
      best = r.tier;
    }
  }

  const rise = n === 1 ? 2300 : 1800;
  const gap = n === 1 ? 0 : 260;
  const s0 = n === 1 ? 900 : 700;
  const TF = s0 + (n - 1) * gap + rise + (n === 1 ? 300 : 200);
  const TE = TF + (n === 1 ? 800 : 900);

  function layout() {
    graves = [];
    const s = clamp(Math.min(W / 1100, H / 800), 0.55, 1.25);
    const add = (xf: number, yf: number, rel: number, type: number) => {
      graves.push({ x: xf * W, y: yf * H, s: s * rel, rel, type });
    };
    if (n === 1) {
      add(0.14, 0.7, 0.55, 1);
      add(0.34, 0.69, 0.6, 0);
      add(0.66, 0.69, 0.6, 3);
      add(0.86, 0.7, 0.55, 2);
      add(0.2, 0.9, 0.95, 2);
      add(0.8, 0.9, 0.95, 0);
      add(0.5, 0.84, 1.5, 0);
    } else {
      [0.2, 0.5, 0.8].forEach((x, i) => add(x, 0.67, 0.6, i % 4));
      [0.08, 0.34, 0.66, 0.92].forEach((x, i) => add(x, 0.77, 0.85, (i + 1) % 4));
      [0.2, 0.5, 0.8].forEach((x, i) => add(x, 0.89, 1.15, (i + 2) % 4));
    }
  }

  function buildSpirits() {
    spirits = [];
    rings = [];
    const rnd = lcg(7);
    const order = results
      .map((_, i) => i)
      .sort((a, b) => TIER_ORDER.indexOf(results[b].tier) - TIER_ORDER.indexOf(results[a].tier));
    const perm = [1, 6, 4, 9, 2, 7, 0, 5, 8, 3];

    order.forEach((idx, k) => {
      const tier = results[idx].tier;
      const gi = n === 1 ? 6 : perm[k % perm.length];
      const t0 = s0 + k * gap;
      const cracks: CrackDef[] = [];
      for (let c = 0; c < 6; c++) {
        cracks.push({
          a: -Math.PI * (0.1 + 0.8 * rnd()),
          l: 0.5 + rnd() * 0.9,
          side: rnd() < 0.5 ? -1 : 1,
        });
      }
      spirits.push({
        tier,
        col: TC[tier],
        grave: gi,
        t0,
        dur: rise,
        ph: rnd() * 6.28,
        trail: [],
        yT: n === 1 ? 0.34 : 0.14 + rnd() * 0.3,
        dx: n === 1 ? 0 : (rnd() - 0.5) * 120,
        amp: n === 1 ? 26 : 14 + rnd() * 16,
        cracks,
      });

      if (tier === 'ssr') {
        for (let q = 0; q < 3; q++) {
          rings.push({ g: gi, t0: t0 + 100 + q * 380, col: TC.ssr, max: 360 });
        }
      } else if (tier === 'r') {
        rings.push({ g: gi, t0: t0 + 150, col: TC.r, max: 200 });
      }
    });
  }

  function drawGrave(c: CanvasRenderingContext2D, g: GraveDef) {
    const s = g.s;
    const x = g.x;
    const y = g.y;
    const w = 44 * s;
    const h = 96 * s;
    const lw = Math.max(0.8, 1.2 * s);

    c.fillStyle = '#0a0810';
    c.beginPath();
    c.ellipse(x, y, 74 * s, 14 * s, 0, 0, 6.2832);
    c.fill();

    c.fillStyle = '#130f1b';
    c.beginPath();
    c.ellipse(x, y - 2 * s, 58 * s, 9 * s, 0, 0, 6.2832);
    c.fill();

    const gr = c.createLinearGradient(0, y - h, 0, y);
    gr.addColorStop(0, '#2c2640');
    gr.addColorStop(1, '#110d18');
    c.fillStyle = gr;
    c.strokeStyle = 'rgba(159,180,201,.3)';
    c.lineWidth = lw;

    c.beginPath();
    if (g.type === 0) {
      c.moveTo(x - w, y - 4 * s);
      c.lineTo(x - w, y - h + w);
      c.arc(x, y - h + w, w, Math.PI, 0);
      c.lineTo(x + w, y - 4 * s);
    } else if (g.type === 1) {
      const a = 14 * s;
      const hy = y - h * 0.7;
      const pts: Array<[number, number]> = [
        [x - a, y - 4 * s],
        [x - a, hy],
        [x - w * 0.95, hy],
        [x - w * 0.95, hy - 2 * a],
        [x - a, hy - 2 * a],
        [x - a, y - h * 1.15],
        [x + a, y - h * 1.15],
        [x + a, hy - 2 * a],
        [x + w * 0.95, hy - 2 * a],
        [x + w * 0.95, hy],
        [x + a, hy],
        [x + a, y - 4 * s],
      ];
      c.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
    } else if (g.type === 2) {
      c.moveTo(x - w, y - 4 * s);
      c.lineTo(x - w, y - h * 0.8);
      c.lineTo(x - w * 0.6, y - h * 0.95);
      c.lineTo(x + w * 0.6, y - h * 0.95);
      c.lineTo(x + w, y - h * 0.8);
      c.lineTo(x + w, y - 4 * s);
    } else {
      c.moveTo(x - w * 0.85, y - 4 * s);
      c.lineTo(x - w * 0.85, y - h * 0.6);
      c.quadraticCurveTo(x - w * 0.85, y - h * 0.9, x, y - h * 1.1);
      c.quadraticCurveTo(x + w * 0.85, y - h * 0.9, x + w * 0.85, y - h * 0.6);
      c.lineTo(x + w * 0.85, y - 4 * s);
    }
    c.closePath();
    c.fill();
    c.stroke();

    c.strokeStyle = 'rgba(159,180,201,.22)';
    c.lineWidth = lw;
    if (g.type !== 1) {
      c.beginPath();
      c.moveTo(x, y - h * 0.74);
      c.lineTo(x, y - h * 0.5);
      c.moveTo(x - 8 * s, y - h * 0.66);
      c.lineTo(x + 8 * s, y - h * 0.66);
      c.stroke();
    }
    c.beginPath();
    c.moveTo(x + w * 0.35, y - h * 0.3);
    c.lineTo(x + w * 0.2, y - h * 0.18);
    c.lineTo(x + w * 0.28, y - h * 0.08);
    c.stroke();

    c.strokeStyle = 'rgba(40,52,60,.9)';
    c.lineWidth = lw;
    for (let k = -5; k <= 5; k++) {
      const gx = x + k * 11 * s;
      c.beginPath();
      c.moveTo(gx, y + 2 * s);
      c.lineTo(gx + (k % 2 ? 4 : -4) * s, y - 11 * s);
      c.stroke();
    }
  }

  function tree(
    c: CanvasRenderingContext2D,
    x: number,
    y: number,
    len: number,
    ang: number,
    d: number,
    rnd: () => number
  ) {
    if (d <= 0 || len < 4) return;
    const nx = x + Math.cos(ang) * len;
    const ny = y + Math.sin(ang) * len;
    c.lineWidth = d * 1.5;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(nx, ny);
    c.stroke();
    const k = 2 + (rnd() < 0.4 ? 1 : 0);
    for (let i = 0; i < k; i++) {
      tree(c, nx, ny, len * (0.66 + rnd() * 0.14), ang + (rnd() - 0.5) * 1.3, d - 1, rnd);
    }
  }

  function ridge(
    c: CanvasRenderingContext2D,
    y0: number,
    amp: number,
    col: string,
    seed: number
  ) {
    const r = lcg(seed);
    const p1 = r() * 6;
    const p2 = r() * 6;
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(0, H);
    for (let x = 0; x <= W; x += 12) {
      c.lineTo(x, y0 + Math.sin(x * 0.006 + p1) * amp + Math.sin(x * 0.017 + p2) * amp * 0.4);
    }
    c.lineTo(W, H);
    c.closePath();
    c.fill();
  }

  function buildBg() {
    bg.width = W * dpr;
    bg.height = H * dpr;
    const c = bg.getContext('2d');
    if (!c) return;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);

    const sky = c.createLinearGradient(0, 0, 0, H * 0.66);
    sky.addColorStop(0, '#02030a');
    sky.addColorStop(0.6, '#0a0e1c');
    sky.addColorStop(1, '#1b1428');
    c.fillStyle = sky;
    c.fillRect(0, 0, W, H);

    const rnd = lcg(3);
    for (let i = 0; i < 90; i++) {
      c.fillStyle = `rgba(236,228,218,${0.15 + rnd() * 0.5})`;
      const sz = rnd() < 0.1 ? 1.8 : 1;
      c.fillRect(rnd() * W, rnd() * H * 0.55, sz, sz);
    }

    const mx = W * 0.78;
    const my = H * 0.2;
    const mr = Math.min(W, H) * 0.06;
    const halo = c.createRadialGradient(mx, my, mr * 0.5, mx, my, mr * 7);
    halo.addColorStop(0, 'rgba(200,215,255,.32)');
    halo.addColorStop(1, 'rgba(200,215,255,0)');
    c.fillStyle = halo;
    c.fillRect(0, 0, W, H);

    const md = c.createRadialGradient(mx - mr * 0.3, my - mr * 0.3, mr * 0.2, mx, my, mr);
    md.addColorStop(0, '#f4f7ff');
    md.addColorStop(1, '#b9c6dc');
    c.fillStyle = md;
    c.beginPath();
    c.arc(mx, my, mr, 0, 6.2832);
    c.fill();

    c.fillStyle = 'rgba(80,95,125,.18)';
    const craters: Array<[number, number, number]> = [
      [-0.3, -0.2, 0.22],
      [0.25, 0.15, 0.3],
      [-0.1, 0.4, 0.16],
    ];
    for (const m of craters) {
      c.beginPath();
      c.arc(mx + m[0] * mr, my + m[1] * mr, m[2] * mr, 0, 6.2832);
      c.fill();
    }

    ridge(c, H * 0.58, H * 0.035, '#0b0c18', 11);
    ridge(c, H * 0.62, H * 0.03, '#0a0912', 23);

    c.strokeStyle = '#06050b';
    c.lineCap = 'round';
    const tr = lcg(5);
    tree(c, W * 0.05, H * 0.74, H * 0.13, -Math.PI / 2 + 0.1, 6, tr);
    tree(c, W * 0.94, H * 0.72, H * 0.15, -Math.PI / 2 - 0.12, 6, tr);
    tree(c, W * 0.3, H * 0.66, H * 0.06, -Math.PI / 2, 5, tr);

    const gd = c.createLinearGradient(0, H * 0.62, 0, H);
    gd.addColorStop(0, '#0d0a14');
    gd.addColorStop(1, '#040308');
    c.fillStyle = gd;
    c.fillRect(0, H * 0.64, W, H);
  }

  function buildGraves() {
    gl.width = W * dpr;
    gl.height = H * dpr;
    const c = gl.getContext('2d');
    if (!c) return;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    graves
      .slice()
      .sort((a, b) => a.y - b.y)
      .forEach((g) => drawGrave(c, g));
  }

  function size() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = Math.max(1, window.innerWidth);
    H = Math.max(1, window.innerHeight);
    cv.width = W * dpr;
    cv.height = H * dpr;
    layout();
    buildBg();
    buildGraves();
  }

  function fog(t: number, front: boolean) {
    const defs: Array<[number, number, number, number, number]> = front
      ? [
          [0.0, 0.86, 520, 0.12, 30],
          [0.5, 0.95, 640, 0.1, 22],
        ]
      : [
          [0.2, 0.7, 560, 0.12, 18],
          [0.7, 0.64, 620, 0.1, 26],
          [0.4, 0.78, 500, 0.1, 14],
        ];
    defs.forEach((d, i) => {
      const r = d[2] * (H / 800);
      const span = W + r * 2;
      const x = (((d[0] * W + t * d[4] * 0.02 * (i % 2 ? -1 : 1)) % span) + span) % span - r;
      mainCtx.save();
      mainCtx.translate(x, d[1] * H);
      mainCtx.scale(1, 0.3);
      const g = mainCtx.createRadialGradient(0, 0, 0, 0, 0, r);
      g.addColorStop(0, `rgba(170,190,215,${d[3]})`);
      g.addColorStop(1, 'rgba(170,190,215,0)');
      mainCtx.fillStyle = g;
      mainCtx.beginPath();
      mainCtx.arc(0, 0, r, 0, 6.2832);
      mainCtx.fill();
      mainCtx.restore();
    });
  }

  function glows(t: number) {
    mainCtx.globalCompositeOperation = 'lighter';
    for (const sp of spirits) {
      const g = graves[sp.grave];
      if (!g) continue;
      const a =
        sstep(sp.t0 - 600, sp.t0, t) * (1 - 0.65 * sstep(sp.t0 + sp.dur * 0.5, sp.t0 + sp.dur, t));
      if (a <= 0.01) continue;
      const R = 100 * g.s;
      mainCtx.save();
      mainCtx.translate(g.x, g.y);
      mainCtx.scale(1, 0.32);
      const rg = mainCtx.createRadialGradient(0, 0, 0, 0, 0, R * 1.3);
      rg.addColorStop(0, hexToRgba(sp.col, 0.85 * a));
      rg.addColorStop(1, hexToRgba(sp.col, 0));
      mainCtx.fillStyle = rg;
      mainCtx.beginPath();
      mainCtx.arc(0, 0, R * 1.3, 0, 6.2832);
      mainCtx.fill();
      mainCtx.restore();

      mainCtx.strokeStyle = hexToRgba(sp.col, 0.8 * a);
      mainCtx.lineWidth = Math.max(1, 1.6 * g.s);
      for (const c of sp.cracks) {
        mainCtx.beginPath();
        mainCtx.moveTo(g.x, g.y);
        mainCtx.lineTo(
          g.x + c.side * Math.abs(Math.cos(c.a)) * 80 * c.l * g.s,
          g.y + 3 * g.s + Math.abs(Math.sin(c.a)) * 12 * c.l * g.s
        );
        mainCtx.stroke();
      }

      const u = clamp((t - sp.t0) / sp.dur, 0, 1);
      if (u > 0 && u < 1) {
        const col = mainCtx.createLinearGradient(0, g.y - 360 * g.s, 0, g.y);
        col.addColorStop(0, hexToRgba(sp.col, 0));
        col.addColorStop(1, hexToRgba(sp.col, 0.09 * (1 - u)));
        mainCtx.fillStyle = col;
        for (let pk = 0; pk < 5; pk++) {
          const pw = 50 * g.s * (1 - pk * 0.18);
          mainCtx.fillRect(g.x - pw, g.y - 360 * g.s, pw * 2, 360 * g.s);
        }
      }
    }
    mainCtx.globalCompositeOperation = 'source-over';
  }

  function embers(t: number, dt: number) {
    const maxParticles = W <= 640 ? 130 : 260;
    for (const sp of spirits) {
      if (t > sp.t0 - 300 && t < sp.t0 + sp.dur && parts.length < maxParticles) {
        const g = graves[sp.grave];
        if (!g) continue;
        const k = sp.tier === 'ssr' ? (W <= 640 ? 2 : 3) : 1;
        for (let i = 0; i < k; i++) {
          parts.push({
            x: g.x + (Math.random() - 0.5) * 70 * g.s,
            y: g.y - 2,
            vx: (Math.random() - 0.5) * 0.04,
            vy: -(0.03 + Math.random() * 0.08),
            l: 0,
            m: 1200 + Math.random() * 1000,
            col: sp.col,
            sz: 1 + Math.random() * 1.8,
          });
        }
      }
    }
    mainCtx.globalCompositeOperation = 'lighter';
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.l += dt;
      p.x += p.vx * dt + Math.sin(p.l * 0.004 + i) * 0.15;
      p.y += p.vy * dt;
      if (p.l >= p.m) {
        parts.splice(i, 1);
        continue;
      }
      mainCtx.fillStyle = hexToRgba(p.col, (1 - p.l / p.m) * 0.85);
      mainCtx.beginPath();
      mainCtx.arc(p.x, p.y, p.sz, 0, 6.2832);
      mainCtx.fill();
    }
    mainCtx.globalCompositeOperation = 'source-over';
  }

  function drawRings(t: number) {
    mainCtx.globalCompositeOperation = 'lighter';
    for (const r of rings) {
      const u = (t - r.t0) / 1300;
      if (u < 0 || u > 1) continue;
      const g = graves[r.g];
      if (!g) continue;
      const rx = 20 + r.max * g.s * easeOut(u);
      mainCtx.strokeStyle = hexToRgba(r.col, 0.8 * (1 - u));
      mainCtx.lineWidth = 2.2;
      mainCtx.beginPath();
      mainCtx.ellipse(g.x, g.y, rx, rx * 0.3, 0, 0, 6.2832);
      mainCtx.stroke();
    }
    mainCtx.globalCompositeOperation = 'source-over';
  }

  function star(x: number, y: number, r: number, a: number, col: string) {
    mainCtx.fillStyle = hexToRgba(col, a);
    mainCtx.beginPath();
    mainCtx.moveTo(x, y - r);
    mainCtx.quadraticCurveTo(x, y, x + r, y);
    mainCtx.quadraticCurveTo(x, y, x, y + r);
    mainCtx.quadraticCurveTo(x, y, x - r, y);
    mainCtx.quadraticCurveTo(x, y, x, y - r);
    mainCtx.fill();
  }

  function ghost(
    sp: SpiritDef,
    x: number,
    y: number,
    r: number,
    tilt: number,
    t: number,
    alpha: number
  ) {
    const col = sp.col;
    const L = r * 2.5;
    mainCtx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < sp.trail.length; i++) {
      const q = sp.trail[i];
      const f = (i + 1) / sp.trail.length;
      mainCtx.fillStyle = hexToRgba(col, 0.16 * f * alpha);
      mainCtx.beginPath();
      mainCtx.arc(q.x, q.y + r * 0.6, r * 0.55 * f, 0, 6.2832);
      mainCtx.fill();
    }

    mainCtx.save();
    mainCtx.translate(x, y);
    mainCtx.rotate(tilt);

    const auraRadius = r * (sp.tier === 'ssr' ? 4.2 : 2.8);
    const aura = mainCtx.createRadialGradient(0, r * 0.5, r * 0.2, 0, r * 0.5, auraRadius);
    aura.addColorStop(0, hexToRgba(col, 0.6 * alpha));
    aura.addColorStop(1, hexToRgba(col, 0));
    mainCtx.fillStyle = aura;
    mainCtx.beginPath();
    mainCtx.arc(0, r * 0.5, auraRadius, 0, 6.2832);
    mainCtx.fill();

    if (sp.tier === 'ssr') {
      mainCtx.save();
      mainCtx.rotate(t * 0.0007);
      for (let k = 0; k < 8; k++) {
        mainCtx.rotate(Math.PI / 4);
        mainCtx.fillStyle = hexToRgba(col, 0.13 * alpha);
        mainCtx.beginPath();
        mainCtx.moveTo(-r * 0.12, 0);
        mainCtx.lineTo(0, -r * 5.5);
        mainCtx.lineTo(r * 0.12, 0);
        mainCtx.fill();
      }
      mainCtx.restore();

      for (let s = 0; s < 6; s++) {
        const an = t * 0.0012 + s * 1.047;
        const rr = r * (1.9 + 0.3 * Math.sin(t * 0.003 + s));
        star(
          Math.cos(an) * rr,
          r * 0.6 + Math.sin(an) * rr * 0.7,
          r * 0.16 * (1 + Math.sin(t * 0.008 + s * 2) * 0.5),
          0.85 * alpha,
          '#fff4cf'
        );
      }
    }

    mainCtx.globalCompositeOperation = 'source-over';
    const ph = t * 0.006 + sp.ph;
    mainCtx.beginPath();
    mainCtx.moveTo(-r, 0);
    mainCtx.arc(0, 0, r, Math.PI, 0);
    mainCtx.lineTo(r, L * 0.7);
    for (let j = 0; j < 4; j++) {
      const x1 = r - (j + 0.5) * r * 0.5;
      const x2 = r - (j + 1) * r * 0.5;
      mainCtx.quadraticCurveTo(
        x1,
        L + Math.sin(ph + j * 1.7) * r * 0.35,
        x2,
        L * 0.78 + Math.sin(ph + j * 1.3) * r * 0.18
      );
    }
    mainCtx.lineTo(-r, L * 0.7);
    mainCtx.closePath();

    const bd = mainCtx.createLinearGradient(0, -r, 0, L);
    bd.addColorStop(0, `rgba(255,255,255,${0.97 * alpha})`);
    bd.addColorStop(0.45, hexToRgba(col, 0.78 * alpha));
    bd.addColorStop(1, hexToRgba(col, 0));
    mainCtx.fillStyle = bd;
    mainCtx.fill();

    // หน้าโหวงเศร้า (ตาและปากสีดำหม่น)
    mainCtx.fillStyle = `rgba(8,6,14,${0.88 * alpha})`;
    mainCtx.beginPath();
    mainCtx.ellipse(-r * 0.36, r * 0.12, r * 0.14, r * 0.24, 0, 0, 6.2832);
    mainCtx.fill();
    mainCtx.beginPath();
    mainCtx.ellipse(r * 0.36, r * 0.12, r * 0.14, r * 0.24, 0, 0, 6.2832);
    mainCtx.fill();
    mainCtx.beginPath();
    mainCtx.ellipse(0, r * 0.58, r * 0.12, r * 0.2, 0, 0, 6.2832);
    mainCtx.fill();

    mainCtx.restore();
    mainCtx.globalCompositeOperation = 'source-over';
  }

  function spirit(sp: SpiritDef, t: number) {
    const g = graves[sp.grave];
    if (!g || t < sp.t0 - 50) return;
    const u = clamp((t - sp.t0) / sp.dur, 0, 1);
    const e = easeOut(u);
    const baseSizeMap: Record<GachaTier, number> = { n: 20, r: 24, ssr: 33 };
    const base = baseSizeMap[sp.tier] * (n === 1 ? 1.9 : 1) * (0.8 + 0.2 * g.rel);
    const y0 = g.y + base * 2.2;
    const yT = sp.yT * H;
    let y = y0 + (yT - y0) * e;
    let x = g.x + sp.dx * e + Math.sin(t * 0.002 + sp.ph) * sp.amp * e;
    const tilt = Math.sin(t * 0.0023 + sp.ph) * 0.12;
    let r = base;
    const a = sstep(0, 0.14, u) * (u >= 1 ? 0.92 + 0.08 * Math.sin(t * 0.01 + sp.ph) : 1);

    const f = clamp((t - TF) / (TE - TF), 0, 1);
    if (f > 0) {
      const fe = easeIn(f);
      x += (W / 2 - x) * fe;
      y += (H * 0.42 - y) * fe;
      r *= 1 + fe * (n === 1 ? 3.2 : 1.4);
    }

    sp.trail.push({ x, y });
    if (sp.trail.length > 14) sp.trail.shift();

    mainCtx.save();
    if (u < 0.35 && f === 0) {
      mainCtx.beginPath();
      mainCtx.rect(0, 0, W, g.y + 3);
      mainCtx.clip();
    }
    ghost(sp, x, y, r, tilt, t, a);
    mainCtx.restore();
  }

  function updateCaption(t: number) {
    const nextCap = t < s0 ? captions.shaking : t < TF ? captions.rising : captions[best];
    if (nextCap !== lastCap) {
      lastCap = nextCap;
      options.onCaptionChange?.(nextCap);
    }
  }

  function frame(now: number) {
    if (ended || destroyed) return;
    if (document.hidden) return;
    if (!T0) {
      T0 = now;
      lastNow = now;
    }
    const t = now - T0;
    const dt = Math.min(50, Math.max(0, now - lastNow));
    lastNow = now;

    if (t >= TE) {
      finish();
      return;
    }

    mainCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    mainCtx.globalAlpha = 1;
    mainCtx.globalCompositeOperation = 'source-over';
    mainCtx.clearRect(0, 0, W, H);

    let sh = 0;
    for (const sp of spirits) {
      if (sp.tier === 'ssr' && t > sp.t0 - 100 && t < sp.t0 + 800) {
        sh = 3;
        break;
      }
    }

    mainCtx.save();
    if (sh) {
      mainCtx.translate((Math.random() - 0.5) * sh, (Math.random() - 0.5) * sh);
    }
    mainCtx.drawImage(bg, 0, 0, W, H);
    fog(t, false);
    mainCtx.drawImage(gl, 0, 0, W, H);
    glows(t);
    embers(t, dt);
    drawRings(t);
    for (const sp of spirits) {
      spirit(sp, t);
    }
    fog(t, true);
    mainCtx.restore();

    const vg = mainCtx.createRadialGradient(
      W / 2,
      H * 0.45,
      Math.min(W, H) * 0.3,
      W / 2,
      H * 0.45,
      Math.max(W, H) * 0.75
    );
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,.72)');
    mainCtx.fillStyle = vg;
    mainCtx.fillRect(0, 0, W, H);

    const f = clamp((t - TF) / (TE - TF), 0, 1);
    const A = sstep(0.5, 1, f);
    if (A > 0) {
      const fl = mainCtx.createRadialGradient(
        W / 2,
        H * 0.42,
        0,
        W / 2,
        H * 0.42,
        Math.max(W, H) * 0.8
      );
      fl.addColorStop(0, `rgba(255,255,255,${A})`);
      fl.addColorStop(0.4, hexToRgba(TC[best], A));
      fl.addColorStop(1, hexToRgba(TC[best], A * 0.8));
      mainCtx.fillStyle = fl;
      mainCtx.fillRect(0, 0, W, H);
    }

    updateCaption(t);
    raf = requestAnimationFrame(frame);
  }

  function handleVisibilityChange() {
    if (ended || destroyed) return;
    if (document.hidden) {
      if (!hiddenSince) {
        hiddenSince = performance.now();
        cancelAnimationFrame(raf);
      }
    } else if (hiddenSince) {
      const now = performance.now();
      const pausedMs = Math.max(0, now - hiddenSince);
      hiddenSince = 0;
      if (T0) T0 += pausedMs;
      lastNow = now;
      raf = requestAnimationFrame(frame);
    }
  }

  function cleanupListeners() {
    cancelAnimationFrame(raf);
    window.removeEventListener('resize', size);
    document.removeEventListener('visibilitychange', handleVisibilityChange);
  }

  function finish() {
    if (ended) return;
    ended = true;
    cleanupListeners();
    if (!destroyed) {
      done();
    }
  }

  function destroy() {
    destroyed = true;
    ended = true;
    cleanupListeners();
  }

  size();
  buildSpirits();
  window.addEventListener('resize', size);
  document.addEventListener('visibilitychange', handleVisibilityChange);
  raf = requestAnimationFrame(frame);

  return { skip: finish, destroy };
}
