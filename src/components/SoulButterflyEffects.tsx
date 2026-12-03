import React, { useEffect, useId, useRef } from 'react';

/* ==========================================================================
   ผีเสื้อเรืองแสงกระพริบปีกสไตล์ Suichou + ลูกไฟดวงวิญญาณ (Hitodama / Soul Fireballs)
   สำหรับพื้นหลังบรรยากาศทั่วเว็บไซต์ และส่วน Hero ของเซวี่
   ========================================================================== */

export type SoulTone = 'pink' | 'blue' | 'gold';

/** ผีเสื้อปีกคู่กระพริบ 3 มิติด้วย SVG คู่ซ้าย-ขวา โครงสร้างเดียวกับ Suichou */
export function EtherealButterfly({
  color = '#ffb3de',
  accent = '#f0cf8a',
  glow = true,
  flapDuration = 0.72,
  sizeClass = 'w-9 h-9',
  className = '',
  style,
}: {
  color?: string;
  accent?: string;
  glow?: boolean;
  flapDuration?: number;
  sizeClass?: string;
  className?: string;
  style?: React.CSSProperties;
}) {
  const uid = useId().replace(/:/g, '');
  const fL = `bf-fl-${uid}`;
  const hL = `bf-hl-${uid}`;
  const fR = `bf-fr-${uid}`;
  const hR = `bf-hr-${uid}`;

  const bodyFill = glow ? '#f0cf8a' : '#241033';
  const strokeTint = glow ? '#f0cf8a' : '#7a2560';

  const renderWing = (fId: string, hId: string, mirror: boolean) => (
    <svg
      viewBox="0 0 40 72"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`h-full w-full overflow-visible ${mirror ? '-scale-x-100' : ''}`}
    >
      <defs>
        <linearGradient id={fId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={color} stopOpacity="0.96" />
          <stop offset="65%" stopColor={accent} stopOpacity="0.88" />
          <stop offset="100%" stopColor={color} stopOpacity="0.44" />
        </linearGradient>
        <linearGradient id={hId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={accent} stopOpacity="0.92" />
          <stop offset="100%" stopColor={color} stopOpacity="0.82" />
        </linearGradient>
      </defs>
      <path
        d="M40 33 C30 9 7 4 4 21 C2 32 14 39 27 38 C33 38 37 37 40 36 Z"
        fill={`url(#${fId})`}
        stroke={strokeTint}
        strokeWidth="0.6"
        strokeOpacity="0.3"
      />
      <path
        d="M40 37 C24 39 11 49 16 58 C19 63 23 60 24 67 C27 61 33 57 36 50 C38 46 39 42 40 38 Z"
        fill={`url(#${hId})`}
        stroke={strokeTint}
        strokeWidth="0.5"
        strokeOpacity="0.25"
      />
      <path
        d="M38 33 Q24 22 12 18 M37 35 Q22 30 11 31 M37 39 Q25 46 21 56"
        stroke="#FFFFFF"
        strokeOpacity="0.38"
        strokeWidth="0.7"
        strokeLinecap="round"
      />
      <circle cx="17" cy="22" r="2.2" fill="#f0cf8a" fillOpacity="0.8" />
      <circle cx="24" cy="49" r="1.5" fill="#FFFFFF" fillOpacity="0.62" />
    </svg>
  );

  return (
    <div
      aria-hidden="true"
      style={
        {
          '--bf-dur': `${flapDuration}s`,
          ...style,
        } as React.CSSProperties
      }
      className={`relative inline-flex items-center justify-center bf-bob select-none pointer-events-none ${sizeClass} ${className}`}
    >
      {glow && (
        <span
          className="pointer-events-none absolute -inset-3 rounded-full"
          style={{
            background:
              'radial-gradient(closest-side, rgba(240,207,138,0.44) 0%, rgba(255,143,208,0.24) 45%, rgba(154,208,255,0) 96%)',
          }}
        />
      )}
      <div className="relative h-full w-1/2 bf-wing-left">{renderWing(fL, hL, false)}</div>
      <div className="relative h-full w-1/2 bf-wing-right">{renderWing(fR, hR, true)}</div>
      <svg
        viewBox="0 0 80 72"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
      >
        <circle cx="40" cy="27" r="2.1" fill={bodyFill} />
        <ellipse cx="40" cy="39" rx="1.8" ry="11" fill={bodyFill} />
        <path
          d="M39 25 Q34 14 29 12 M41 25 Q46 14 51 12"
          stroke={bodyFill}
          strokeWidth="1.25"
          strokeLinecap="round"
        />
        <circle cx="29" cy="12" r="1.3" fill="#f0cf8a" />
        <circle cx="51" cy="12" r="1.3" fill="#f0cf8a" />
      </svg>
    </div>
  );
}

/** ลูกไฟดวงวิญญาณเดี่ยว (Hitodama / Soul Fireball) พร้อมแกนวิญญาณสว่างและเปลวพริ้ว */
export function SoulFireball({
  width = 30,
  height = 44,
  tone = 'pink',
  className = '',
  style,
}: {
  width?: number;
  height?: number;
  tone?: SoulTone;
  className?: string;
  style?: React.CSSProperties;
}) {
  const uid = useId().replace(/:/g, '');
  const gOuter = `sf-o-${uid}`;
  const gInner = `sf-i-${uid}`;

  const palette =
    tone === 'blue'
      ? {
          halo: 'radial-gradient(closest-side, rgba(224,245,255,0.52) 0%, rgba(154,208,255,0.26) 42%, rgba(154,208,255,0) 96%)',
          outerA: '#dff4ff',
          outerB: '#9ad0ff',
          outerC: '#6b8cff',
        }
      : tone === 'gold'
        ? {
            halo: 'radial-gradient(closest-side, rgba(255,248,220,0.52) 0%, rgba(240,207,138,0.26) 42%, rgba(255,143,208,0) 96%)',
            outerA: '#fff9e2',
            outerB: '#f0cf8a',
            outerC: '#ff85cb',
          }
        : {
            halo: 'radial-gradient(closest-side, rgba(255,232,247,0.58) 0%, rgba(255,111,192,0.3) 42%, rgba(186,112,255,0) 96%)',
            outerA: '#ffeaf7',
            outerB: '#ff8fd0',
            outerC: '#ff4da6',
          };

  return (
    <div
      aria-hidden="true"
      style={{ width, height, ...style }}
      className={`relative inline-block pointer-events-none select-none xevie-soul-float ${className}`}
    >
      <span
        className="pointer-events-none absolute left-1/2 top-[58%] w-[240%] aspect-square -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{ background: palette.halo }}
      />
      <svg
        viewBox="0 0 44 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="relative block w-full h-full overflow-visible xevie-soul-flicker"
      >
        <defs>
          <radialGradient id={gOuter} cx="50%" cy="66%" r="58%">
            <stop offset="0%" stopColor={palette.outerA} stopOpacity="0.96" />
            <stop offset="52%" stopColor={palette.outerB} stopOpacity="0.86" />
            <stop offset="100%" stopColor={palette.outerC} stopOpacity="0.18" />
          </radialGradient>
          <radialGradient id={gInner} cx="50%" cy="55%" r="50%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="65%" stopColor={palette.outerA} stopOpacity="0.92" />
            <stop offset="100%" stopColor={palette.outerB} stopOpacity="0" />
          </radialGradient>
        </defs>
        <path
          d="M22 3 C25 14 36 22 36 38 C36 49 30 56 22 56 C14 56 8 49 8 38 C8 27 14 20 17 13 C17.6 18.5 20.2 20.5 21.2 19.5 C19.4 12.5 19.6 7.5 22 3 Z"
          fill={`url(#${gOuter})`}
        />
        <path
          d="M12.5 27 C10 21 11 14 14.5 9.5 C14 15 15.5 19 17.5 22.5 Z"
          fill={palette.outerB}
          fillOpacity="0.55"
        />
        <path
          d="M31.5 29 C33.5 23.5 32.5 17 29.5 13 C30 17.8 28.8 21.5 27 24.5 Z"
          fill={palette.outerB}
          fillOpacity="0.45"
        />
        <circle cx="22" cy="40" r="8.2" fill={`url(#${gInner})`} />
        <circle cx="22" cy="40.5" r="4.2" fill="#ffffff" fillOpacity="0.96" />
        <circle cx="17" cy="59.5" r="1.5" fill={palette.outerA} fillOpacity="0.72" />
        <circle cx="26.5" cy="58" r="1.1" fill={palette.outerB} fillOpacity="0.62" />
      </svg>
    </div>
  );
}

const SOUL_WISP_PRESETS: Array<{
  id: number;
  left: string;
  top: string;
  w: number;
  h: number;
  tone: SoulTone;
  delay: number;
  dur: number;
}> = [
  { id: 1, left: '6%', top: '18%', w: 22, h: 32, tone: 'pink', delay: 0, dur: 5.2 },
  { id: 2, left: '20%', top: '64%', w: 19, h: 28, tone: 'blue', delay: 1.2, dur: 5.8 },
  { id: 3, left: '38%', top: '14%', w: 21, h: 31, tone: 'pink', delay: 0.6, dur: 4.8 },
  { id: 4, left: '62%', top: '32%', w: 18, h: 27, tone: 'gold', delay: 1.9, dur: 6.0 },
  { id: 5, left: '82%', top: '20%', w: 24, h: 35, tone: 'pink', delay: 0.3, dur: 5.0 },
  { id: 6, left: '90%', top: '58%', w: 20, h: 30, tone: 'blue', delay: 2.1, dur: 5.4 },
  { id: 7, left: '72%', top: '78%', w: 18, h: 27, tone: 'pink', delay: 1.4, dur: 5.1 },
  { id: 8, left: '14%', top: '82%', w: 20, h: 30, tone: 'gold', delay: 0.9, dur: 5.9 },
  { id: 9, left: '48%', top: '70%', w: 21, h: 31, tone: 'blue', delay: 2.5, dur: 4.9 },
  { id: 10, left: '93%', top: '36%', w: 18, h: 27, tone: 'pink', delay: 1.6, dur: 5.5 },
];

/** กลุ่มลูกไฟดวงวิญญาณลอยละล่องแทนหิ่งห้อย */
export function SoulWisps({
  count = 8,
  className = '',
}: {
  count?: number;
  className?: string;
}) {
  const items = SOUL_WISP_PRESETS.slice(0, Math.min(count, SOUL_WISP_PRESETS.length));
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
    >
      {items.map((item, idx) => (
        <div
          key={item.id}
          style={
            {
              left: item.left,
              top: item.top,
              '--sw-dur': `${item.dur}s`,
              '--sw-delay': `${item.delay}s`,
            } as React.CSSProperties
          }
          className={`absolute xevie-soul-drift ${idx >= 5 ? 'hidden sm:block' : ''}`}
        >
          <SoulFireball width={item.w} height={item.h} tone={item.tone} />
        </div>
      ))}
    </div>
  );
}

