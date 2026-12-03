import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useCart } from '@/context/CartContext';
import { useSite } from '@/context/SiteContext';
import {
  DcCartIcon,
  DcSearchIcon,
  XevieCrest,
} from './GhostBrideOrnaments';
import { Dices, Gift, Lock, Images, Sparkles, StickyNote } from 'lucide-react';

function ArrowUpIcon({ className = 'w-5 h-5' }: { className?: string }) {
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
      <path d="M12 19V5M6 11l6-6 6 6" />
    </svg>
  );
}

function DiscordMiniIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <path d="M19.54 5.34A16.2 16.2 0 0 0 15.56 4.1a11.4 11.4 0 0 0-.5 1.03 15 15 0 0 0-6.12 0 11.4 11.4 0 0 0-.5-1.03 16.2 16.2 0 0 0-3.98 1.24C1.94 9.1 1.26 12.77 1.6 16.39a16.4 16.4 0 0 0 4.88 2.47c.4-.54.75-1.11 1.05-1.71a10.6 10.6 0 0 1-1.66-.8c.14-.1.28-.21.41-.32a11.6 11.6 0 0 0 11.44 0c.13.11.27.22.41.32-.53.32-1.09.59-1.66.8.3.6.65 1.17 1.05 1.71a16.4 16.4 0 0 0 4.88-2.47c.4-4.2-.68-7.84-2.86-11.05ZM8.68 14.17c-.95 0-1.73-.87-1.73-1.94s.76-1.95 1.73-1.95c.97 0 1.75.88 1.73 1.95 0 1.07-.76 1.94-1.73 1.94Zm6.64 0c-.95 0-1.73-.87-1.73-1.94s.76-1.95 1.73-1.95c.97 0 1.75.88 1.73 1.95 0 1.07-.76 1.94-1.73 1.94Z" />
    </svg>
  );
}

