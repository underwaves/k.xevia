import React from 'react';
import { EtherealButterfly, SoulFireball, type SoulTone } from './SoulButterflyEffects';

/* ==========================================================================
   ของตกแต่งธีมเจ้าสาวผี (อ้างอิง design-reference/*.dc.html ทุกชิ้น)
   - โซ่ที่ขอบหน้า (#pChain)
   - เส้นชีพจร ECG เคลื่อนไหว (#ecg)
   - ไฟวิญญาณสีชมพูลอยขึ้นลง (#flame)
   - กุหลาบ (#rose)
   - ผีเสื้อ (#butterfly)
   - ประกายดาวทอง (#spark)
   ========================================================================== */

/** ประกายดาวทอง 4 แฉก (#spark) */
export function GoldSparkle({
  className,
  size,
}: {
  className?: string;
  size?: number;
}) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      className={`shrink-0 ${className ?? (size ? '' : 'w-[18px] h-[18px]')}`}
    >
      <path
        d="M12 0 C13 8 16 11 24 12 C16 13 13 16 12 24 C11 16 8 13 0 12 C8 11 11 8 12 0Z"
        fill="#f0cf8a"
      />
    </svg>
  );
}

/** ลูกไฟดวงวิญญาณลอยขึ้นลง (Hitodama / Soul Fireball แทนเปลวแบนเดิม) */
export function SpiritFlame({
  className = '',
  width = 34,
  height = 52,
  delayClass = '',
  tone,
  style,
}: {
  className?: string;
  width?: number;
  height?: number;
  delayClass?: '' | 'dc-flame-2' | 'dc-flame-3';
  tone?: SoulTone;
  style?: React.CSSProperties;
}) {
  const resolvedTone: SoulTone =
    tone ?? (delayClass === 'dc-flame-2' ? 'blue' : delayClass === 'dc-flame-3' ? 'gold' : 'pink');
  return (
    <SoulFireball
      width={width}
      height={height}
      tone={resolvedTone}
      style={style}
      className={`${delayClass} ${className}`}
    />
  );
}

/** ลูกตาสองสีเจ้าสาวผีฟุ้งละมุน ลอยขยับสมูทกลืนกับพื้นหลังมืด */
export function GothicRose({
  className = '',
  size = 56,
  tone = 'red',
  style,
}: {
  className?: string;
  size?: number;
  tone?: 'red' | 'blue';
  style?: React.CSSProperties;
}) {
  const src =
    tone === 'blue'
      ? '/art/ornament-eye-blue.webp?v=3'
      : '/art/ornament-eye-red.webp?v=3';
  const haloBg =
    tone === 'blue'
      ? 'radial-gradient(closest-side, rgba(154, 208, 255, 0.34) 0%, rgba(110, 155, 255, 0.14) 48%, rgba(110, 155, 255, 0) 96%)'
      : 'radial-gradient(closest-side, rgba(255, 111, 192, 0.36) 0%, rgba(214, 60, 120, 0.15) 48%, rgba(214, 60, 120, 0) 96%)';

  return (
    <span
      aria-hidden="true"
      style={{ width: size, height: size, ...style }}
      className={`inline-flex items-center justify-center pointer-events-none select-none overflow-visible ${className}`}
    >
      <span
        className={`relative w-full h-full flex items-center justify-center xevie-spirit-eye ${
          tone === 'blue' ? 'xevie-spirit-eye--blue' : ''
        }`}
      >
        <span
          className="absolute inset-[-32%] rounded-full pointer-events-none xevie-spirit-eye-halo"
          style={{ background: haloBg }}
        />
        <img
          src={src}
          alt=""
          className="relative w-[124%] h-[124%] max-w-none object-contain opacity-[0.92] block"
        />
      </span>
    </span>
  );
}

/** ผีเสื้อกระพริบปีกเรืองแสงสไตล์ Suichou (#butterfly) */
export function GothicButterfly({
  className = '',
  width = 46,
  height = 40,
  color = '#ffb3de',
  accent = '#f0cf8a',
  style,
}: {
  className?: string;
  width?: number;
  height?: number;
  color?: string;
  accent?: string;
  style?: React.CSSProperties;
}) {
  return (
    <EtherealButterfly
      color={color}
      accent={accent}
      glow
      flapDuration={0.68}
      sizeClass=""
      style={{ width, height, ...style }}
      className={className}
    />
  );
}

