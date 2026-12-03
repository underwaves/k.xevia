import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import {
  Download,
  Package,
  Scissors,
  Sparkles,
  Ticket,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { GachaTier } from '@/types';
import {
  playCardFlipSfx,
  playPackRipBurstSfx,
  playPackSummonSfx,
} from '@/lib/gacha-sfx';

const TIER_ORDER: GachaTier[] = ['ssr', 'r', 'n'];

export interface CardPackResultItem {
  id: number;
  tier: GachaTier;
  name: string;
  image_url: string;
  reward_type: 'physical' | 'digital';
  has_digital_file: boolean;
  isTrial: boolean;
}

function fmt(tpl: string, vars: Record<string, string | number>): string {
  let out = tpl || '';
  for (const [k, v] of Object.entries(vars)) {
    out = out.split(`{${k}}`).join(String(v));
  }
  return out;
}

function mixHex(hexColor: string, targetHex: string, weight: number): string {
  const parse = (h: string) => {
    const c = (h || '#f48bc4').replace('#', '').trim();
    const full =
      c.length === 3
        ? c
            .split('')
            .map((ch) => ch + ch)
            .join('')
        : c.slice(0, 6);
    const n = parseInt(full, 16);
    if (Number.isNaN(n)) return [244, 139, 196];
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  const [r1, g1, b1] = parse(hexColor);
  const [r2, g2, b2] = parse(targetHex);
  const r = Math.round(r1 * (1 - weight) + r2 * weight);
  const g = Math.round(g1 * (1 - weight) + g2 * weight);
  const b = Math.round(b1 * (1 - weight) + b2 * weight);
  return `rgb(${r}, ${g}, ${b})`;
}

// เส้นรอยฉีกฟันปลาที่ประกบกันสนิท 100% ระหว่างส่วนหัวซอง (0..17.5%) และตัวซอง (17.5%..100%)
const TEAR_Y = 17.5;
const JAGGED_TEETH: Array<[number, number]> = [
  [0, TEAR_Y],
  [5, TEAR_Y + 1.1],
  [10, TEAR_Y - 0.9],
  [16, TEAR_Y + 1.3],
  [22, TEAR_Y - 0.8],
  [28, TEAR_Y + 1.2],
  [34, TEAR_Y - 1.0],
  [40, TEAR_Y + 1.1],
  [46, TEAR_Y - 0.9],
  [52, TEAR_Y + 1.3],
  [58, TEAR_Y - 0.8],
  [64, TEAR_Y + 1.2],
  [70, TEAR_Y - 1.0],
  [76, TEAR_Y + 1.1],
  [82, TEAR_Y - 0.8],
  [88, TEAR_Y + 1.2],
  [94, TEAR_Y - 0.9],
  [100, TEAR_Y],
];

const TOP_STRIP_CLIP = `polygon(0% 0%, 100% 0%, ${JAGGED_TEETH.slice()
  .reverse()
  .map(([x, y]) => `${x}% ${y}%`)
  .join(', ')})`;

const BODY_POUCH_CLIP = `polygon(${JAGGED_TEETH.map(([x, y]) => `${x}% ${y}%`).join(
  ', '
)}, 100% 100%, 0% 100%)`;

const BURST_PARTICLES = Array.from({ length: 28 }, (_, i) => {
  const angle = (i / 28) * Math.PI * 2 + (i % 3) * 0.18;
  const dist = 110 + (i % 5) * 48;
  return {
    bx: `${Math.round(Math.cos(angle) * dist)}px`,
    by: `${Math.round(Math.sin(angle) * dist - 24)}px`,
    br: `${(i % 2 === 0 ? 1 : -1) * (120 + i * 18)}deg`,
    size: 6 + (i % 4) * 3,
    isStar: i % 3 === 0,
    colorIdx: i % 4,
  };
});

function CrimpedFoilEdge({
  position,
  accentColor,
}: {
  position: 'top' | 'bottom';
  accentColor: string;
}) {
  const uid = useId().replace(/:/g, '');
  const hi = mixHex(accentColor, '#ffffff', 0.62);
  const mid = mixHex(accentColor, '#240928', 0.35);
  const deep = '#14061d';

  const teeth = 32;
  const pts: string[] = [];
  if (position === 'top') {
    pts.push('0,22');
    for (let i = 0; i < teeth; i++) {
      const xp = ((i + 0.5) / teeth) * 300;
      const xv = ((i + 1) / teeth) * 300;
      pts.push(`${xp.toFixed(1)},1`, `${xv.toFixed(1)},8.5`);
    }
    pts.push('300,22');
  } else {
    pts.push('0,0');
    for (let i = 0; i < teeth; i++) {
      const xv = ((i + 0.5) / teeth) * 300;
      const xp = ((i + 1) / teeth) * 300;
      pts.push(`${xv.toFixed(1)},21`, `${xp.toFixed(1)},13.5`);
    }
    pts.push('300,0');
  }

  return (
    <svg
      viewBox="0 0 300 22"
      preserveAspectRatio="none"
      className="w-full h-[5.8%] block shrink-0 select-none pointer-events-none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`lux-crimp-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={deep} />
          <stop offset="16%" stopColor={hi} />
          <stop offset="36%" stopColor={mid} />
          <stop offset="54%" stopColor="#f8e3b4" />
          <stop offset="74%" stopColor={mid} />
          <stop offset="88%" stopColor={hi} />
          <stop offset="100%" stopColor={deep} />
        </linearGradient>
        <pattern id={`lux-groove-${uid}`} width="5" height="22" patternUnits="userSpaceOnUse">
          <rect x="0" y="0" width="2" height="22" fill="rgba(255,255,255,0.28)" />
          <rect x="2" y="0" width="3" height="22" fill="rgba(10,3,18,0.34)" />
        </pattern>
      </defs>
      <polygon points={pts.join(' ')} fill={`url(#lux-crimp-${uid})`} />
      <polygon points={pts.join(' ')} fill={`url(#lux-groove-${uid})`} />
    </svg>
  );
}

export interface GachaBoosterPackGraphicProps {
  primaryColor?: string;
  coverImageUrl?: string | null;
  emblemUrl?: string;
  topTag: string;
  title: string;
  subtitle: string;
  countText: string;
  width?: number;
  tearProgress?: number;
  isRipped?: boolean;
  showTearLine?: boolean;
  interactiveTilt?: boolean;
}

/**
 * ซองสุ่มการ์ดฟอยล์โฮโลแกรมกอธิกพรีเมียม (Gothic Bridal Holo Foil Booster Pack)
 * - ใช้ระบบวาดผืนเดียวไร้รอยต่อแล้วตัดด้วย Jagged Clip-Path ทำให้ตอนยังไม่ฉีกไม่มีเส้นผ่าข้อความ 100%
 * - มีกรอบซุ้มวิวาห์ทอง ภาพเซวี่ โลโก้ฟอยล์ และแสงโฮโลแกรมรุ้งสะท้อนเวลาขยับซอง
 */
export function GachaBoosterPackGraphic({
  primaryColor = '#f48bc4',
  coverImageUrl = null,
  emblemUrl = '/art/gacha-emblem.png',
  topTag,
  title,
  subtitle,
  countText,
  width = 250,
  tearProgress = 0,
  isRipped = false,
  showTearLine = false,
  interactiveTilt = false,
}: GachaBoosterPackGraphicProps) {
  const height = Math.round(width * 1.48);
  const scale = width / 260;

  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 35, active: false });

  const foilGlow = mixHex(primaryColor, '#ff9ad8', 0.35);
  const foilMid = mixHex(primaryColor, '#3c1038', 0.42);
  const foilDark = '#11061a';

  const dragLiftY = tearProgress * -14;
  const dragLiftX = tearProgress * 28;
  const dragRot = tearProgress * 11;

  // ผืนหน้าซองเต็มใบ (ขนาดเท่ากันเป๊ะทั้งชิ้นบนและชิ้นล่าง เพื่อให้รอยต่อเนียนสนิท 100%)
  const renderUnifiedPackSurface = () => (
    <div
      className="w-full h-full flex flex-col justify-between relative overflow-hidden select-none pointer-events-none"
      style={{
        background: `linear-gradient(135deg, ${foilDark} 0%, ${foilMid} 28%, ${primaryColor} 52%, ${foilMid} 76%, ${foilDark} 100%)`,
      }}
    >
      {/* ขอบซีลหยักด้านบน */}
      <CrimpedFoilEdge position="top" accentColor={primaryColor} />

      {/* พื้นที่หลักหน้าซอง */}
      <div className="relative flex-1 w-full overflow-hidden">
        {coverImageUrl ? (
          <img
            src={coverImageUrl}
            alt={title}
            className="absolute inset-0 w-full h-full object-cover"
          />
        ) : (
          <>
            {/* พื้นหลังวงเวทย์และรังสีฟอยล์มืดหรูหรา */}
            <div
              className="absolute inset-0"
              style={{
                background: `
                  radial-gradient(circle at 50% 38%, ${mixHex(primaryColor, '#ffffff', 0.25)} 0%, rgba(44, 14, 52, 0.88) 48%, #0b0412 95%)
                `,
              }}
            />

            {/* เลเยอร์แสงรุ้งโฮโลแกรมพริซึมบนซอง */}
            <div
              className="absolute inset-0 gacha-holo-prism-overlay mix-blend-color-dodge opacity-40"
              aria-hidden="true"
            />

            {/* กรอบเส้นทองสองชั้นสไตล์กอธิกเจ้าสาวผี */}
            <div
              className="absolute inset-[5.5%] rounded-[14px] pointer-events-none"
              style={{
                border: '1.2px solid rgba(240, 207, 138, 0.65)',
                boxShadow:
                  'inset 0 0 0 3px rgba(10, 4, 18, 0.55), inset 0 0 0 4px rgba(255, 185, 226, 0.32)',
              }}
            />

            {/* จัดวางองค์ประกอบหน้าซองแบบสมดุล ไม่โดนรอยปะ (รอยปะอยู่ที่ 17.5% จากบนสุด = เหนือป้ายพอดี) */}
            <div
              className="absolute inset-0 flex flex-col items-center justify-between text-center"
              style={{
                padding: `${Math.round(18 * scale)}px ${Math.round(16 * scale)}px ${Math.round(
                  14 * scale
                )}px`,
              }}
            >
              {/* แถบป้ายบนซอง (อยู่ใต้เส้นฉีกพอดี ไม่มีทางโดนตัดครึ่ง!) */}
              <div
                className="mt-[9%] px-3 py-0.5 rounded-full font-medium tracking-wider border backdrop-blur-sm max-w-[92%]"
                style={{
                  fontSize: Math.max(9.5, Math.round(10.5 * scale)),
                  background: 'rgba(12, 5, 20, 0.76)',
                  borderColor: 'rgba(240, 207, 138, 0.65)',
                  color: '#f6e3ba',
                  boxShadow: '0 2px 10px rgba(0,0,0,0.45)',
                }}
              >
                ✦ {topTag} ✦
              </div>

              {/* ซุ้มกระจกวิวาห์ภาพเซวี่ + การ์ดโฮโลแกรมซ้อนด้านหลัง */}
              <div
                className="relative flex items-center justify-center my-auto"
                style={{
                  width: `${Math.round(166 * scale)}px`,
                  height: `${Math.round(148 * scale)}px`,
                }}
              >
                {/* การ์ดฟอยล์ซ้าย-ขวาที่กางออกด้านหลัง */}
                <div
                  className="absolute rounded-[10px] border -translate-x-[44%] translate-y-[4%] -rotate-[14deg]"
                  style={{
                    width: '48%',
                    height: '76%',
                    borderColor: 'rgba(240, 207, 138, 0.65)',
                    background:
                      'linear-gradient(155deg, rgba(255, 170, 222, 0.35), rgba(20, 8, 32, 0.9))',
                    boxShadow: '0 6px 16px rgba(0,0,0,0.55)',
                  }}
                />
                <div
                  className="absolute rounded-[10px] border translate-x-[44%] translate-y-[4%] rotate-[14deg]"
                  style={{
                    width: '48%',
                    height: '76%',
                    borderColor: 'rgba(154, 208, 255, 0.65)',
                    background:
                      'linear-gradient(155deg, rgba(154, 208, 255, 0.32), rgba(20, 8, 32, 0.9))',
                    boxShadow: '0 6px 16px rgba(0,0,0,0.55)',
                  }}
                />

                {/* กรอบซุ้มกลางภาพเซวี่เจ้าสาวผี */}
                <div
                  className="relative z-10 rounded-[14px] overflow-hidden flex items-center justify-center"
                  style={{
                    width: '66%',
                    height: '94%',
                    padding: 2.5,
                    background:
                      'linear-gradient(135deg, #ffe8a8 0%, #ff8fd0 48%, #9ad0ff 100%)',
                    boxShadow:
                      '0 10px 26px rgba(0, 0, 0, 0.72), 0 0 22px rgba(255, 130, 200, 0.45)',
                  }}
                >
                  <div className="relative w-full h-full rounded-[11.5px] overflow-hidden bg-[#12071c]">
                    <img
                      src="/art/char-bride-veil.webp"
                      alt=""
                      className="w-full h-full object-cover object-top scale-[1.08]"
                    />
                    <div
                      className="absolute inset-0"
                      style={{
                        background:
                          'linear-gradient(180deg, rgba(0,0,0,0) 52%, rgba(12,4,20,0.88) 100%)',
                      }}
                    />
                    {emblemUrl && (
                      <img
                        src={emblemUrl}
                        alt=""
                        className="absolute bottom-1.5 left-1/2 -translate-x-1/2 w-[28%] h-auto object-contain opacity-95 drop-shadow-[0_0_6px_rgba(255,255,255,0.8)]"
                      />
                    )}
                  </div>
                </div>

                {/* ประกายดาวทองประดับมุมซุ้ม */}
                <svg
                  viewBox="0 0 24 24"
                  className="gacha-star-twinkle absolute -top-1 right-3 z-20"
                  style={{ width: Math.max(14, 18 * scale), height: Math.max(14, 18 * scale) }}
                  aria-hidden="true"
                >
                  <path
                    d="M12 0 C13 8 16 11 24 12 C16 13 13 16 12 24 C11 16 8 13 0 12 C8 11 11 8 12 0Z"
                    fill="#ffe9a6"
                  />
                </svg>
                <svg
                  viewBox="0 0 24 24"
                  className="gacha-star-twinkle absolute bottom-2 left-2 z-20"
                  style={{
                    width: Math.max(12, 15 * scale),
                    height: Math.max(12, 15 * scale),
                    animationDelay: '-1.1s',
                  }}
                  aria-hidden="true"
                >
                  <path
                    d="M12 0 C13 8 16 11 24 12 C16 13 13 16 12 24 C11 16 8 13 0 12 C8 11 11 8 12 0Z"
                    fill="#ffb8e2"
                  />
                </svg>
              </div>

              {/* ชื่อซองฟอยล์เมทัลลิกทอง-ชมพู + คำบรรยายเต็มบรรทัดไม่ถูกตัดคำ */}
              <div className="w-full space-y-1 relative z-10">
                <div
                  className="font-serif italic font-bold tracking-[0.1em] leading-none"
                  style={{
                    fontSize: Math.max(17, Math.round(24 * scale)),
                    background:
                      'linear-gradient(180deg, #ffffff 0%, #ffe8ad 48%, #f2b4d6 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    filter: 'drop-shadow(0 2px 8px rgba(0, 0, 0, 0.75))',
                  }}
                >
                  {title}
                </div>

                <div
                  className="font-light leading-snug px-1"
                  style={{
                    fontSize: Math.max(9.5, Math.round(11.5 * scale)),
                    color: '#f3e9f7',
                    textShadow: '0 1px 6px rgba(0,0,0,0.9)',
                  }}
                >
                  {subtitle}
                </div>

                <div className="pt-0.5 flex items-center justify-center">
                  <span
                    className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full font-semibold border"
                    style={{
                      fontSize: Math.max(9, Math.round(10.5 * scale)),
                      background:
                        'linear-gradient(90deg, rgba(240, 207, 138, 0.22), rgba(255, 126, 196, 0.25))',
                      borderColor: 'rgba(240, 207, 138, 0.7)',
                      color: '#ffe9b5',
                      boxShadow: '0 2px 8px rgba(0,0,0,0.5)',
                    }}
                  >
                    <span>{countText}</span>
                  </span>
                </div>
              </div>
            </div>
          </>
        )}

        {/* รอยพับซีลฟอยล์แนวตั้งซ้าย-ขวา (ให้มิติเหมือนซองพลาสติกเมทัลลิกโป่งนูนจริง) */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'linear-gradient(90deg, rgba(255,255,255,0.45) 0%, rgba(255,255,255,0.05) 5%, rgba(0,0,0,0.35) 11%, rgba(255,255,255,0) 28%, rgba(255,255,255,0.16) 66%, rgba(0,0,0,0.38) 89%, rgba(255,255,255,0.4) 100%)',
          }}
        />

        {/* แสงแฟลร์สะท้อนตามการขยับเมาส์/นิ้ว */}
        {interactiveTilt && (
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(255,255,255,${
                tilt.active ? 0.36 : 0.12
              }) 0%, rgba(255,210,245,0.08) 34%, transparent 66%)`,
            }}
          />
        )}
      </div>

      {/* ขอบซีลหยักด้านล่าง */}
      <CrimpedFoilEdge position="bottom" accentColor={primaryColor} />
    </div>
  );

  return (
    <div
      onPointerMove={
        interactiveTilt
          ? (e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const px = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
              const py = Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height)));
              setTilt({
                rx: (0.5 - py) * 14,
                ry: (px - 0.5) * 18,
                gx: Math.round(px * 100),
                gy: Math.round(py * 100),
                active: true,
              });
            }
          : undefined
      }
      onPointerLeave={
        interactiveTilt
          ? () => setTilt({ rx: 0, ry: 0, gx: 50, gy: 35, active: false })
          : undefined
      }
      className="relative select-none"
      style={{
        width,
        height,
        perspective: interactiveTilt ? '1000px' : undefined,
        filter: `drop-shadow(0 20px 38px rgba(0, 0, 0, 0.85)) drop-shadow(0 0 26px ${foilGlow}40)`,
      }}
    >
      <div
        className="relative w-full h-full"
        style={{
          transform:
            interactiveTilt && !isRipped
              ? `rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg)`
              : undefined,
          transition: tilt.active ? 'transform 0.06s linear' : 'transform 0.4s ease',
          transformStyle: 'preserve-3d',
        }}
      >
        {/* แสงเวทย์เรืองทะลุรอยแยกด้านในซองเวลาเริ่มฉีก */}
        {(tearProgress > 0.01 || isRipped) && (
          <div
            className="absolute left-[4%] right-[4%] pointer-events-none rounded-full blur-md z-[3]"
            style={{
              top: `${TEAR_Y - 3}%`,
              height: 30,
              opacity: isRipped ? 1 : Math.min(1, 0.25 + tearProgress * 1.4),
              background:
                'linear-gradient(90deg, #ff79c6, #fff099, #8cf7e4, #9ec5ff, #ff79c6)',
              boxShadow: '0 0 32px rgba(255, 235, 165, 0.95)',
            }}
          />
        )}

        {/* ชิ้นส่วนหัวซอง (0..17.5%) แยกขาดตามรอยฟันปลาและปลิวออกไปตอนฉีก */}
        <div
          className={`absolute inset-0 gacha-foil-sheen overflow-hidden rounded-[8px] ${
            isRipped ? 'gacha-pack-top-rip' : ''
          }`}
          style={{
            clipPath: TOP_STRIP_CLIP,
            transformOrigin: '16% 18%',
            transform: !isRipped
              ? `translate3d(${dragLiftX}px, ${dragLiftY}px, 0) rotate(${dragRot}deg)`
              : undefined,
            transition: tearProgress === 0 && !isRipped ? 'transform 0.22s ease' : undefined,
            zIndex: 5,
          }}
        >
          {renderUnifiedPackSurface()}
        </div>

        {/* ชิ้นส่วนตัวซองด้านล่าง (17.5%..100%) ประกบไร้รอยต่อ 100% */}
        <div
          className={`absolute inset-0 gacha-foil-sheen overflow-hidden rounded-[8px] ${
            isRipped ? 'gacha-pack-body-drop' : ''
          }`}
          style={{
            clipPath: BODY_POUCH_CLIP,
            zIndex: 4,
          }}
        >
          {renderUnifiedPackSurface()}
        </div>

        {/* รอยบากฉีกซอง + เส้นเลเซอร์นำสายตา */}
        {showTearLine && !isRipped && (
          <div
            className="absolute left-[-14px] right-[-14px] z-[7] flex items-center pointer-events-none"
            style={{ top: `${TEAR_Y}%`, transform: 'translateY(-50%)' }}
          >
            <span
              className="w-2.5 h-2.5 rotate-45 border border-[#ffe8a8] bg-[#160722] shrink-0 mr-1"
              aria-hidden="true"
            />
            <div className="relative flex-1 h-[3px] flex items-center">
              <div
                className="w-full border-t-[1.5px] border-dashed"
                style={{ borderColor: 'rgba(255, 240, 195, 0.78)' }}
              />
              <div
                className="absolute left-0 top-1/2 -translate-y-1/2 h-[3.5px] rounded-full transition-all duration-75"
                style={{
                  width: `${Math.round(tearProgress * 100)}%`,
                  background: 'linear-gradient(90deg, #ffffff, #ffe89e, #ff7ac6)',
                  boxShadow: '0 0 16px #fff, 0 0 28px #ff7ac6',
                }}
              />
            </div>
            <span
              className="ml-1.5 w-7 h-7 rounded-full bg-[#14071f]/90 border border-[#f0cf8a]/75 flex items-center justify-center text-[#ffe8a8] shadow-[0_0_14px_rgba(240,207,138,0.45)] animate-pulse"
              aria-hidden="true"
            >
              <Scissors className="w-3.5 h-3.5" />
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * การ์ดสะสมโฮโลแกรม 3 มิติ ระดับ Collector's UR/SSR
 */
function HolographicCollectibleCard({
  item,
  tierLabel,
  tierSubName,
  tierColor,
  placeholderText,
  downloadReadyLabel,
  downloadPendingLabel,
  size = 'large',
  onClick,
}: {
  item: CardPackResultItem;
  tierLabel: string;
  tierSubName: string;
  tierColor: string;
  placeholderText: string;
  downloadReadyLabel: string;
  downloadPendingLabel: string;
  size?: 'large' | 'mini';
  onClick?: () => void;
}) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 32, active: false });

  const isMini = size === 'mini';

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isMini) return;
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
    const py = Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height)));
    setTilt({
      rx: (0.5 - py) * 20,
      ry: (px - 0.5) * 22,
      gx: Math.round(px * 100),
      gy: Math.round(py * 100),
      active: true,
    });
  };

  const resetTilt = () => {
    if (tilt.active) {
      setTilt({ rx: 0, ry: 0, gx: 50, gy: 32, active: false });
    }
  };

  const frameClass =
    item.tier === 'ssr'
      ? 'gacha-holo-frame-ssr'
      : item.tier === 'r'
        ? 'gacha-holo-frame-r'
        : 'gacha-holo-frame-n';

  const badgeGradient =
    item.tier === 'ssr'
      ? 'linear-gradient(135deg, #2a5ee8 0%, #7d4ae8 52%, #e063c8 100%)'
      : item.tier === 'r'
        ? 'linear-gradient(135deg, #d45a9a 0%, #8f3266 100%)'
        : 'linear-gradient(135deg, #556c86 0%, #334356 100%)';

  return (
    <div
      style={{ perspective: isMini ? undefined : '1200px' }}
      className={isMini ? 'w-full' : 'w-full max-w-[324px] sm:max-w-[348px] mx-auto'}
    >
      <div
        ref={cardRef}
        onClick={onClick}
        onPointerMove={handlePointerMove}
        onPointerLeave={resetTilt}
        onPointerUp={resetTilt}
        className={`relative select-none ${frameClass} ${
          onClick ? 'cursor-pointer hover:scale-[1.035] transition-transform' : ''
        }`}
        style={{
          borderRadius: isMini ? 18 : 26,
          padding: isMini ? 6 : 11,
          transform: !isMini
            ? `rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg)`
            : undefined,
          transition: tilt.active
            ? 'transform 0.05s linear'
            : 'transform 0.45s cubic-bezier(0.22, 1, 0.36, 1)',
          transformStyle: 'preserve-3d',
        }}
      >
        <div
          className="relative overflow-hidden flex flex-col"
          style={{
            borderRadius: isMini ? 13 : 18,
            background: 'linear-gradient(180deg, #faf6f0 0%, #ede4d9 100%)',
            boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.85)',
          }}
        >
          {/* หน้าต่างแสดงภาพของรางวัล */}
          <div
            className="relative w-full overflow-hidden flex items-center justify-center"
            style={{
              aspectRatio: isMini ? '1 / 1' : '1 / 1.08',
              background:
                'radial-gradient(circle at 50% 35%, #341c46 0%, #140b1e 72%, #07040c 100%)',
            }}
          >
            {item.image_url ? (
              <img
                src={item.image_url}
                alt={item.name}
                className="w-full h-full object-cover block"
                style={
                  !isMini && tilt.active
                    ? {
                        transform: `scale(1.04) translate3d(${(tilt.ry * -0.35).toFixed(1)}px, ${(
                          tilt.rx * 0.35
                        ).toFixed(1)}px, 0)`,
                      }
                    : undefined
                }
                draggable={false}
              />
            ) : (
              <div className="flex flex-col items-center justify-center gap-2 p-4 text-center">
                <img
                  src="/art/gacha-emblem.png"
                  alt=""
                  className={isMini ? 'w-10 h-10 opacity-80' : 'w-20 h-20 opacity-90'}
                />
                <span className="text-[11px] text-white/60 font-mono">{placeholderText}</span>
              </div>
            )}

            {/* เมทริกซ์ฟอยล์โฮโลแกรมพริซึม + จุดประกายคริสตัล */}
            {(item.tier === 'ssr' || item.tier === 'r') && (
              <div
                className="absolute inset-0 pointer-events-none gacha-holo-prism-overlay mix-blend-color-dodge"
                style={{
                  opacity: item.tier === 'ssr' ? 0.42 : 0.22,
                }}
              />
            )}

            {/* สปอตไลต์แสงแฟลร์ตามนิ้ว/เมาส์ */}
            {!isMini && (
              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(255,255,255,${
                    tilt.active ? 0.42 : 0.15
                  }) 0%, rgba(255,230,190,0.08) 34%, rgba(255,255,255,0) 64%)`,
                }}
              />
            )}

            {/* ดาวประกาย 4 แฉก キラキラ */}
            {(item.tier === 'ssr' || item.tier === 'r') && !isMini && (
              <>
                <svg
                  viewBox="0 0 24 24"
                  className="gacha-star-twinkle absolute right-4 top-4 w-7 h-7 pointer-events-none drop-shadow-[0_0_10px_#fff]"
                  aria-hidden="true"
                >
                  <path
                    d="M12 0 C13 8 16 11 24 12 C16 13 13 16 12 24 C11 16 8 13 0 12 C8 11 11 8 12 0Z"
                    fill="#fff4b8"
                  />
                </svg>
                <svg
                  viewBox="0 0 24 24"
                  className="gacha-star-twinkle absolute left-4 bottom-4 w-5 h-5 pointer-events-none drop-shadow-[0_0_8px_#fff]"
                  style={{ animationDelay: '-0.8s' }}
                  aria-hidden="true"
                >
                  <path
                    d="M12 0 C13 8 16 11 24 12 C16 13 13 16 12 24 C11 16 8 13 0 12 C8 11 11 8 12 0Z"
                    fill="#ffc8ec"
                  />
                </svg>
                {item.tier === 'ssr' && (
                  <svg
                    viewBox="0 0 24 24"
                    className="gacha-star-twinkle absolute right-6 bottom-8 w-4 h-4 pointer-events-none drop-shadow-[0_0_8px_#fff]"
                    style={{ animationDelay: '-1.5s' }}
                    aria-hidden="true"
                  >
                    <path
                      d="M12 0 C13 8 16 11 24 12 C16 13 13 16 12 24 C11 16 8 13 0 12 C8 11 11 8 12 0Z"
                      fill="#b8f7eb"
                    />
                  </svg>
                )}
              </>
            )}

            {/* ป้ายแคปซูลระดับความหายากมุมซ้ายบน */}
            <span
              className="absolute font-bold tracking-wider text-white inline-flex items-center gap-1"
              style={{
                left: isMini ? 7 : 12,
                top: isMini ? 7 : 12,
                padding: isMini ? '2px 8px' : '3.5px 14px',
                fontSize: isMini ? 10.5 : 13,
                borderRadius: 999,
                background: badgeGradient,
                border:
                  item.tier === 'ssr'
                    ? '1.5px solid rgba(255, 243, 190, 0.95)'
                    : '1.5px solid rgba(255, 255, 255, 0.82)',
                boxShadow: '0 4px 12px rgba(0, 0, 0, 0.5)',
              }}
            >
              {item.tier === 'ssr' && !isMini && <span aria-hidden="true">✦</span>}
              <span>{tierLabel}</span>
            </span>
          </div>

          {/* แถบป้ายชื่อด้านล่างพื้นครีมมุกตัดเส้นทองสะอาดตา */}
          <div
            className={isMini ? 'px-2.5 py-2 text-center' : 'px-4 py-3.5 text-center space-y-1'}
            style={{
              background:
                'linear-gradient(180deg, rgba(252, 249, 244, 0.98) 0%, rgba(236, 227, 216, 0.98) 100%)',
              borderTop: '1px solid rgba(190, 160, 120, 0.35)',
            }}
          >
            <div
              className={
                isMini
                  ? 'text-[12px] font-semibold leading-snug line-clamp-1'
                  : 'text-[17px] sm:text-[18.5px] font-semibold leading-snug'
              }
              style={{ color: '#211628' }}
            >
              {item.name}
            </div>
            <div
              className={isMini ? 'text-[10px] font-medium truncate' : 'text-[12px] font-medium'}
              style={{
                color:
                  item.tier === 'ssr'
                    ? '#8a6010'
                    : item.tier === 'r'
                      ? '#963868'
                      : '#4c6078',
              }}
            >
              ✦ {tierSubName} ✦
            </div>

            {!isMini && !item.isTrial && item.reward_type === 'digital' && item.id > 0 && (
              <div className="pt-1.5">
                <a
                  href={`/api/gacha/draws/${item.id}/download`}
                  onClick={(e) => e.stopPropagation()}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-medium transition-transform hover:scale-105"
                  style={{
                    background: '#1e1329',
                    color: tierColor,
                    border: '1px solid rgba(36, 26, 41, 0.25)',
                  }}
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{item.has_digital_file ? downloadReadyLabel : downloadPendingLabel}</span>
                </a>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

interface GachaCardPackModalProps {
  results: CardPackResultItem[];
  isTrial: boolean;
  lastCount: 1 | 10;
  hasPhysicalInResult: boolean;
  customerName: string | null;
  emblemUrl: string;
  packCoverImageUrl: string | null;
  packPrimaryColor: string;
  autoTearPack: boolean;
  enableSsrCutscene?: boolean;
  ssrCutsceneVideoUrl?: string | null;
  skipTearScene?: boolean;
  tiers: Record<
    GachaTier,
    {
      label: string;
      name: string;
      color: string;
      resultTitle: string;
      resultSubtitle: string;
    }
  >;
  copy: {
    packTopTag: string;
    packTitle: string;
    packSubtitle: string;
    packCountTemplate: string;
    packTearHint: string;
    cardOwnerPillTemplate: string;
    cardGuestPillLabel: string;
    packNextCardTemplate: string;
    packRevealAllLabel: string;
    ssrCutsceneSkipLabel?: string;
    sceneSkipLabel: string;
    trialResultNotice: string;
    prizePlaceholderLabel: string;
    downloadReadyLabel: string;
    downloadPendingLabel: string;
    againRealTemplate: string;
    againTrialTemplate: string;
    trialToRealButtonLabel: string;
    claimModalOpenButtonLabel: string;
    combineCartButtonLabel: string;
    closeResultButtonLabel: string;
  };
  onDrawAgain: () => void;
  onOpenTopup: () => void;
  onOpenClaim: () => void;
  onClose: () => void;
}

export function GachaSsrCutsceneOverlay({
  videoUrl,
  muted,
  skipLabel,
  onDone,
}: {
  videoUrl: string;
  muted: boolean;
  skipLabel: string;
  onDone: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const doneCalledRef = useRef(false);
  const [needsTapUnmute, setNeedsTapUnmute] = useState(false);

  const finishOnce = () => {
    if (doneCalledRef.current) return;
    doneCalledRef.current = true;
    onDone();
  };

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    el.currentTime = 0;
    el.muted = muted;
    el.volume = 0.92;
    const p = el.play();
    if (p && typeof p.catch === 'function') {
      p.catch(() => {
        // หากเบราว์เซอร์บล็อกเสียงอัตโนมัติ ให้เล่นแบบปิดเสียงทันทีเพื่อไม่ให้จอดำค้าง
        el.muted = true;
        if (!muted) setNeedsTapUnmute(true);
        el.play().catch(() => finishOnce());
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.muted = muted;
      if (muted) setNeedsTapUnmute(false);
    }
  }, [muted]);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === ' ') {
        e.preventDefault();
        finishOnce();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const overlayNode = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="คัทซีนรางวัลระดับสูงสุด"
      style={{
        position: 'fixed',
        inset: 0,
        width: '100vw',
        height: '100dvh',
        zIndex: 9999,
        background: '#000000',
        overflow: 'hidden',
      }}
    >
      <video
        ref={videoRef}
        src={videoUrl}
        playsInline
        preload="auto"
        onEnded={finishOnce}
        onError={finishOnce}
        className="select-none block"
        style={{
          position: 'fixed',
          inset: 0,
          width: '100vw',
          height: '100dvh',
          objectFit: 'cover',
          objectPosition: 'center',
        }}
      />

      {needsTapUnmute && (
        <button
          type="button"
          onClick={() => {
            if (videoRef.current) {
              videoRef.current.muted = false;
              videoRef.current.play().catch(() => {});
            }
            setNeedsTapUnmute(false);
          }}
          style={{ zIndex: 10001 }}
          className="fixed left-4 bottom-6 px-4 py-2 rounded-full border border-white/30 bg-black/70 text-xs text-white flex items-center gap-2 cursor-pointer backdrop-blur-md"
        >
          <Volume2 className="w-4 h-4 text-[#ffe89e]" />
          <span>แตะเพื่อเปิดเสียงคัทซีน</span>
        </button>
      )}

      <button
        type="button"
        onClick={finishOnce}
        className="fixed min-h-[42px] px-4 rounded-full border border-white/30 bg-black/55 hover:bg-white/20 text-xs sm:text-sm text-[#ece4da] cursor-pointer backdrop-blur-md transition-colors"
        style={{
          zIndex: 10001,
          right: 'max(16px, env(safe-area-inset-right, 0px))',
          top: 'max(14px, env(safe-area-inset-top, 0px))',
        }}
      >
        {skipLabel}
      </button>
    </div>
  );

  return typeof document !== 'undefined'
    ? createPortal(overlayNode, document.body)
    : overlayNode;
}

export function GachaCardPackModal({
  results,
  isTrial,
  lastCount,
  hasPhysicalInResult,
  customerName,
  emblemUrl,
  packCoverImageUrl,
  packPrimaryColor,
  autoTearPack,
  enableSsrCutscene = true,
  ssrCutsceneVideoUrl = '/art/gacha-ssr-cutscene.mp4',
  skipTearScene = false,
  tiers,
  copy,
  onDrawAgain,
  onOpenTopup,
  onOpenClaim,
  onClose,
}: GachaCardPackModalProps) {
  const [stage, setStage] = useState<'pack' | 'ripping' | 'ssr_video' | 'card' | 'grid'>(() =>
    skipTearScene ? (results.length > 1 ? 'grid' : 'card') : 'pack'
  );
  const [tearProgress, setTearProgress] = useState(0);
  const [cardIndex, setCardIndex] = useState(0);
  const [inspectedGridIdx, setInspectedGridIdx] = useState<number | null>(null);
  const [sfxMuted, setSfxMuted] = useState<boolean>(() => {
    try {
      return localStorage.getItem('xevie_gacha_sfx_muted') === '1';
    } catch {
      return false;
    }
  });

  const dragStartXRef = useRef<number | null>(null);
  const ripTimerRef = useRef<number | null>(null);

  const bestTier: GachaTier = useMemo(
    () =>
      results.reduce<GachaTier>(
        (best, r) => (TIER_ORDER.indexOf(r.tier) < TIER_ORDER.indexOf(best) ? r.tier : best),
        'n'
      ),
    [results]
  );

  useEffect(() => {
    if (!skipTearScene) {
      playPackSummonSfx(sfxMuted);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleMute = () => {
    setSfxMuted((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('xevie_gacha_sfx_muted', next ? '1' : '0');
      } catch {
        // ignore
      }
      return next;
    });
  };

  const shouldPlaySsrVideo =
    bestTier === 'ssr' && enableSsrCutscene !== false && Boolean(ssrCutsceneVideoUrl);

  const triggerTearOpen = () => {
    if (stage !== 'pack') return;
    setTearProgress(1);
    setStage('ripping');
    const firstTier = results[0]?.tier || bestTier;
    playPackRipBurstSfx(
      results.length === 1 ? firstTier : bestTier,
      sfxMuted,
      shouldPlaySsrVideo
    );
    ripTimerRef.current = window.setTimeout(() => {
      if (shouldPlaySsrVideo) {
        setStage('ssr_video');
      } else {
        setStage('card');
      }
    }, 660);
  };

  useEffect(() => {
    if (stage === 'pack' && autoTearPack) {
      const t = window.setTimeout(() => {
        triggerTearOpen();
      }, 950);
      return () => window.clearTimeout(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, autoTearPack]);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
      if (ripTimerRef.current) window.clearTimeout(ripTimerRef.current);
    };
  }, []);

  const advanceNextCard = () => {
    if (cardIndex < results.length - 1) {
      const nextIdx = cardIndex + 1;
      setCardIndex(nextIdx);
      playCardFlipSfx(results[nextIdx]?.tier || 'n', sfxMuted);
    } else {
      setStage('grid');
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (inspectedGridIdx !== null) {
          setInspectedGridIdx(null);
        } else if (stage === 'pack' || stage === 'ripping') {
          if (ripTimerRef.current) window.clearTimeout(ripTimerRef.current);
          setStage(results.length > 1 ? 'grid' : 'card');
        } else {
          onClose();
        }
      } else if (
        (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight') &&
        stage === 'pack'
      ) {
        e.preventDefault();
        triggerTearOpen();
      } else if (e.key === 'ArrowRight' && stage === 'card' && results.length > 1) {
        e.preventDefault();
        advanceNextCard();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, cardIndex, results.length, inspectedGridIdx, onClose, sfxMuted]);

  const handlePackPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (stage !== 'pack') return;
    dragStartXRef.current = e.clientX;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePackPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (stage !== 'pack' || dragStartXRef.current === null) return;
    const dx = Math.abs(e.clientX - dragStartXRef.current);
    const prog = Math.max(0, Math.min(1, dx / 135));
    setTearProgress(prog);
    if (prog >= 0.72) {
      dragStartXRef.current = null;
      triggerTearOpen();
    }
  };

  const handlePackPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (stage !== 'pack') return;
    const startX = dragStartXRef.current;
    dragStartXRef.current = null;
    if (startX === null) return;
    const dx = Math.abs(e.clientX - startX);
    if (dx < 14 || tearProgress >= 0.22) {
      triggerTearOpen();
    } else {
      setTearProgress(0);
    }
  };

  const activeCard =
    inspectedGridIdx !== null
      ? results[inspectedGridIdx]
      : results[Math.min(cardIndex, results.length - 1)];

  const ownerPillText = customerName
    ? fmt(copy.cardOwnerPillTemplate, { name: customerName })
    : copy.cardGuestPillLabel;

  const activeDotColor = activeCard
    ? tiers[activeCard.tier]?.color || '#d8c183'
    : tiers[bestTier]?.color || '#d8c183';

  const burstPalette = ['#ff85d0', '#ffe999', '#94f7e4', '#a6c8ff'];

  const modalNode = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="เปิดซองการ์ดกาชา"
      className="fixed inset-0 overflow-y-auto flex flex-col items-center justify-center p-4 sm:p-6"
      style={{
        zIndex: 9990,
        background:
          'radial-gradient(ellipse at 50% 44%, rgba(28, 12, 40, 0.96) 0%, rgba(4, 2, 9, 0.995) 75%)',
      }}
    >
      {/* โหลดคลิปคัทซีน SSR รอล่วงหน้าตั้งแต่ตอนโชว์ซอง เพื่อให้จังหวะซองขาดแล้วเล่นทันที 0ms */}
      {shouldPlaySsrVideo && stage === 'pack' && ssrCutsceneVideoUrl && (
        <video
          src={ssrCutsceneVideoUrl}
          preload="auto"
          muted
          playsInline
          aria-hidden="true"
          className="hidden"
        />
      )}

      {/* คัทซีนวิดีโอเต็มจอเมื่อสุ่มได้ของแรร์สุด (SSR) */}
      {stage === 'ssr_video' && ssrCutsceneVideoUrl && (
        <GachaSsrCutsceneOverlay
          videoUrl={ssrCutsceneVideoUrl}
          muted={sfxMuted}
          skipLabel={copy.ssrCutsceneSkipLabel || copy.sceneSkipLabel}
          onDone={() => {
            playCardFlipSfx('ssr', sfxMuted);
            setStage('card');
          }}
        />
      )}

      {/* แถบควบคุมมุมบน */}
      <div
        className={`fixed top-0 left-0 right-0 flex items-center justify-between px-4 sm:px-6 pointer-events-none ${
          stage === 'ssr_video' ? 'hidden' : ''
        }`}
        style={{ zIndex: 9995, paddingTop: 'max(14px, env(safe-area-inset-top, 0px))' }}
      >
        <div className="flex items-center gap-2 pointer-events-auto">
          <button
            type="button"
            onClick={() => {
              if (inspectedGridIdx !== null) {
                setInspectedGridIdx(null);
              } else {
                onClose();
              }
            }}
            aria-label="ปิด"
            className="w-11 h-11 rounded-full border border-white/15 bg-white/5 hover:bg-white/15 text-[#ece4da] flex items-center justify-center cursor-pointer backdrop-blur-md transition-colors"
          >
            <X className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={toggleMute}
            aria-label={sfxMuted ? 'เปิดเสียงเอฟเฟกต์' : 'ปิดเสียงเอฟเฟกต์'}
            title={sfxMuted ? 'เปิดเสียงเอฟเฟกต์ฉีกซอง' : 'ปิดเสียงเอฟเฟกต์ฉีกซอง'}
            className="w-11 h-11 rounded-full border border-white/15 bg-white/5 hover:bg-white/15 text-[#ece4da] flex items-center justify-center cursor-pointer backdrop-blur-md transition-colors"
          >
            {sfxMuted ? <VolumeX className="w-4 h-4 opacity-70" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>

        {/* ป้ายชื่อเจ้าของด้านบนสุดของการ์ด */}
        {(stage === 'card' || inspectedGridIdx !== null) && activeCard && (
          <div
            className="pointer-events-auto inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs sm:text-sm font-semibold shadow-xl gacha-holo-card-enter"
            style={{
              background: 'rgba(248, 243, 236, 0.96)',
              color: '#1e1426',
              border: '1px solid rgba(255,255,255,0.95)',
            }}
          >
            <span
              className="w-2.5 h-2.5 rounded-full shrink-0"
              style={{
                background:
                  activeCard.tier === 'ssr'
                    ? 'linear-gradient(135deg, #ff7ac6, #ffe07d, #7df2dc)'
                    : activeDotColor,
                boxShadow: `0 0 8px ${activeDotColor}`,
              }}
            />
            <span>{ownerPillText}</span>
          </div>
        )}

        <div className="pointer-events-auto">
          {(stage === 'pack' ||
            (stage === 'card' && results.length > 1 && inspectedGridIdx === null)) && (
            <button
              type="button"
              onClick={() => {
                if (ripTimerRef.current) window.clearTimeout(ripTimerRef.current);
                setStage(results.length > 1 ? 'grid' : 'card');
              }}
              className="min-h-[42px] px-4 rounded-full border border-white/25 bg-black/55 hover:bg-white/15 text-xs sm:text-sm text-[#ece4da] cursor-pointer backdrop-blur-md transition-colors"
            >
              {results.length > 1
                ? fmt(copy.packRevealAllLabel, { count: results.length })
                : copy.sceneSkipLabel}
            </button>
          )}
        </div>
      </div>

      {/* ==================== ระยะที่ 1 & 2: วงเวทย์ + ซองฟอยล์ + แสงดาบผ่าซองระเบิดประกาย ==================== */}
      {(stage === 'pack' || stage === 'ripping') && (
        <div className="relative my-auto flex flex-col items-center justify-center text-center py-12">
          {/* วงเวทย์เจ้าสาวผีหมุนช้าๆ ด้านหลังซองการ์ด */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[360px] sm:w-[460px] aspect-square flex items-center justify-center"
          >
            <div
              className="gacha-slow absolute inset-0 rounded-full border border-dashed"
              style={{
                borderColor:
                  bestTier === 'ssr'
                    ? 'rgba(240, 207, 138, 0.35)'
                    : 'rgba(217, 163, 187, 0.25)',
                boxShadow:
                  bestTier === 'ssr'
                    ? '0 0 90px rgba(240, 207, 138, 0.16)'
                    : '0 0 80px rgba(244, 139, 196, 0.14)',
              }}
            />
            <div
              className="absolute inset-[13%] rounded-full border"
              style={{ borderColor: 'rgba(154, 208, 255, 0.16)' }}
            />
          </div>

          {/* เอฟเฟกต์ลำแสงผ่าซอง + วงคลื่นกระแทก + ละอองดาวโฮโลแกรมกระจายตอนฉีกขาด! */}
          {stage === 'ripping' && (
            <>
              <div
                className="fixed inset-0 pointer-events-none z-[86]"
                style={{
                  background: `radial-gradient(circle at 50% 44%, rgba(255,255,255,0.92) 0%, ${
                    tiers[bestTier]?.color || '#f48bc4'
                  }77 30%, transparent 72%)`,
                }}
              />

              {/* ลำแสงคมมีดตัดผ่านหัวซอง */}
              <div
                aria-hidden="true"
                className="gacha-slash-beam pointer-events-none absolute z-[90] w-[420px] h-[6px] rounded-full"
                style={{
                  top: '26%',
                  background: 'linear-gradient(90deg, transparent, #ffffff, #ffe89e, transparent)',
                  boxShadow: '0 0 24px #ffffff, 0 0 48px #ff85d0',
                }}
              />

              {/* วงคลื่น Shockwave */}
              <div
                aria-hidden="true"
                className="gacha-shockwave-ring pointer-events-none absolute left-1/2 top-[34%] z-[88] w-[220px] h-[220px] rounded-full border-2"
                style={{
                  borderColor: tiers[bestTier]?.color || '#ffe89e',
                  boxShadow: `0 0 36px ${tiers[bestTier]?.color || '#ffe89e'}`,
                }}
              />

              {/* อนุภาคฟอยล์และดาว 4 แฉกกระจายรอบทิศ */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 top-[34%] z-[89]"
              >
                {BURST_PARTICLES.map((p, idx) => (
                  <span
                    key={idx}
                    className="gacha-burst-piece absolute block"
                    style={
                      {
                        '--bx': p.bx,
                        '--by': p.by,
                        '--br': p.br,
                        width: p.size,
                        height: p.size,
                        marginLeft: -p.size / 2,
                        marginTop: -p.size / 2,
                      } as React.CSSProperties
                    }
                  >
                    {p.isStar ? (
                      <svg viewBox="0 0 24 24" className="w-full h-full drop-shadow-[0_0_8px_#fff]">
                        <path
                          d="M12 0 C13 8 16 11 24 12 C16 13 13 16 12 24 C11 16 8 13 0 12 C8 11 11 8 12 0Z"
                          fill={burstPalette[p.colorIdx]}
                        />
                      </svg>
                    ) : (
                      <span
                        className="block w-full h-full rounded-[2px]"
                        style={{
                          background: burstPalette[p.colorIdx],
                          boxShadow: `0 0 10px ${burstPalette[p.colorIdx]}`,
                        }}
                      />
                    )}
                  </span>
                ))}
              </div>
            </>
          )}

          {/* ตัวซองการ์ดที่เอียง 3D ได้และปัดนิ้วฉีกได้ */}
          <div
            onPointerDown={handlePackPointerDown}
            onPointerMove={handlePackPointerMove}
            onPointerUp={handlePackPointerUp}
            className={`relative z-10 gacha-pack-enter touch-none ${
              stage === 'pack' ? 'cursor-grab active:cursor-grabbing' : ''
            }`}
          >
            <GachaBoosterPackGraphic
              primaryColor={packPrimaryColor}
              coverImageUrl={packCoverImageUrl}
              emblemUrl={emblemUrl}
              topTag={copy.packTopTag}
              title={copy.packTitle}
              subtitle={copy.packSubtitle}
              countText={fmt(copy.packCountTemplate, { count: results.length })}
              width={276}
              tearProgress={tearProgress}
              isRipped={stage === 'ripping'}
              showTearLine={stage === 'pack'}
              interactiveTilt={stage === 'pack'}
            />
          </div>

          <p
            aria-live="polite"
            className="relative z-10 mt-7 mb-0 px-4 py-1.5 rounded-full border border-white/15 bg-black/45 backdrop-blur-md text-xs sm:text-sm tracking-wide flex items-center justify-center gap-2"
            style={{ color: '#f3ece3' }}
          >
            <Sparkles className="w-4 h-4 text-[#f0cf8a] shrink-0" />
            <span>{copy.packTearHint}</span>
          </p>
        </div>
      )}

      {/* ==================== ระยะที่ 3: พลิกการ์ด 3 มิติเปิดเผยโฮโลแกรม ==================== */}
      {(stage === 'card' || inspectedGridIdx !== null) && activeCard && (
        <div className="my-auto w-full max-w-[540px] py-14 flex flex-col items-center text-center relative">
          {/* รัศมีแสงด้านหลังการ์ดกรณีได้ SSR */}
          {activeCard.tier === 'ssr' && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 top-[42%] -translate-x-1/2 -translate-y-1/2 w-[380px] h-[380px] rounded-full blur-3xl opacity-45"
              style={{
                background:
                  'conic-gradient(from 0deg, #ff7ac6, #ffe58f, #8cf7e4, #9ec5ff, #d69eff, #ff7ac6)',
              }}
            />
          )}

          {isTrial && (
            <div
              className="relative z-10 mb-3 px-3.5 py-1 rounded-full text-xs"
              style={{
                border: '1px dashed rgba(216, 193, 131, 0.55)',
                color: 'var(--g-gold)',
              }}
            >
              {copy.trialResultNotice}
            </div>
          )}

          <div
            key={`${activeCard.id}-${inspectedGridIdx ?? cardIndex}`}
            className="relative z-10 w-full gacha-card-flip-in"
          >
            <HolographicCollectibleCard
              item={activeCard}
              tierLabel={tiers[activeCard.tier]?.label || activeCard.tier.toUpperCase()}
              tierSubName={tiers[activeCard.tier]?.name || ''}
              tierColor={tiers[activeCard.tier]?.color || '#d8c183'}
              placeholderText={copy.prizePlaceholderLabel}
              downloadReadyLabel={copy.downloadReadyLabel}
              downloadPendingLabel={copy.downloadPendingLabel}
              size="large"
              onClick={
                inspectedGridIdx !== null
                  ? () => setInspectedGridIdx(null)
                  : results.length > 1
                    ? advanceNextCard
                    : undefined
              }
            />
          </div>

          <div className="relative z-10 mt-5 space-y-0.5">
            <div className="text-base sm:text-lg font-light tracking-wide text-[#ece4da]">
              {tiers[activeCard.tier]?.resultTitle}
            </div>
            <div className="text-xs sm:text-sm" style={{ color: 'var(--g-muted)' }}>
              {tiers[activeCard.tier]?.resultSubtitle}
            </div>
          </div>

          {inspectedGridIdx !== null ? (
            <div className="relative z-10 mt-6">
              <button
                type="button"
                onClick={() => setInspectedGridIdx(null)}
                className="gacha-btn-s min-h-[48px] px-7"
              >
                ← กลับไปดูสรุปทั้ง {results.length} ใบ
              </button>
            </div>
          ) : results.length > 1 ? (
            <div className="relative z-10 mt-6 flex flex-col items-center gap-3 w-full">
              <div className="flex items-center justify-center gap-1.5">
                {results.map((r, idx) => (
                  <span
                    key={idx}
                    className="h-1.5 rounded-full transition-all"
                    style={{
                      width: idx === cardIndex ? 22 : 6,
                      background:
                        idx <= cardIndex
                          ? tiers[r.tier]?.color || '#d8c183'
                          : 'rgba(255,255,255,0.2)',
                    }}
                  />
                ))}
              </div>

              <button
                type="button"
                onClick={advanceNextCard}
                className="gacha-pull main !min-h-[50px] !min-w-[210px] !text-base"
              >
                {cardIndex < results.length - 1
                  ? fmt(copy.packNextCardTemplate, {
                      current: cardIndex + 1,
                      total: results.length,
                    })
                  : fmt(copy.packRevealAllLabel, { count: results.length })}
              </button>
            </div>
          ) : (
            <div className="relative z-10 flex flex-wrap justify-center gap-3 mt-7">
              <button
                type="button"
                className="gacha-pull main"
                style={{ minWidth: 175, minHeight: 50, fontSize: 16 }}
                onClick={onDrawAgain}
              >
                {isTrial
                  ? fmt(copy.againTrialTemplate, { count: lastCount })
                  : fmt(copy.againRealTemplate, { count: lastCount })}
              </button>

              {isTrial ? (
                <button
                  type="button"
                  className="gacha-btn-s"
                  style={{ minHeight: 50, padding: '0 22px' }}
                  onClick={onOpenTopup}
                >
                  <Ticket className="w-4 h-4" />
                  <span>{copy.trialToRealButtonLabel}</span>
                </button>
              ) : (
                hasPhysicalInResult && (
                  <>
                    <button
                      type="button"
                      className="gacha-btn-s"
                      style={{ minHeight: 50, padding: '0 22px' }}
                      onClick={onOpenClaim}
                    >
                      <Package className="w-4 h-4" />
                      <span>{copy.claimModalOpenButtonLabel}</span>
                    </button>
                    <Link
                      to="/cart"
                      className="gacha-btn-s"
                      style={{
                        minHeight: 50,
                        padding: '0 22px',
                        color: 'var(--g-ash)',
                        borderColor: 'rgba(159, 180, 201, 0.5)',
                      }}
                    >
                      <span>{copy.combineCartButtonLabel}</span>
                    </Link>
                  </>
                )
              )}

              <button
                type="button"
                className="gacha-btn-s"
                style={{
                  minHeight: 50,
                  padding: '0 24px',
                  color: 'var(--g-ash)',
                  borderColor: 'rgba(159, 180, 201, 0.5)',
                }}
                onClick={onClose}
              >
                {copy.closeResultButtonLabel}
              </button>
            </div>
          )}
        </div>
      )}

      {/* ==================== ระยะที่ 4: สรุปครบ 10 ใบโฮโลแกรม ==================== */}
      {stage === 'grid' && inspectedGridIdx === null && (
        <div className="my-auto w-full max-w-[1000px] py-14 flex flex-col items-center text-center">
          {isTrial && (
            <div
              className="mb-2 px-3.5 py-1 rounded-full text-xs"
              style={{
                border: '1px dashed rgba(216, 193, 131, 0.55)',
                color: 'var(--g-gold)',
              }}
            >
              {copy.trialResultNotice}
            </div>
          )}

          <h2 className="mt-1 mb-1 text-[26px] sm:text-[32px] font-light tracking-[0.04em] text-[#ece4da]">
            {tiers[bestTier]?.resultTitle}
          </h2>
          <p className="m-0 mb-6 text-xs sm:text-sm" style={{ color: 'var(--g-muted)' }}>
            {tiers[bestTier]?.resultSubtitle} · แตะที่การ์ดใบใดก็ได้เพื่อส่องโฮโลแกรม 3 มิติขนาดเต็ม
          </p>

          <div className="grid w-full max-w-[960px] grid-cols-2 sm:grid-cols-5 gap-3 sm:gap-4 justify-center">
            {results.map((item, idx) => (
              <div
                key={`${item.id}-${idx}`}
                className="gacha-holo-card-enter"
                style={{ animationDelay: `${(idx * 0.06).toFixed(2)}s` }}
              >
                <HolographicCollectibleCard
                  item={item}
                  tierLabel={tiers[item.tier]?.label || item.tier.toUpperCase()}
                  tierSubName={tiers[item.tier]?.name || ''}
                  tierColor={tiers[item.tier]?.color || '#d8c183'}
                  placeholderText={copy.prizePlaceholderLabel}
                  downloadReadyLabel={copy.downloadReadyLabel}
                  downloadPendingLabel={copy.downloadPendingLabel}
                  size="mini"
                  onClick={() => {
                    playCardFlipSfx(item.tier, sfxMuted);
                    setInspectedGridIdx(idx);
                  }}
                />
              </div>
            ))}
          </div>

          <div className="flex flex-wrap justify-center gap-3.5 mt-8">
            <button
              type="button"
              className="gacha-pull main"
              style={{ minWidth: 180, minHeight: 52, fontSize: 17 }}
              onClick={onDrawAgain}
            >
              {isTrial
                ? fmt(copy.againTrialTemplate, { count: lastCount })
                : fmt(copy.againRealTemplate, { count: lastCount })}
            </button>

            {isTrial ? (
              <button
                type="button"
                className="gacha-btn-s"
                style={{ minHeight: 52, padding: '0 26px' }}
                onClick={onOpenTopup}
              >
                <Ticket className="w-4 h-4" />
                <span>{copy.trialToRealButtonLabel}</span>
              </button>
            ) : (
              hasPhysicalInResult && (
                <>
                  <button
                    type="button"
                    className="gacha-btn-s"
                    style={{ minHeight: 52, padding: '0 24px' }}
                    onClick={onOpenClaim}
                  >
                    <Package className="w-4 h-4" />
                    <span>{copy.claimModalOpenButtonLabel}</span>
                  </button>
                  <Link
                    to="/cart"
                    className="gacha-btn-s"
                    style={{
                      minHeight: 52,
                      padding: '0 24px',
                      color: 'var(--g-ash)',
                      borderColor: 'rgba(159, 180, 201, 0.5)',
                    }}
                  >
                    <span>{copy.combineCartButtonLabel}</span>
                  </Link>
                </>
              )
            )}

            <button
              type="button"
              className="gacha-btn-s"
              style={{
                minHeight: 52,
                padding: '0 26px',
                color: 'var(--g-ash)',
                borderColor: 'rgba(159, 180, 201, 0.5)',
              }}
              onClick={onClose}
            >
              {copy.closeResultButtonLabel}
            </button>
          </div>
        </div>
      )}
    </div>
  );

  return typeof document !== 'undefined'
    ? createPortal(modalNode, document.body)
    : modalNode;
}
