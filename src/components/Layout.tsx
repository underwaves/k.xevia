import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useCart } from '@/context/CartContext';
import { useSite } from '@/context/SiteContext';
import {
  DcCartIcon,
  GoldSparkle,
  GothicRoseBackdrop,
  XevieCrest,
  XevieWordmarkLogo,
} from './GhostBrideOrnaments';
import { FloatingQuickDock } from './FloatingQuickDock';
import { AmbientSoulLayer } from './SoulButterflyEffects';
import { CardCursorEffects } from './CardCursorEffects';
import { Lock } from 'lucide-react';

interface NavItem {
  to: string;
  label: string;
  activeClass: 'is-active-pink' | 'is-active-blue' | 'is-active-gold';
  match: (pathname: string) => boolean;
}

const NAV_ITEMS: NavItem[] = [
  {
    to: '/',
    label: 'หน้าแรก',
    activeClass: 'is-active-pink',
    match: (p) => p === '/',
  },
  {
    to: '/story',
    label: 'ประวัติเจ้าสาว',
    activeClass: 'is-active-pink',
    match: (p) => p === '/story',
  },
  {
    to: '/wardrobe',
    label: 'ห้องแต่งตัว',
    activeClass: 'is-active-gold',
    match: (p) => p === '/wardrobe' || p === '/outfits',
  },
  {
    to: '/shop',
    label: 'ร้านค้า',
    activeClass: 'is-active-pink',
    match: (p) => p === '/shop' || p.startsWith('/products/'),
  },
  {
    to: '/gacha',
    label: 'สุ่มกาชา',
    activeClass: 'is-active-blue',
    match: (p) => p === '/gacha',
  },
  {
    to: '/events',
    label: 'อีเว้นท์',
    activeClass: 'is-active-gold',
    match: (p) => p === '/events' || p === '/event',
  },
  {
    to: '/gallery',
    label: 'ผลงาน',
    activeClass: 'is-active-pink',
    match: (p) => p === '/gallery' || p === '/artworks',
  },
  {
    to: '/notes',
    label: 'บอร์ดโน้ต',
    activeClass: 'is-active-gold',
    match: (p) => p === '/notes' || p === '/guestbook',
  },
  {
    to: '/wallpapers',
    label: 'วอลเปเปอร์ฟรี',
    activeClass: 'is-active-blue',
    match: (p) => p === '/wallpapers',
  },
  {
    to: '/track',
    label: 'เช็กพัสดุ',
    activeClass: 'is-active-blue',
    match: (p) => p === '/track',
  },
  {
    to: '/credits',
    label: 'เครดิตภาพ',
    activeClass: 'is-active-gold',
    match: (p) => p === '/credits' || p === '/artists',
  },
];