/** (เอาโซ่ออกตามคำขอ) คงฟังก์ชันว่างไว้เพื่อความเข้ากันได้ */
export function GothicSideChains(_props?: { insideFrame?: boolean }) {
  return null;
}

/** เส้นชีพจรหัวใจ (ECG) เคลื่อนไหว */
export function HeartbeatEcgLine({
  className = 'w-full h-[44px] sm:h-[64px]',
  stroke = '#ffb3de',
  strokeWidth = 3,
  variant = 'hero',
}: {
  className?: string;
  stroke?: string;
  strokeWidth?: number;
  variant?: 'hero' | 'track';
}) {
  const d =
    variant === 'track'
      ? 'M0 30 H170 L186 30 L196 8 L210 52 L222 20 L230 30 H380 L394 30 L404 6 L418 54 L430 22 L438 30 H600'
      : 'M0 40 H130 L148 40 L160 12 L176 68 L190 26 L200 40 H300 L316 40 L328 4 L346 76 L360 28 L372 40 H600';
  const viewBox = variant === 'track' ? '0 0 600 60' : '0 0 600 80';

  return (
    <svg
      aria-hidden="true"
      viewBox={viewBox}
      preserveAspectRatio="none"
      className={`block overflow-visible ${className}`}
    >
      <path
        className="dc-ecg dc-glow"
        d={d}
        pathLength={100}
        fill="none"
        stroke={stroke}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/* ---------- ไอคอน SVG ขนาดเล็กตรงตาม design-reference/*.dc.html ---------- */
export function DcCartIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <path d="M3 4h2l2.2 10.2a1 1 0 0 0 1 .8h8.6a1 1 0 0 0 1-.78L19.5 8H6" />
      <circle cx="9" cy="19" r="1.3" />
      <circle cx="17" cy="19" r="1.3" />
    </svg>
  );
}

export function DcHeartIcon({
  className = 'w-5 h-5',
  filled = false,
}: {
  className?: string;
  filled?: boolean;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth={filled ? '1.2' : '1.7'}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />
    </svg>
  );
}

export function DcDownloadIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19h14" />
    </svg>
  );
}

export function DcUploadIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <path d="M12 16V5M7.5 9.5 12 5l4.5 4.5M5 19h14" />
    </svg>
  );
}

export function DcPinIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <path d="M12 21s6-5.4 6-10a6 6 0 1 0-12 0c0 4.6 6 10 6 10z" />
      <circle cx="12" cy="11" r="2.2" />
    </svg>
  );
}

export function DcSearchIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <circle cx="11" cy="11" r="6.5" />
      <path d="m20 20-4.2-4.2" />
    </svg>
  );
}

export function DcArrowRightIcon({ className = 'w-[18px] h-[18px]' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

export function DcTrashIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13M10 11v6M14 11v6" />
    </svg>
  );
}

export function DcCheckIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </svg>
  );
}