export function FloatingQuickDock() {
  const { totalItems } = useCart();
  const { config } = useSite();
  const location = useLocation();

  const [open, setOpen] = useState(false);
  const [cartBump, setCartBump] = useState(false);
  const prevCountRef = useRef(totalItems);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const discordSocial = config.socials.find(
    (s) => s.id === 'discord' && s.enabled && /^https?:\/\//i.test(s.url || '')
  );

  // ปิดเมนูลอยอัตโนมัติเมื่อเปลี่ยนหน้า
  useEffect(() => {
    setOpen(false);
  }, [location.pathname, location.search, location.hash]);

  // กระพริบเตือนเบา ๆ ที่ปุ่มลอยเมื่อหยิบของใส่ตะกร้าเพิ่ม
  useEffect(() => {
    if (totalItems > prevCountRef.current) {
      setCartBump(true);
      const t = window.setTimeout(() => setCartBump(false), 650);
      prevCountRef.current = totalItems;
      return () => window.clearTimeout(t);
    }
    prevCountRef.current = totalItems;
  }, [totalItems]);

  // ปิดเมื่อคลิกนอกกรอบ หรือกดปุ่ม Escape
  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (e: MouseEvent | TouchEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown, { passive: true });
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const handleScrollTop = () => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: prefersReduced ? 'auto' : 'smooth' });
    setOpen(false);
  };

  const pillBaseClass =
    'min-h-[46px] pl-4 pr-3.5 py-2 rounded-full inline-flex items-center gap-3 text-[14.5px] font-semibold no-underline cursor-pointer transition-all duration-200 hover:-translate-x-0.5 shadow-[0_10px_28px_rgba(0,0,0,0.65)] backdrop-blur-md';

  return (
    <div
      ref={containerRef}
      className="fixed right-4 sm:right-6 z-40 flex flex-col items-end gap-2.5"
      style={{ bottom: 'max(1rem, calc(env(safe-area-inset-bottom, 0px) + 0.75rem))' }}
    >
      {/* รายการปุ่มลัดเมื่อกางออก */}
      {open && (
        <div
          id="xevie-floating-menu"
          role="group"
          aria-label="ทางลัดห้องหอเซวี่"
          className="flex flex-col items-end gap-2.5 mb-0.5 xevie-page-enter"
        >
          {/* 1. เลื่อนกลับบนสุด */}
          <button
            type="button"
            onClick={handleScrollTop}
            className={pillBaseClass}
            style={{
              background: 'rgba(22, 10, 34, 0.95)',
              border: '1.5px solid rgba(240, 207, 138, 0.55)',
              color: 'var(--cream)',
            }}
          >
            <span>เลื่อนกลับบนสุด</span>
            <span
              className="w-8 h-8 rounded-full inline-flex items-center justify-center shrink-0"
              style={{
                background: 'rgba(240, 207, 138, 0.16)',
                color: 'var(--gold)',
              }}
            >
              <ArrowUpIcon className="w-[18px] h-[18px]" />
            </span>
          </button>

          {/* 2. เข้าห้องหอ Discord */}
          {discordSocial ? (
            <a
              href={discordSocial.url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setOpen(false)}
              className={pillBaseClass}
              style={{
                background: 'rgba(22, 10, 34, 0.95)',
                border: '1.5px solid rgba(154, 208, 255, 0.55)',
                color: 'var(--cream)',
              }}
            >
              <span>เข้าห้องหอ Discord</span>
              <span
                className="w-8 h-8 rounded-full inline-flex items-center justify-center shrink-0"
                style={{
                  background: 'rgba(154, 208, 255, 0.18)',
                  color: 'var(--blue)',
                }}
              >
                <DiscordMiniIcon className="w-[18px] h-[18px]" />
              </span>
            </a>
          ) : (
            <Link
              to="/#channels"
              onClick={() => setOpen(false)}
              className={pillBaseClass}
              style={{
                background: 'rgba(22, 10, 34, 0.95)',
                border: '1.5px solid rgba(154, 208, 255, 0.55)',
                color: 'var(--cream)',
              }}
            >
              <span>ช่องทางติดต่อ / Discord</span>
              <span
                className="w-8 h-8 rounded-full inline-flex items-center justify-center shrink-0"
                style={{
                  background: 'rgba(154, 208, 255, 0.18)',
                  color: 'var(--blue)',
                }}
              >
                <DiscordMiniIcon className="w-[18px] h-[18px]" />
              </span>
            </Link>
          )}

          {/* 3. สุ่มกาชาวิญญาณเจ้าสาว */}
          {config.features.enableGacha && (
            <Link
              to="/gacha"
              onClick={() => setOpen(false)}
              className={pillBaseClass}
              style={{
                background: 'rgba(22, 10, 34, 0.95)',
                border: '1.5px solid rgba(159, 180, 201, 0.6)',
                color: 'var(--cream)',
              }}
            >
              <span>{config.gacha?.navLabel || 'สุ่มกาชาวิญญาณ'}</span>
              <span
                className="w-8 h-8 rounded-full inline-flex items-center justify-center shrink-0"
                style={{
                  background: 'rgba(159, 180, 201, 0.2)',
                  color: '#d9a3bb',
                }}
              >
                <Dices className="w-[17px] h-[17px]" />
              </span>
            </Link>
          )}

          {/* 4. ห้องแต่งตัว & โมเดล */}
          <Link
            to="/wardrobe"
            onClick={() => setOpen(false)}
            className={pillBaseClass}
            style={{
              background: 'rgba(22, 10, 34, 0.95)',
              border: '1.5px solid rgba(240, 207, 138, 0.55)',
              color: 'var(--cream)',
            }}
          >
            <span>ห้องแต่งตัวเซวี่</span>
            <span
              className="w-8 h-8 rounded-full inline-flex items-center justify-center shrink-0"
              style={{
                background: 'rgba(240, 207, 138, 0.18)',
                color: 'var(--gold)',
              }}
            >
              <Sparkles className="w-[17px] h-[17px]" />
            </span>
          </Link>

          {/* 4. คลังผลงานอาร์ต */}
          <Link
            to="/gallery"
            onClick={() => setOpen(false)}
            className={pillBaseClass}
            style={{
              background: 'rgba(22, 10, 34, 0.95)',
              border: '1.5px solid rgba(255, 143, 208, 0.55)',
              color: 'var(--cream)',
            }}
          >
            <span>คลังผลงานอาร์ต</span>
            <span
              className="w-8 h-8 rounded-full inline-flex items-center justify-center shrink-0"
              style={{
                background: 'rgba(255, 111, 192, 0.18)',
                color: 'var(--pink-soft)',
              }}
            >
              <Images className="w-[17px] h-[17px]" />
            </span>
          </Link>

          {/* โซนอีเว้นท์ & แจกของ */}
          <Link
            to="/events"
            onClick={() => setOpen(false)}
            className={pillBaseClass}
            style={{
              background: 'rgba(22, 10, 34, 0.95)',
              border: '1.5px solid rgba(255, 111, 192, 0.55)',
              color: 'var(--cream)',
            }}
          >
            <span>โซนอีเว้นท์ &amp; แจกของ</span>
            <span
              className="w-8 h-8 rounded-full inline-flex items-center justify-center shrink-0"
              style={{
                background: 'rgba(255, 111, 192, 0.18)',
                color: 'var(--pink-soft)',
              }}
            >
              <Gift className="w-[17px] h-[17px]" />
            </span>
          </Link>

          {/* บอร์ดโน้ตแฟนคลับ */}
          <Link
            to="/notes"
            onClick={() => setOpen(false)}
            className={pillBaseClass}
            style={{
              background: 'rgba(22, 10, 34, 0.95)',
              border: '1.5px solid rgba(240, 207, 138, 0.55)',
              color: 'var(--cream)',
            }}
          >
            <span>บอร์ดโน้ตแฟนคลับ</span>
            <span
              className="w-8 h-8 rounded-full inline-flex items-center justify-center shrink-0"
              style={{
                background: 'rgba(240, 207, 138, 0.18)',
                color: 'var(--gold)',
              }}
            >
              <StickyNote className="w-[17px] h-[17px]" />
            </span>
          </Link>

          {/* 4. เช็กพัสดุ */}
          <Link
            to="/track"
            onClick={() => setOpen(false)}
            className={pillBaseClass}
            style={{
              background: 'rgba(22, 10, 34, 0.95)',
              border: '1.5px solid rgba(154, 208, 255, 0.55)',
              color: 'var(--cream)',
            }}
          >
            <span>เช็กพัสดุ</span>
            <span
              className="w-8 h-8 rounded-full inline-flex items-center justify-center shrink-0"
              style={{
                background: 'rgba(154, 208, 255, 0.18)',
                color: 'var(--blue)',
              }}
            >
              <DcSearchIcon className="w-[18px] h-[18px]" />
            </span>
          </Link>

          {/* 4. ตะกร้าสินค้า */}
          <Link
            to="/cart"
            onClick={() => setOpen(false)}
            className={pillBaseClass}
            style={{
              background:
                totalItems > 0
                  ? 'linear-gradient(135deg, #ff6fc0, #ff8acd)'
                  : 'rgba(22, 10, 34, 0.95)',
              border: '1.5px solid var(--pink)',
              color: totalItems > 0 ? '#1a0716' : 'var(--cream)',
              boxShadow:
                totalItems > 0
                  ? '0 10px 28px rgba(0,0,0,0.6), 0 0 24px rgba(255, 111, 192, 0.45)'
                  : undefined,
            }}
          >
            <span>ตะกร้าสินค้า ({totalItems})</span>
            <span
              className="w-8 h-8 rounded-full inline-flex items-center justify-center shrink-0"
              style={{
                background:
                  totalItems > 0 ? 'rgba(26, 7, 22, 0.16)' : 'rgba(255, 111, 192, 0.18)',
                color: totalItems > 0 ? '#1a0716' : 'var(--pink-soft)',
              }}
            >
              <DcCartIcon className="w-[18px] h-[18px]" />
            </span>
          </Link>

          {/* 5. เข้าจัดการร้าน (แอดมินเนียนๆ) */}
          <Link
            to="/admin"
            onClick={() => setOpen(false)}
            className={pillBaseClass}
            style={{
              background: 'rgba(15, 6, 24, 0.92)',
              border: '1px dashed rgba(255, 111, 192, 0.35)',
              color: 'var(--text-muted)',
              fontSize: '13.5px',
            }}
          >
            <span className="opacity-75">จัดการร้าน (Admin)</span>
            <span
              className="w-8 h-8 rounded-full inline-flex items-center justify-center shrink-0"
              style={{
                background: 'rgba(255, 111, 192, 0.12)',
                color: 'var(--pink-soft)',
              }}
            >
              <Lock className="w-[15px] h-[15px]" />
            </span>
          </Link>
        </div>
      )}

      {/* ปุ่มลอยหลัก (พับ/กางเมนู) */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="xevie-floating-menu"
        aria-label={
          open
            ? 'ปิดเมนูลัด'
            : totalItems > 0
              ? `เปิดเมนูลัด (มีสินค้าในตะกร้า ${totalItems} ชิ้น)`
              : 'เปิดเมนูลัดห้องหอเซวี่'
        }
        className={`relative w-[56px] h-[56px] sm:w-[60px] sm:h-[60px] rounded-full inline-flex items-center justify-center cursor-pointer transition-transform duration-200 hover:scale-105 ${
          cartBump ? 'scale-110' : ''
        }`}
        style={{
          background: open
            ? 'linear-gradient(145deg, #351548, #160a22)'
            : 'linear-gradient(145deg, #2b113b, #12071c)',
          border: open ? '1.5px solid var(--gold)' : '1.5px solid var(--pink)',
          color: 'var(--cream)',
          boxShadow: open
            ? '0 10px 30px rgba(0, 0, 0, 0.75), 0 0 24px rgba(240, 207, 138, 0.35)'
            : '0 10px 30px rgba(0, 0, 0, 0.75), 0 0 26px rgba(255, 111, 192, 0.45)',
        }}
      >
        {open ? (
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        ) : (
          <XevieCrest className="w-10 h-10 sm:w-11 sm:h-11 block" />
        )}

        {/* ป้ายแจ้งจำนวนของในตะกร้าบนปุ่มหลักเมื่อพับอยู่ */}
        {!open && totalItems > 0 && (
          <span
            className="absolute -top-1 -right-1 min-w-[22px] h-[22px] px-1.5 rounded-full text-[12px] font-bold inline-flex items-center justify-center"
            style={{
              background: 'var(--pink)',
              color: '#1a0716',
              border: '2px solid #12071c',
              boxShadow: '0 0 12px rgba(255, 111, 192, 0.65)',
            }}
          >
            {totalItems}
          </span>
        )}
      </button>
    </div>
  );
}