export function Layout({
  children,
  inert = false,
}: {
  children: React.ReactNode;
  inert?: boolean;
}) {
  const { totalItems } = useCart();
  const { config } = useSite();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname, location.search]);

  const isCartRoute = location.pathname === '/cart' || location.pathname === '/checkout';
  const isAdmin = location.pathname.startsWith('/admin');
  const isGacha = location.pathname === '/gacha';
  const allowFree = Boolean(config.features.enableFreeWallpapers);
  const allowGacha = Boolean(config.features.enableGacha);
  const gachaNavLabel = config.gacha?.navLabel || 'สุ่มกาชา';
  const visibleNavItems = NAV_ITEMS.filter((item) => {
    if (item.to === '/wallpapers' && !allowFree) return false;
    if (item.to === '/gacha' && !allowGacha) return false;
    return true;
  }).map((item) => (item.to === '/gacha' ? { ...item, label: gachaNavLabel } : item));

  return (
    <div
      className="relative min-h-screen min-h-[100dvh] flex flex-col overflow-x-clip"
      aria-hidden={inert || undefined}
      style={{
        background: isGacha
          ? '#06040a'
          : 'radial-gradient(900px 600px at 85% 8%, rgba(255, 95, 183, 0.22), transparent 70%), radial-gradient(700px 520px at 6% 30%, rgba(154, 208, 255, 0.14), transparent 70%), var(--bg)',
        color: 'var(--cream)',
      }}
    >
      {/* โครงกระดูกซี่โครงเจ้าสาวผี + เถากุหลาบชมพูกอธิกเป็นฉากหลังจางๆ (ซ่อนในหน้าแอดมินและหน้าสุ่มกาชาซึ่งมีฉากเฉพาะตัว) */}
      {!isAdmin && !isGacha && <GothicRoseBackdrop showRibcage />}

      {/* ผีเสื้อกระพริบปีกบินเลี้ยวอิสระ + ลูกไฟดวงวิญญาณลอยคลอทั่วห้องหอ (ซ่อนในหน้าแอดมินและหน้าสุ่มกาชา) */}
      {!isAdmin && !isGacha && <AmbientSoulLayer />}
      {!isAdmin && <CardCursorEffects />}

      {/* ส่วนหัวเมนูหลัก (จัดวางโลโก้ซ้าย เมนูกลาง ตะกร้าขวา ตามภาพต้นแบบรูปสุดท้าย) */}
      <header className="relative z-30 w-full">
        <div className="container-dc py-3.5 sm:py-5 flex items-center justify-between gap-3 sm:gap-6">
          <Link
            to="/"
            className="inline-flex items-center gap-2 sm:gap-2.5 min-h-[44px] shrink-0"
            aria-label={`${config.brand.nameEn || 'Xevie'} หน้าแรก`}
          >
            <XevieCrest className="w-9 h-9 sm:w-11 sm:h-11" />
            <XevieWordmarkLogo
              src={config.brand.logoUrl}
              alt={config.brand.nameEn || 'Xevie'}
              className="h-[42px] sm:h-[52px] w-auto"
            />
          </Link>

          {/* เมนูหลักบนจอเดสก์ท็อป */}
          <nav
            aria-label="เมนูหลัก"
            className="hidden lg:flex flex-wrap items-center gap-1"
          >
            {visibleNavItems.map((item) => {
              const active = item.match(location.pathname);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  aria-current={active ? 'page' : undefined}
                  className={`dc-nav-link ${active ? item.activeClass : ''}`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* ปุ่มตะกร้าเดสก์ท็อป (แสดงเฉพาะจอใหญ่ lg ขึ้นไปเท่านั้น) */}
          <Link
            to="/cart"
            aria-label={`ตะกร้าสินค้า ${totalItems} ชิ้น`}
            className="!hidden lg:!inline-flex btn-s min-h-[44px] px-5 text-[15px]"
            style={
              isCartRoute
                ? { background: 'rgba(255, 111, 192, 0.16)' }
                : undefined
            }
          >
            <DcCartIcon className="w-5 h-5" />
            <span>ตะกร้า ({totalItems})</span>
          </Link>

          {/* ปุ่มตะกร้ากลม + ปุ่ม Hamburger บนมือถือ (ตรงตาม home-mobile-390.dc.html) */}
          <div className="flex lg:hidden items-center gap-2.5">
            <Link
              to="/cart"
              aria-label={`ตะกร้า ${totalItems} ชิ้น`}
              className="icon-btn"
              style={{
                color: 'var(--pink-soft)',
                borderColor: isCartRoute ? 'var(--pink)' : 'var(--line)',
              }}
            >
              <DcCartIcon className="w-[22px] h-[22px]" />
              <span
                className="absolute -top-1 -right-1 min-w-[20px] h-[20px] px-1 rounded-full text-[12px] font-bold inline-flex items-center justify-center"
                style={{
                  background: 'var(--pink)',
                  color: '#1a0716',
                }}
              >
                {totalItems}
              </span>
            </Link>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-menu"
              aria-label={mobileMenuOpen ? 'ปิดเมนู' : 'เปิดเมนู'}
              className="icon-btn"
            >
              {mobileMenuOpen ? (
                <svg
                  width="22"
                  height="22"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <path d="M6 6l12 12M18 6 6 18" />
                </svg>
              ) : (
                <svg
                  width="22"
                  height="22"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <path d="M4 7h16M4 12h16M4 17h16" />
                </svg>
              )}
            </button>
          </div>
        </div>

        {/* เมนูแบบย่อบนมือถือ */}
        {mobileMenuOpen && (
          <nav
            id="mobile-menu"
            aria-label="เมนูมือถือ"
            className="lg:hidden mx-4 mb-3 p-3 rounded-[22px] flex flex-col gap-1"
            style={{
              background: '#160a22',
              border: '1px solid var(--line)',
              boxShadow: '0 20px 50px rgba(0, 0, 0, 0.75)',
            }}
          >
            {visibleNavItems.map((item) => {
              const active = item.match(location.pathname);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  aria-current={active ? 'page' : undefined}
                  className={`flex items-center justify-between min-h-[48px] px-4 rounded-xl text-[16px] ${
                    active ? item.activeClass : ''
                  }`}
                  style={{
                    color: active ? undefined : 'var(--cream)',
                  }}
                >
                  <span>{item.label}</span>
                  {active && <GoldSparkle size={14} />}
                </Link>
              );
            })}
            <Link
              to="/cart"
              className="mt-1 btn-s w-full min-h-[48px] text-[15px]"
            >
              <DcCartIcon className="w-5 h-5" />
              <span>ตะกร้าของเจ้าสาว ({totalItems} ชิ้น)</span>
            </Link>

            {/* ลิงก์เข้าหน้าแอดมินเนียนๆ ในเมนูมือถือ */}
            <div className="pt-2 mt-1 border-t border-white/10 flex justify-center">
              <Link
                to="/admin"
                onClick={() => setMobileMenuOpen(false)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs opacity-45 hover:opacity-100 hover:text-[var(--pink-soft)] transition-opacity"
                style={{ color: 'var(--muted)' }}
              >
                <Lock className="w-3 h-3 text-[var(--gold-text)]" />
                <span>จัดการร้านค้า (Admin)</span>
              </Link>
            </div>
          </nav>
        )}
      </header>

      {/* เนื้อหาหลักของแต่ละหน้า */}
      <main className="relative z-10 flex-1">{children}</main>

      {/* ส่วนท้ายเว็บ (Footer Partial เดียวทุกหน้า พร้อมคำเตือน 18+ ตาม PROMPT.md) */}
      <footer
        className="relative z-10 mt-auto"
        style={{
          borderTop: '1px solid var(--line)',
          background: '#07030c',
        }}
      >
        <div className="container-dc py-9 sm:py-11 flex flex-wrap items-start justify-between gap-7 sm:gap-12">
          <div className="flex-1 basis-[280px] min-w-0">
            <div className="inline-flex items-center gap-3">
              <XevieCrest className="w-12 h-12 sm:w-14 sm:h-14" />
              <XevieWordmarkLogo
                src={config.brand.logoUrl}
                alt={config.brand.nameEn || 'Xevie'}
                className="h-[58px] sm:h-[68px] w-auto"
              />
            </div>
            <p
              className="mt-3 mb-0 text-[14px] sm:text-[15px] leading-[1.7] max-w-[360px]"
              style={{ color: 'var(--muted)' }}
            >
              {config.brand.tagline ||
                'เว็บไซต์ทางการสำหรับสินค้าและคอมมูนิตี้ของเซวี่ เจ้าสาวผี'}
            </p>
          </div>

          <div className="flex-1 basis-[220px] min-w-0 flex flex-col gap-1 text-[15px]">
            <h3
              className="m-0 mb-2 text-[17px] font-semibold"
              style={{ color: 'var(--gold)' }}
            >
              เมนู
            </h3>
            <div className="flex flex-wrap sm:flex-col gap-x-5 gap-y-1">
              <Link to="/story" className="py-1.5 inline-block hover:underline">
                ประวัติเจ้าสาว
              </Link>
              <Link to="/shop" className="py-1.5 inline-block hover:underline">
                ร้านค้า
              </Link>
              {allowGacha && (
                <Link to="/gacha" className="py-1.5 inline-block hover:underline">
                  {gachaNavLabel}
                </Link>
              )}
              <Link to="/events" className="py-1.5 inline-block hover:underline">
                อีเว้นท์ &amp; แจกของ
              </Link>
              <Link to="/gallery" className="py-1.5 inline-block hover:underline">
                ผลงานอาร์ต
              </Link>
              <Link to="/notes" className="py-1.5 inline-block hover:underline">
                บอร์ดโน้ตแฟนคลับ
              </Link>
              {allowFree && (
                <Link to="/wallpapers" className="py-1.5 inline-block hover:underline">
                  วอลเปเปอร์ฟรี
                </Link>
              )}
              <Link to="/track" className="py-1.5 inline-block hover:underline">
                เช็กพัสดุ
              </Link>
              <Link to="/credits" className="py-1.5 inline-block hover:underline">
                เครดิตภาพ
              </Link>
            </div>
          </div>

          <div className="flex-1 basis-[260px] min-w-0">
            <h3
              className="m-0 mb-2.5 text-[17px] font-semibold"
              style={{ color: 'var(--gold)' }}
            >
              ข้อควรทราบ (18+)
            </h3>
            <p
              className="m-0 text-[14px] sm:text-[15px] leading-[1.7]"
              style={{ color: 'var(--muted)' }}
            >
              เว็บนี้มีเนื้อหาและมุกสำหรับผู้ใหญ่ เหมาะสำหรับผู้มีอายุ 18 ปีขึ้นไปเท่านั้น
            </p>
          </div>
        </div>

        <div
          className="px-5 py-4 text-center text-[13px] sm:text-[14px] flex flex-wrap items-center justify-center gap-x-2 gap-y-1"
          style={{
            borderTop: '1px solid rgba(255, 143, 208, 0.15)',
            color: 'var(--muted)',
          }}
        >
          <span>© {config.brand.nameEn || 'Xevie'}</span>
          <span>·</span>
          <span>ภาพและตัวละครทั้งหมดเป็นของเจ้าของลิขสิทธิ์</span>
          <span>·</span>
          <span>สำหรับผู้มีอายุ 18 ปีขึ้นไป</span>
          <span className="opacity-30">·</span>
          <Link
            to="/admin"
            title="ระบบจัดการร้าน (สำหรับเจ้าของร้าน)"
            className="opacity-35 hover:opacity-100 text-[12px] inline-flex items-center gap-1 hover:text-[var(--pink-soft)] transition-all cursor-pointer"
          >
            <Lock className="w-3 h-3 text-[var(--gold-text)]" />
            <span>ผู้ดูแลร้าน</span>
          </Link>
        </div>
      </footer>

      {/* ปุ่มลอยเมนูลัดมุมขวาล่าง (ซ่อนในหน้าแอดมินและขณะเปิด Pop-up 18+) */}
      {!isAdmin && !inert && <FloatingQuickDock />}
    </div>
  );
}
