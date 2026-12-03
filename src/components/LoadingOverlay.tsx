import React, { useEffect, useState } from 'react';
import { XevieCrest } from './GhostBrideOrnaments';

/** หน้าจอโหลดตอนเปิดเข้าเว็บ (แบบละมุนและไม่กินเวลานาน เคารพ reduced-motion) */
export function LoadingOverlay() {
  const [visible, setVisible] = useState(true);
  const [fading, setFading] = useState(false);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setVisible(false);
      return;
    }

    const t1 = window.setTimeout(() => setFading(true), 420);
    const t2 = window.setTimeout(() => setVisible(false), 760);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, []);

  if (!visible) return null;

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-40 flex flex-col items-center justify-center transition-opacity duration-300 ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      style={{ backgroundColor: 'var(--bg)' }}
    >
      <img
        src="/art/loading-chibi.webp"
        alt=""
        width={88}
        height={88}
        className="w-22 h-22 object-contain mb-2"
      />
      <XevieCrest className="w-8 h-8 mb-2" color="var(--gold)" />
      <span className="xevie-display text-5xl sm:text-6xl leading-none">Xevie</span>
      <span
        className="mt-3 text-xs tracking-[0.26em] uppercase"
        style={{ color: 'var(--gold-text)' }}
      >
        กำลังเปิดประตูห้องหอ...
      </span>
    </div>
  );
}