/* ---------- ภาพสินค้าจริงจากโฟลเดอร์ Art สำหรับรายการ placeholder ---------- */
export function ProductPlaceholderArt({
  kind,
  label,
  alt,
}: {
  kind?: string;
  label?: string;
  alt: string;
}) {
  const artMap: Record<string, { src: string; mode: 'cover' | 'contain'; bg?: string }> = {
    mousepad: { src: '/art/promo-pastel-feast.webp', mode: 'cover' },
    standee: {
      src: '/art/chibi-standee.webp',
      mode: 'contain',
      bg: 'radial-gradient(220px 200px at 50% 55%, rgba(255, 111, 192, 0.28), transparent 72%), #12081c',
    },
    'standee-soldout': {
      src: '/art/hero-bride-reach.webp',
      mode: 'contain',
      bg: 'radial-gradient(220px 200px at 50% 55%, rgba(154, 208, 255, 0.2), transparent 72%), #12081c',
    },
    keychain: {
      src: '/art/chibi-keychain-1.webp',
      mode: 'contain',
      bg: 'radial-gradient(220px 200px at 50% 55%, rgba(240, 207, 138, 0.22), transparent 72%), #12081c',
    },
    'wallpaper-mobile': { src: '/art/promo-sweet-pillow.webp', mode: 'cover' },
    'wallpaper-desktop': { src: '/art/promo-gothic-chains.webp', mode: 'cover' },
  };

  const lowerLabel = (label || '').toLowerCase();
  const resolvedKind =
    kind && artMap[kind]
      ? kind
      : lowerLabel.includes('เมาส์') || lowerLabel.includes('มูสแพด')
        ? 'mousepad'
        : lowerLabel.includes('พวงกุญแจ')
          ? 'keychain'
          : lowerLabel.includes('สแตนดี้')
            ? 'standee'
            : undefined;

  const picked = resolvedKind ? artMap[resolvedKind] : undefined;

  if (picked) {
    return (
      <div
        className="w-full h-full relative flex items-center justify-center overflow-hidden"
        style={{ background: picked.bg || '#12081c' }}
      >
        <img
          src={picked.src}
          alt={alt}
          loading="lazy"
          className={
            picked.mode === 'cover'
              ? 'w-full h-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-[1.04]'
              : 'w-full h-full object-contain p-3 sm:p-4 transition-transform duration-500 ease-out group-hover:scale-[1.05]'
          }
        />
      </div>
    );
  }

  return (
    <div
      role="img"
      aria-label={alt}
      className="dc-placeholder-stripes w-full h-full flex flex-col items-center justify-center p-4 text-center select-none"
    >
      <img
        src="/art/loading-chibi.webp"
        alt=""
        loading="lazy"
        className="w-20 h-20 object-contain mb-2"
      />
      <span
        className="text-[12.5px] sm:text-[13.5px] leading-snug"
        style={{ color: 'var(--muted)' }}
      >
        {label || 'สินค้าเซวี่'}
      </span>
    </div>
  );
}

/* ---------- ตราสัญลักษณ์อย่างเป็นทางการของเซวี่จาก Art/กราฟิกอื่นๆ/logo+icon ---------- */
export function Bow({ className = 'w-12 h-8' }: { className?: string }) {
  return <GothicButterfly className={className} />;
}

export function FloralMark({ className = 'w-4 h-4' }: { className?: string }) {
  return <GoldSparkle className={className} />;
}

export function LaceEdge() {
  return null;
}

export function SpiritWisps() {
  return null;
}

export function XevieCrest({
  className = 'w-9 h-9',
}: {
  className?: string;
  color?: string;
}) {
  return (
    <img
      src="/art/xevie-crest-color.webp"
      alt=""
      aria-hidden="true"
      className={`object-contain shrink-0 select-none ${className}`}
    />
  );
}

export function XevieWordmarkLogo({
  src = '/art/xevie-logo.webp',
  alt = 'Xevie (เซวี่)',
  className = 'h-[48px] sm:h-[58px] w-auto',
}: {
  src?: string | null;
  alt?: string;
  className?: string;
}) {
  return (
    <span className="relative inline-flex items-center justify-center align-middle">
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -inset-x-5 -inset-y-3 rounded-full"
        style={{
          background:
            'radial-gradient(closest-side, rgba(255, 111, 192, 0.32) 0%, rgba(255, 111, 192, 0.1) 54%, rgba(255, 111, 192, 0) 96%)',
        }}
      />
      <img
        src={src || '/art/xevie-logo.webp'}
        alt={alt}
        className={`relative z-[1] block object-contain select-none ${className}`}
      />
    </span>
  );
}

export function GhostBrideHeroPlaceholder() {
  return <ProductPlaceholderArt label="ตัวละครเซวี่" alt="เซวี่ เจ้าสาวผี" />;
}

export function SectionFloralDivider({
  className = '',
  variant = 'roses',
}: {
  className?: string;
  variant?: 'roses' | 'heart';
}) {
  const maskUrl =
    variant === 'heart'
      ? "url('/art/ornament-filigree-heart.png')"
      : "url('/art/ornament-filigree-roses.png')";
  const sizeClasses =
    variant === 'heart'
      ? 'w-[220px] sm:w-[300px] h-[44px] sm:h-[58px]'
      : 'w-[260px] sm:w-[380px] h-[48px] sm:h-[70px]';

  return (
    <div aria-hidden="true" className={`flex items-center justify-center my-4 ${className}`}>
      <span
        className={`inline-block select-none pointer-events-none ${sizeClasses}`}
        style={{
          background:
            'linear-gradient(90deg, rgba(240, 207, 138, 0.55), rgba(255, 143, 208, 0.88), rgba(240, 207, 138, 0.55))',
          WebkitMaskImage: maskUrl,
          maskImage: maskUrl,
          WebkitMaskSize: 'contain',
          maskSize: 'contain',
          WebkitMaskRepeat: 'no-repeat',
          maskRepeat: 'no-repeat',
          WebkitMaskPosition: 'center',
          maskPosition: 'center',
          filter: 'drop-shadow(0 0 12px rgba(255, 111, 192, 0.35))',
        }}
      />
    </div>
  );
}