const AMBIENT_BUTTERFLIES = [
  {
    id: 'smooth-bf-1',
    sizeClass: 'h-8 w-8 sm:h-10 sm:w-10',
    color: '#ffb3de',
    accent: '#9ad0ff',
    speed: 0.62,
    flapDuration: 0.68,
    initX: 0.12,
    initY: 0.28,
    initAngle: 0.4,
    waveFreq: 0.00075,
    phase: 0.5,
  },
  {
    id: 'smooth-bf-2',
    sizeClass: 'h-8 w-8 sm:h-10 sm:w-10',
    color: '#f0cf8a',
    accent: '#ffb3de',
    speed: 0.54,
    flapDuration: 0.78,
    initX: 0.86,
    initY: 0.24,
    initAngle: 2.6,
    waveFreq: 0.00062,
    phase: 2.1,
  },
  {
    id: 'smooth-bf-3',
    sizeClass: 'h-7 w-7 sm:h-9 sm:w-9',
    color: '#9ad0ff',
    accent: '#f0cf8a',
    speed: 0.68,
    flapDuration: 0.62,
    initX: 0.18,
    initY: 0.74,
    initAngle: -0.6,
    waveFreq: 0.00084,
    phase: 3.8,
  },
  {
    id: 'smooth-bf-4',
    sizeClass: 'h-7 w-7 sm:h-9 sm:w-9',
    color: '#e5c6ff',
    accent: '#ffb3de',
    speed: 0.58,
    flapDuration: 0.74,
    initX: 0.8,
    initY: 0.68,
    initAngle: -2.4,
    waveFreq: 0.00068,
    phase: 5.2,
  },
  {
    id: 'smooth-bf-5',
    sizeClass: 'h-6 w-6 sm:h-8 sm:w-8',
    color: '#ffd9ec',
    accent: '#f0cf8a',
    speed: 0.72,
    flapDuration: 0.58,
    initX: 0.52,
    initY: 0.18,
    initAngle: 1.1,
    waveFreq: 0.0009,
    phase: 1.4,
  },
  {
    id: 'smooth-bf-6',
    sizeClass: 'h-7 w-7 sm:h-8 sm:w-8',
    color: '#ffb3de',
    accent: '#f0cf8a',
    speed: 0.6,
    flapDuration: 0.7,
    initX: 0.38,
    initY: 0.55,
    initAngle: -1.3,
    waveFreq: 0.0007,
    phase: 4.6,
  },
];

