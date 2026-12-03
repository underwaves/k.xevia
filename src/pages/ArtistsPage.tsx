import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useSite } from '@/context/SiteContext';
import type { CreditEntry } from '@/types';
import {
  DcArrowRightIcon,
  SectionFloralDivider,
  SpiritFlame,
} from '@/components/GhostBrideOrnaments';

interface DisplayCredit {
  id: string | number;
  role: string;
  who: string;
  text: string;
  url: string | null;
  image_url?: string | null;
  icon: 'brush' | 'bone' | 'type' | 'code';
  tint: string;
  tintBg: string;
}

const TINTS = [
  { tint: '#ffb3de', tintBg: 'rgba(255, 111, 192, 0.16)' },
  { tint: '#9ad0ff', tintBg: 'rgba(154, 208, 255, 0.16)' },
  { tint: '#f0cf8a', tintBg: 'rgba(240, 207, 138, 0.16)' },
];

const FALLBACK_CREDITS: Array<{
  role: string;
  who: string;
  icon: 'brush' | 'bone' | 'type' | 'code';
  text: string;
}> = [
  {
    role: 'นักวาดตัวละคร',
    who: '[ชื่อนักวาด]',
    icon: 'brush',
    text: 'ออกแบบและวาดตัวละครเซวี่ เจ้าสาวผี รวมถึงภาพหลักที่ใช้ในเว็บไซต์',
  },
  {
    role: 'ผู้ทำโมเดลขยับได้',
    who: '[ชื่อผู้ทำโมเดล]',
    icon: 'bone',
    text: 'ทำโมเดลให้เซวี่ขยับ กระพริบตา และมีชีวิตชีวาในสตรีม',
  },
  {
    role: 'นักวาดวอลเปเปอร์',
    who: '[ชื่อนักวาด]',
    icon: 'brush',
    text: 'ภาพวอลเปเปอร์ฟรีและภาพสินค้าที่วางจำหน่ายในห้องหอ',
  },
  {
    role: 'ออกแบบโลโก้',
    who: '[ชื่อนักออกแบบ]',
    icon: 'type',
    text: 'โลโก้ตัวอักษรและองค์ประกอบกราฟิกของแบรนด์เซวี่',
  },
  {
    role: 'พัฒนาเว็บไซต์',
    who: '[ชื่อผู้พัฒนาเว็บ]',
    icon: 'code',
    text: 'ออกแบบและพัฒนาเว็บไซต์ห้องหอของเซวี่',
  },
];

function inferRoleMeta(role: string): {
  icon: 'brush' | 'bone' | 'type' | 'code';
  placeholderWho: string;
  defaultText: string;
} {
  const r = role.toLowerCase();
  if (r.includes('โมเดล') || r.includes('ริก') || r.includes('rig') || r.includes('live2d')) {
    return {
      icon: 'bone',
      placeholderWho: '[ชื่อผู้ทำโมเดล]',
      defaultText: 'ทำโมเดลให้เซวี่ขยับ กระพริบตา และมีชีวิตชีวาในสตรีม',
    };
  }
  if (r.includes('โลโก้') || r.includes('logo') || r.includes('กราฟิก')) {
    return {
      icon: 'type',
      placeholderWho: '[ชื่อนักออกแบบ]',
      defaultText: 'โลโก้ตัวอักษรและองค์ประกอบกราฟิกของแบรนด์เซวี่',
    };
  }
  if (r.includes('เว็บ') || r.includes('web') || r.includes('พัฒนา')) {
    return {
      icon: 'code',
      placeholderWho: '[ชื่อผู้พัฒนาเว็บ]',
      defaultText: 'ออกแบบและพัฒนาเว็บไซต์ห้องหอของเซวี่',
    };
  }
  if (r.includes('wallpaper') || r.includes('วอลเปเปอร์') || r.includes('สินค้า')) {
    return {
      icon: 'brush',
      placeholderWho: '[ชื่อนักวาด]',
      defaultText: 'ภาพวอลเปเปอร์ฟรีและภาพสินค้าที่วางจำหน่ายในห้องหอ',
    };
  }
  return {
    icon: 'brush',
    placeholderWho: '[ชื่อนักวาด]',
    defaultText: 'ออกแบบและวาดตัวละครเซวี่ เจ้าสาวผี รวมถึงภาพหลักที่ใช้ในเว็บไซต์',
  };
}

