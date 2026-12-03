import React from 'react';
import type { SocialLinkConfig } from '@/config/site.config';
import { DcArrowRightIcon } from './GhostBrideOrnaments';

interface ChannelDisplayCard {
  key: string;
  name: string;
  note: string;
  tint: string;
  href: string;
  external: boolean;
}

/**
 * การ์ดช่องทางติดตามเซวี่ (อ้างอิง home.dc.html และ home-mobile-390.dc.html)
 * - จอคอม: การ์ดเรียงแนวนอนกึ่งกลาง
 * - มือถือ: การ์ดเต็มแถวพร้อมลูกศรขวา
 */
export function SocialButtons({
  socials,
  compact = false,
}: {
  socials: SocialLinkConfig[];
  compact?: boolean;
}) {
  const findUrl = (id: SocialLinkConfig['id']): string => {
    const found = socials.find((s) => s.id === id && s.enabled);
    const raw = found?.url?.trim() || '';
    return /^https?:\/\//i.test(raw) ? raw : '#';
  };

  // จัดกลุ่มตามต้นแบบ home.dc.html (5 การ์ดหลัก) พร้อมเชื่อมลิงก์จริงจาก config.socials
  const xUrl = findUrl('x');
  const fbUrl = findUrl('facebook');
  const ttUrl = findUrl('tiktok');
  const dailyUrl = xUrl !== '#' ? xUrl : fbUrl !== '#' ? fbUrl : ttUrl;

  const cards: ChannelDisplayCard[] = [
    {
      key: 'youtube',
      name: 'YouTube',
      note: 'คลิปและไลฟ์',
      tint: '#ffb3de',
      href: findUrl('youtube'),
      external: findUrl('youtube') !== '#',
    },
    {
      key: 'discord',
      name: 'Discord',
      note: 'ห้องหอของเซวี่ 18+',
      tint: '#9ad0ff',
      href: findUrl('discord'),
      external: findUrl('discord') !== '#',
    },
    {
      key: 'gank',
      name: 'Gank',
      note: 'คอนเทนต์พิเศษ',
      tint: '#f0cf8a',
      href: findUrl('gank'),
      external: findUrl('gank') !== '#',
    },
    {
      key: 'fansly',
      name: 'Fansly',
      note: 'คอนเทนต์พิเศษ',
      tint: '#ffb3de',
      href: findUrl('fansly'),
      external: findUrl('fansly') !== '#',
    },
    {
      key: 'daily',
      name: 'X · Facebook · TikTok',
      note: 'ข่าวสารประจำวัน',
      tint: '#9ad0ff',
      href: dailyUrl,
      external: dailyUrl !== '#',
    },
  ];

  return (
    <div
      className={
        compact
          ? 'flex flex-wrap gap-2.5'
          : 'flex flex-col sm:flex-row sm:flex-wrap sm:justify-center gap-2.5 sm:gap-3.5 w-full'
      }
    >
      {cards.map((c) => (
        <a
          key={c.key}
          href={c.href === '#' ? '#channels' : c.href}
          target={c.external ? '_blank' : undefined}
          rel={c.external ? 'noopener noreferrer' : undefined}
          className="flex sm:inline-flex items-center sm:items-start justify-between sm:justify-center sm:flex-col gap-3 sm:gap-0.5 w-full sm:w-auto sm:min-w-[168px] min-h-[56px] px-[18px] sm:px-[22px] py-[14px] rounded-[16px] sm:rounded-[18px] text-left box-border transition-transform duration-150 hover:-translate-y-0.5"
          style={{
            background: '#10061a',
            border: `1.5px solid ${c.tint}`,
            color: 'var(--cream)',
          }}
        >
          <span className="min-w-0">
            <span
              className="block text-[16px] sm:text-[17px] font-semibold leading-snug"
              style={{ color: c.tint }}
            >
              {c.name}
            </span>
            <span
              className="block text-[13px] leading-snug mt-0.5"
              style={{ color: 'var(--muted)' }}
            >
              {c.note}
            </span>
          </span>
          <span className="sm:hidden shrink-0" style={{ color: c.tint }}>
            <DcArrowRightIcon className="w-[18px] h-[18px]" />
          </span>
        </a>
      ))}
    </div>
  );
}