/** ชั้นบรรยากาศทั่วเว็บ: ผีเสื้อบินเลี้ยวอิสระหลบเมาส์ (rAF เหมือน Suichou) + ลูกไฟดวงวิญญาณ */
export function AmbientSoulLayer() {
  const nodeRefs = useRef<Array<HTMLDivElement | null>>([]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const prefersReduced =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    const pointer = { x: -9999, y: -9999 };

    const states = AMBIENT_BUTTERFLIES.map((b) => ({
      x: b.initX * width,
      y: b.initY * height,
      angle: b.initAngle,
      displayAngle: b.initAngle,
    }));

    const onResize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
    };
    const onPointerMove = (e: PointerEvent) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
    };
    const onPointerLeave = () => {
      pointer.x = -9999;
      pointer.y = -9999;
    };

    window.addEventListener('resize', onResize, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerleave', onPointerLeave, { passive: true });

    let rafId = 0;
    let prevTime = performance.now();

    const normalizeAngle = (a: number) => {
      let r = a;
      while (r > Math.PI) r -= Math.PI * 2;
      while (r < -Math.PI) r += Math.PI * 2;
      return r;
    };

    const tick = (now: number) => {
      const dt = Math.min(40, now - prevTime);
      const dtScale = dt / 16.667;
      prevTime = now;

      const activeCount = width < 768 ? 3 : AMBIENT_BUTTERFLIES.length;
      const margin = 0.14 * Math.min(width, height);

      for (let i = 0; i < AMBIENT_BUTTERFLIES.length; i++) {
        const el = nodeRefs.current[i];
        if (!el) continue;

        if (i >= activeCount) {
          el.style.display = 'none';
          continue;
        }
        el.style.display = 'block';

        const cfg = AMBIENT_BUTTERFLIES[i];
        const st = states[i];

        // เลี้ยวเป็นคลื่นธรรมชาติ
        const turnRate = Math.sin(now * cfg.waveFreq + cfg.phase) * 0.022;
        st.angle += turnRate * dtScale;

        // เลี้ยวกลับนุ่มๆ เมื่อเข้าใกล้ขอบจอ
        if (st.x < margin || st.x > width - margin || st.y < margin || st.y > height - margin) {
          const toCenter = Math.atan2(height * 0.5 - st.y, width * 0.5 - st.x);
          const diff = normalizeAngle(toCenter - st.angle);
          st.angle += diff * 0.032 * dtScale;
        }

        // บินหลบปลายเมาส์ในรัศมี 140px พร้อมเร่งความเร็วสูงสุด 1.35x (เหมือน Suichou)
        let boost = 1;
        const dx = st.x - pointer.x;
        const dy = st.y - pointer.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 0 && dist < 140) {
          const fleeAngle = Math.atan2(dy, dx);
          const strength = (140 - dist) / 140;
          const diff = normalizeAngle(fleeAngle - st.angle);
          st.angle += diff * 0.14 * strength * dtScale;
          boost = 1 + 0.35 * strength;
        }

        const step = cfg.speed * boost * dtScale;
        st.x += Math.cos(st.angle) * step;
        st.y += Math.sin(st.angle) * step;

        const rotDiff = normalizeAngle(st.angle - st.displayAngle);
        st.displayAngle += rotDiff * 0.09 * dtScale;

        const deg = (st.displayAngle * 180) / Math.PI + 90;
        el.style.transform = `translate3d(${st.x.toFixed(1)}px, ${st.y.toFixed(1)}px, 0) translate(-50%, -50%) rotate(${deg.toFixed(1)}deg)`;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerleave', onPointerLeave);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[5] overflow-hidden opacity-85"
    >
      <SoulWisps count={9} />
      {AMBIENT_BUTTERFLIES.map((b, idx) => (
        <div
          key={b.id}
          ref={(el) => {
            nodeRefs.current[idx] = el;
          }}
          style={{
            left: 0,
            top: 0,
            transform: `translate3d(${b.initX * 100}vw, ${b.initY * 100}vh, 0)`,
          }}
          className="absolute will-change-transform"
        >
          <EtherealButterfly
            color={b.color}
            accent={b.accent}
            glow
            flapDuration={b.flapDuration}
            sizeClass={b.sizeClass}
          />
        </div>
      ))}
    </div>
  );
}