function CreditRoleIcon({ kind }: { kind: 'brush' | 'bone' | 'type' | 'code' }) {
  const common = {
    width: 28,
    height: 28,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.7,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true as const,
  };
  if (kind === 'bone') {
    return (
      <svg {...common}>
        <circle cx="12" cy="7" r="3" />
        <path d="M6 20v-2a6 6 0 0 1 12 0v2M3 12l3-1M21 12l-3-1" />
      </svg>
    );
  }
  if (kind === 'type') {
    return (
      <svg {...common}>
        <path d="M5 6V4h14v2M12 4v16M9 20h6" />
      </svg>
    );
  }
  if (kind === 'code') {
    return (
      <svg {...common}>
        <path d="m8 7-5 5 5 5M16 7l5 5-5 5M14 4l-4 16" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <path d="M4 20c3 0 5-1.2 5-3.5a2.5 2.5 0 0 0-5 0C4 18.5 3.4 19.4 4 20zM9.5 15.5 19 6a2 2 0 0 0-2.8-2.8L7 12.5" />
    </svg>
  );
}

function ExternalIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M14 4h6v6M20 4 10 14M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
    </svg>
  );
}

export function ArtistsPage() {
  const { config } = useSite();
  const location = useLocation();
  const navigate = useNavigate();
  const [entries, setEntries] = useState<CreditEntry[] | null>(null);

  // รองรับลิงก์บุ๊กมาร์กเดิม /credits#art-archive ให้ส่งต่อไปหน้า /gallery ที่แยกออกมาแล้ว
  useEffect(() => {
    if (location.hash === '#art-archive') {
      navigate('/gallery', { replace: true });
    }
  }, [location.hash, navigate]);

  useEffect(() => {
    let mounted = true;
    fetch('/api/credits')
      .then((r) => (r.ok ? r.json() : { credits: [] }))
      .then((data) => {
        if (mounted && Array.isArray(data.credits) && data.credits.length > 0) {
          setEntries(data.credits);
        } else if (mounted) {
          setEntries([]);
        }
      })
      .catch(() => {
        if (mounted) setEntries([]);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const displayCredits: DisplayCredit[] =
    entries && entries.length > 0
      ? entries.map((e, idx) => {
          const palette = TINTS[idx % TINTS.length];
          const meta = inferRoleMeta(e.role);
          const hasName = Boolean(e.artist_name && e.artist_name.trim());
          return {
            id: e.id,
            role: e.role,
            who: hasName ? e.artist_name!.trim() : meta.placeholderWho,
            text: meta.defaultText,
            url: e.profile_url && /^https?:\/\//i.test(e.profile_url) ? e.profile_url : null,
            image_url: e.image_url || null,
            icon: meta.icon,
            ...palette,
          };
        })
      : FALLBACK_CREDITS.map((f, idx) => ({
          id: `fb-${idx}`,
          role: f.role,
          who: f.who,
          text: f.text,
          url: null,
          icon: f.icon,
          ...TINTS[idx % TINTS.length],
        }));

  const archiveCopy = config.artArchive;

  return (
    <div className="container-dc pt-8 pb-16 sm:pb-[104px]">
      {/* หัวข้อหน้าเครดิต */}
      <div className="relative text-center max-w-[760px] mx-auto mb-10 sm:mb-[56px]">
        <SpiritFlame
          width={28}
          height={42}
          tone="pink"
          className="hidden sm:inline-block absolute left-0 top-5"
        />
        <SpiritFlame
          width={22}
          height={34}
          tone="pink"
          delayClass="dc-flame-2"
          className="hidden sm:inline-block absolute right-0 top-12"
        />

        <SectionFloralDivider variant="roses" className="!mt-0 !mb-2" />

        <div className="font-cormorant text-[20px] sm:text-[22px]" style={{ color: 'var(--gold)' }}>
          with thanks to the artists
        </div>
        <h1 className="mt-1.5 mb-3.5 text-[30px] sm:text-[46px] font-semibold leading-[1.25]">
          เครดิตภาพและผู้สร้างสรรค์
        </h1>
        <p
          className="m-0 text-[16px] sm:text-[17px] leading-[1.75]"
          style={{ color: 'var(--muted)' }}
        >
          ผลงานทุกชิ้นของเซวี่เกิดจากฝีมือของศิลปินและทีมงาน ขอขอบคุณทุกคนที่ช่วยปลุกเจ้าสาวผีขึ้นมามีชีวิต
        </p>
      </div>

      {/* กริดการ์ดเครดิตนักวาด */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
        {displayCredits.map((c, idx) => {
          const toneClass =
            idx % 3 === 1
              ? 'xevie-hover-card--blue'
              : idx % 3 === 2
                ? 'xevie-hover-card--gold'
                : '';
          return (
          <article
            key={c.id}
            className={`xevie-hover-card ${toneClass} group p-6 sm:p-7 rounded-[26px] flex flex-col gap-4`}
            style={{
              background: 'var(--card)',
              border: '1px solid var(--line)',
            }}
          >
            <div className="flex items-center gap-3.5">
              {c.image_url ? (
                <div className="w-[56px] h-[56px] shrink-0 rounded-2xl overflow-hidden border border-white/15 bg-black/40">
                  <img
                    src={c.image_url}
                    alt={c.who}
                    className="w-full h-full object-cover"
                  />
                </div>
              ) : (
                <span
                  className="w-[56px] h-[56px] shrink-0 rounded-full inline-flex items-center justify-center"
                  style={{ background: c.tintBg, color: c.tint }}
                >
                  <CreditRoleIcon kind={c.icon} />
                </span>
              )}
              <div className="min-w-0">
                <div className="text-[14px] font-semibold" style={{ color: c.tint }}>
                  {c.role}
                </div>
                <div className="mt-0.5 text-[20px] sm:text-[22px] font-semibold truncate">
                  {c.who}
                </div>
              </div>
            </div>

            <p className="m-0 text-[15px] leading-[1.7]" style={{ color: 'var(--muted)' }}>
              {c.text}
            </p>

            <div className="flex flex-wrap gap-2.5 mt-auto pt-1">
              {c.url ? (
                <a
                  href={c.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-s min-h-[44px] px-5 text-[15px]"
                  style={{ borderColor: c.tint, color: c.tint }}
                >
                  <span>ดูผลงาน</span>
                  <ExternalIcon />
                </a>
              ) : (
                <Link
                  to="/gallery"
                  className="btn-s min-h-[44px] px-5 text-[15px]"
                  style={{ borderColor: c.tint, color: c.tint }}
                >
                  <span>ชมคลังผลงานอาร์ต</span>
                  <DcArrowRightIcon className="w-4 h-4" />
                </Link>
              )}
            </div>
          </article>
          );
        })}
      </div>

      {/* การ์ดลิงก์เชื่อมไปหน้าคลังผลงานอาร์ตที่แยกออกมา */}
      <div className="mt-14 sm:mt-16 double-gold-outer">
        <div className="double-gold-inner p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-5 sm:gap-8">
          <div className="flex-1 basis-[380px] min-w-0">
            <div className="font-cormorant text-[19px]" style={{ color: 'var(--gold)' }}>
              {archiveCopy?.eyebrow || 'official art archive'}
            </div>
            <h2 className="m-0 mt-1 mb-2 text-[23px] sm:text-[26px] font-semibold">
              {archiveCopy?.heading || 'คลังผลงานอาร์ตของเซวี่'}
            </h2>
            <p className="m-0 text-[15px] leading-[1.75]" style={{ color: 'var(--muted)' }}>
              เปิดชมภาพโปรโมท ตัวละคร จิบิพวงกุญแจ และกราฟิกทางการทั้งหมดในหน้าคลังผลงานอาร์ตโดยเฉพาะ
            </p>
          </div>
          <Link to="/gallery" className="btn-p min-h-[48px] w-full sm:w-auto shrink-0">
            <span>ไปหน้าผลงานอาร์ต</span>
            <DcArrowRightIcon className="w-[18px] h-[18px]" />
          </Link>
        </div>
      </div>
    </div>
  );
}