/** ฉากหลังโครงกระดูกซี่โครงเจ้าสาวผี + เถากุหลาบชมพูกอธิกตามภาพดีไซน์ต้นแบบ */
export function GothicRoseBackdrop({ showRibcage = true }: { showRibcage?: boolean }) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden z-[1] select-none"
    >
      {/* กุหลาบเถามุมซ้ายบน */}
      <img
        src="/art/ornament-rose-tl.png"
        alt=""
        className="absolute left-[2%] -top-3 w-[135px] sm:w-[185px] lg:w-[215px] h-auto opacity-[0.16]"
      />

      {/* โครงกระดูกซี่โครงสีขาวจางๆ โผล่จากขอบซ้ายช่วงบน */}
      {showRibcage && (
        <img
          src="/art/ornament-ribcage.png"
          alt=""
          className="hidden sm:block absolute left-0 top-[82px] lg:top-[74px] w-[360px] md:w-[480px] lg:w-[600px] xl:w-[680px] 2xl:w-[750px] h-auto -translate-x-[46%] opacity-[0.28]"
        />
      )}

      {/* พุ่มกุหลาบมุมซ้ายล่างของหน้า */}
      <img
        src="/art/ornament-rose-bl.png"
        alt=""
        className="absolute left-[1%] bottom-[84px] sm:bottom-[110px] w-[155px] sm:w-[230px] lg:w-[275px] h-auto opacity-[0.15]"
      />

      {/* พุ่มกุหลาบมุมขวาล่างของหน้า */}
      <img
        src="/art/ornament-rose-br.png"
        alt=""
        className="absolute right-[2%] bottom-[76px] sm:bottom-[96px] w-[185px] sm:w-[280px] lg:w-[340px] h-auto opacity-[0.17]"
      />
    </div>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  subtitle,
  align = 'center',
  action,
}: {
  eyebrow?: string;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  align?: 'center' | 'left';
  action?: React.ReactNode;
}) {
  if (align === 'left') {
    return (
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0 max-w-2xl">
          {eyebrow && <div className="xevie-eyebrow-italic">{eyebrow}</div>}
          <h2 className="mt-2 text-[28px] sm:text-[36px] font-semibold leading-tight">{title}</h2>
          {subtitle && (
            <p className="mt-2.5 text-[16px] leading-relaxed" style={{ color: 'var(--muted)' }}>
              {subtitle}
            </p>
          )}
        </div>
        {action}
      </div>
    );
  }

  return (
    <div className="text-center max-w-2xl mx-auto">
      {eyebrow && <div className="xevie-eyebrow-italic justify-center">{eyebrow}</div>}
      <h2 className="mt-2 text-[28px] sm:text-[40px] font-semibold leading-tight">{title}</h2>
      {subtitle && (
        <p className="mt-2.5 text-[16px] leading-relaxed" style={{ color: 'var(--muted)' }}>
          {subtitle}
        </p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function PageHeader({
  eyebrow,
  title,
  subtitle,
  children,
}: {
  eyebrow: string;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  chibiSrc?: string;
  chibiAlt?: string;
  children?: React.ReactNode;
}) {
  return (
    <header className="pt-8 sm:pt-10 pb-2">
      <div className="xevie-eyebrow-italic">{eyebrow}</div>
      <h1 className="mt-1.5 text-[32px] sm:text-[46px] font-semibold leading-[1.25]">{title}</h1>
      {subtitle && (
        <p className="mt-2.5 max-w-2xl text-[16px] sm:text-[17px] leading-[1.75]" style={{ color: 'var(--muted)' }}>
          {subtitle}
        </p>
      )}
      {children && <div className="mt-5">{children}</div>}
    </header>
  );
}
