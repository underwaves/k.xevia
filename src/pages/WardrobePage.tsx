import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  Lock,
  Maximize2,
  Palette,
  Sparkles,
  Unlock,
  X,
} from 'lucide-react';
import { DEFAULT_SITE_CONFIG, type WardrobeOutfitSlot } from '@/config/site.config';
import { useSite } from '@/context/SiteContext';
import {
  GoldSparkle,
  GothicButterfly,
  GothicRose,
  SectionFloralDivider,
  SpiritFlame,
} from '@/components/GhostBrideOrnaments';

function isVideoMedia(url: string): boolean {
  return /\.(mp4|webm|mov)(\?.*)?$/i.test(url || '');
}

function ensureInlineMutedVideo(el: HTMLVideoElement | null) {
  if (!el) return;
  el.defaultMuted = true;
  el.muted = true;
  el.playsInline = true;
  el.setAttribute('muted', '');
  el.setAttribute('playsinline', '');
  el.setAttribute('webkit-playsinline', '');
  const p = el.play();
  if (p && typeof p.catch === 'function') {
    p.catch(() => {});
  }
}

/** ลวดลายโซ่ไขว้กอธิกสำหรับบานหน้าต่างชุดที่ยังล็อกอยู่ */
function WindowChainsOverlay() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 160 220"
      preserveAspectRatio="none"
      className="absolute inset-0 w-full h-full pointer-events-none opacity-45"
    >
      <line
        x1="8"
        y1="28"
        x2="152"
        y2="196"
        stroke="#f0cf8a"
        strokeWidth="2.2"
        strokeDasharray="6 5"
      />
      <line
        x1="152"
        y1="28"
        x2="8"
        y2="196"
        stroke="#ff8fd0"
        strokeWidth="2"
        strokeDasharray="6 5"
      />
      {/* เส้นซี่กระจกหน้าต่างโค้งกอธิก */}
      <path
        d="M80 4 V216 M10 105 H150"
        stroke="rgba(240, 207, 138, 0.22)"
        strokeWidth="1.2"
      />
    </svg>
  );
}

/** เส้นซี่หน้าต่างโค้งบางๆ สำหรับบานที่ปลดล็อกแล้ว */
function WindowMullionOverlay() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 160 220"
      preserveAspectRatio="none"
      className="absolute inset-0 w-full h-full pointer-events-none opacity-30"
    >
      <path
        d="M80 6 V216 M12 96 H148"
        stroke="rgba(255, 255, 255, 0.24)"
        strokeWidth="1"
      />
      <path
        d="M18 86 Q80 14 142 86"
        fill="none"
        stroke="rgba(240, 207, 138, 0.36)"
        strokeWidth="1"
      />
    </svg>
  );
}

export function WardrobePage() {
  const { config } = useSite();
  const wardrobe = config.wardrobe || DEFAULT_SITE_CONFIG.wardrobe;
  const outfits: WardrobeOutfitSlot[] =
    Array.isArray(wardrobe.outfits) && wardrobe.outfits.length > 0
      ? wardrobe.outfits
      : DEFAULT_SITE_CONFIG.wardrobe.outfits;

  const unlockedCount = useMemo(() => outfits.filter((o) => o.unlocked).length, [outfits]);
  const lockedCount = outfits.length - unlockedCount;

  const firstUnlockedIdx = useMemo(() => {
    const idx = outfits.findIndex((o) => o.unlocked);
    return idx >= 0 ? idx : 0;
  }, [outfits]);

  const [selectedIdx, setSelectedIdx] = useState<number>(firstUnlockedIdx);
  const [activeMediaIdx, setActiveMediaIdx] = useState<number>(0);
  const [lightboxUrl, setLightboxUrl] = useState<{ url: string; title: string } | null>(null);

  useEffect(() => {
    if (selectedIdx >= outfits.length) {
      setSelectedIdx(firstUnlockedIdx);
    }
  }, [outfits.length, selectedIdx, firstUnlockedIdx]);

  useEffect(() => {
    setActiveMediaIdx(0);
  }, [selectedIdx]);

  useEffect(() => {
    if (!lightboxUrl) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxUrl(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxUrl]);

  const activeOutfit = outfits[selectedIdx] || outfits[0];

  const activeMediaList = useMemo(() => {
    if (!activeOutfit || !activeOutfit.unlocked) return [];
    const list = [activeOutfit.mainImageUrl, ...(activeOutfit.galleryUrls || [])]
      .map((u) => (u || '').trim())
      .filter(Boolean);
    return Array.from(new Set(list));
  }, [activeOutfit]);

  const currentMediaUrl = activeMediaList[activeMediaIdx] || activeMediaList[0] || '';

  const stepUnlocked = (dir: -1 | 1) => {
    const unlockedIndices = outfits
      .map((o, idx) => (o.unlocked ? idx : -1))
      .filter((idx) => idx >= 0);
    if (unlockedIndices.length === 0) return;
    const pos = unlockedIndices.indexOf(selectedIdx);
    const nextPos =
      pos < 0
        ? 0
        : (pos + dir + unlockedIndices.length) % unlockedIndices.length;
    setSelectedIdx(unlockedIndices[nextPos]);
  };

  return (
    <div className="container-dc pt-6 sm:pt-10 pb-16 sm:pb-24 space-y-10 sm:space-y-12">
      {/* ==================== 1. หัวข้อหน้าห้องแต่งตัว ==================== */}
      <header className="text-center max-w-3xl mx-auto space-y-3">
        <SectionFloralDivider variant="roses" className="!mt-0 !mb-2" />
        <div className="xevie-eyebrow-italic justify-center">
          <GoldSparkle size={18} />
          <span>{wardrobe.eyebrow || 'the bridal dressing room'}</span>
          <GoldSparkle size={18} />
        </div>
        <h1 className="m-0 text-[32px] sm:text-[46px] font-semibold leading-[1.22]">
          {wardrobe.heading || 'ห้องแต่งตัวเจ้าสาวผี'}
        </h1>
        {wardrobe.description && (
          <p
            className="m-0 mx-auto max-w-2xl text-[15.5px] sm:text-[17px] leading-[1.75]"
            style={{ color: 'var(--muted)' }}
          >
            {wardrobe.description}
          </p>
        )}

        {/* แถบสรุปจำนวนชุดที่ปลดล็อกแล้ว vs ล็อกอยู่ */}
        <div className="pt-2 flex flex-wrap items-center justify-center gap-2.5 text-xs sm:text-sm">
          <span
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full font-medium"
            style={{
              background: 'rgba(255, 111, 192, 0.16)',
              border: '1px solid rgba(255, 143, 208, 0.48)',
              color: 'var(--pink-soft)',
            }}
          >
            <Unlock className="w-3.5 h-3.5" />
            <span>ปลดล็อกแล้ว {unlockedCount} ชุด</span>
          </span>
          <span
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full font-medium"
            style={{
              background: 'rgba(240, 207, 138, 0.1)',
              border: '1px solid rgba(240, 207, 138, 0.34)',
              color: 'var(--gold)',
            }}
          >
            <Lock className="w-3.5 h-3.5" />
            <span>รอปลดล็อกในอนาคต {lockedCount} ชุด</span>
          </span>
        </div>
      </header>

      {/* ==================== 2. แถวหน้าต่างโค้งห้องแต่งตัว (8 บานเรียงกัน) ==================== */}
      <section aria-label="บานหน้าต่างเลือกชุดโมเดลของเซวี่" className="space-y-3.5">
        <div className="flex items-center justify-between gap-2 px-1">
          <span className="text-xs sm:text-sm font-medium" style={{ color: 'var(--gold)' }}>
            ✦ เลือกบานหน้าต่างชุดที่ต้องการส่องดีไซน์
          </span>
          <span className="text-xs" style={{ color: 'var(--muted)' }}>
            คลิกที่หน้าต่างแต่ละบานเพื่อดูรายละเอียด
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3 sm:gap-3.5">
          {outfits.map((slot, idx) => {
            const isSelected = idx === selectedIdx;
            const slotNum = String(idx + 1).padStart(2, '0');
            const previewUrl = slot.mainImageUrl || slot.galleryUrls?.[0] || '';

            return (
              <button
                key={slot.id || idx}
                type="button"
                onClick={() => setSelectedIdx(idx)}
                aria-pressed={isSelected}
                className={`xevie-hover-card xevie-hover-card--no-sparkle group relative flex flex-col items-center text-center p-1.5 pt-2 rounded-t-[999px] rounded-b-[18px] transition-all duration-300 cursor-pointer focus:outline-none ${
                  isSelected ? '-translate-y-1.5 scale-[1.02]' : 'hover:-translate-y-1'
                }`}
                style={{
                  background: slot.unlocked
                    ? isSelected
                      ? 'linear-gradient(180deg, rgba(240, 207, 138, 0.9) 0%, rgba(255, 111, 192, 0.85) 55%, rgba(154, 208, 255, 0.65) 100%)'
                      : 'linear-gradient(180deg, rgba(240, 207, 138, 0.42) 0%, rgba(255, 143, 208, 0.34) 100%)'
                    : isSelected
                      ? 'linear-gradient(180deg, rgba(240, 207, 138, 0.65) 0%, rgba(120, 88, 150, 0.5) 100%)'
                      : 'linear-gradient(180deg, rgba(130, 104, 156, 0.28) 0%, rgba(45, 24, 66, 0.45) 100%)',
                  boxShadow: isSelected
                    ? slot.unlocked
                      ? '0 12px 32px rgba(255, 111, 192, 0.38), 0 0 22px rgba(240, 207, 138, 0.35)'
                      : '0 10px 26px rgba(0, 0, 0, 0.65), 0 0 18px rgba(240, 207, 138, 0.25)'
                    : '0 8px 20px rgba(0, 0, 0, 0.45)',
                }}
              >
                {/* กรอบกระจกหน้าต่างโค้งด้านใน */}
                <div
                  className="relative w-full aspect-[3/4.3] rounded-t-[999px] rounded-b-[14px] overflow-hidden flex flex-col items-center justify-end"
                  style={{
                    background: slot.unlocked
                      ? 'radial-gradient(circle at 50% 32%, rgba(255, 111, 192, 0.26), #0d0517 78%)'
                      : 'radial-gradient(circle at 50% 38%, rgba(62, 30, 84, 0.55), #090311 80%)',
                  }}
                >
                  {slot.unlocked ? (
                    <>
                      {previewUrl ? (
                        isVideoMedia(previewUrl) ? (
                          <video
                            ref={ensureInlineMutedVideo}
                            src={previewUrl}
                            muted
                            loop
                            autoPlay
                            playsInline
                            preload="metadata"
                            className="xevie-bg-video pointer-events-none absolute inset-0 w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                          />
                        ) : (
                          <img
                            src={previewUrl}
                            alt={slot.title}
                            loading="lazy"
                            className={`absolute inset-0 w-full h-full ${
                              slot.imageFit === 'contain'
                                ? 'object-contain pt-5 pb-7 px-1'
                                : 'object-cover object-top'
                            } transition-transform duration-500 group-hover:scale-105`}
                          />
                        )
                      ) : (
                        <div className="absolute inset-0 flex items-center justify-center text-xs text-pink-200/60">
                          รออัปโหลดรูป
                        </div>
                      )}
                      <WindowMullionOverlay />
                      <div
                        className="absolute inset-x-0 bottom-0 pt-8 pb-2 px-1.5 text-center"
                        style={{
                          background:
                            'linear-gradient(180deg, transparent 0%, rgba(10, 4, 18, 0.88) 65%, rgba(10, 4, 18, 0.96) 100%)',
                        }}
                      >
                        <span
                          className="block text-[10px] font-mono tracking-widest"
                          style={{ color: 'var(--gold)' }}
                        >
                          NO.{slotNum}
                        </span>
                        <span className="block text-[11.5px] font-semibold leading-tight line-clamp-1 text-white mt-0.5">
                          {slot.title}
                        </span>
                      </div>
                    </>
                  ) : (
                    <>
                      {/* เงาซิลูเอตจางๆ ด้านหลังหน้าต่างที่ล็อก */}
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 opacity-20 flex items-center justify-center"
                        style={{
                          background:
                            'radial-gradient(60px 90px at 50% 44%, rgba(255, 143, 208, 0.5), transparent 75%)',
                        }}
                      />
                      <WindowChainsOverlay />
                      <div className="relative z-10 my-auto flex flex-col items-center gap-1.5 px-2">
                        <span
                          className="w-10 h-10 rounded-full flex items-center justify-center border backdrop-blur-sm transition-transform duration-300 group-hover:scale-110"
                          style={{
                            background: 'rgba(14, 6, 24, 0.88)',
                            borderColor: 'rgba(240, 207, 138, 0.55)',
                            color: 'var(--gold)',
                            boxShadow: '0 0 18px rgba(240, 207, 138, 0.25)',
                          }}
                        >
                          <Lock className="w-4 h-4" />
                        </span>
                        <span className="text-[10px] font-mono tracking-widest uppercase text-amber-200/80">
                          LOCKED {slotNum}
                        </span>
                      </div>
                      <div
                        className="relative z-10 w-full py-2 px-1.5 text-center"
                        style={{
                          background:
                            'linear-gradient(180deg, transparent 0%, rgba(8, 3, 14, 0.92) 60%)',
                        }}
                      >
                        <span className="block text-[11px] font-medium leading-tight line-clamp-1 text-purple-200/70">
                          {slot.title || 'รอปลดล็อก'}
                        </span>
                      </div>
                    </>
                  )}

                  {/* จุดไฟสถานะมุมบนของบานหน้าต่าง */}
                  <span
                    className="absolute top-2.5 px-2 py-0.5 rounded-full text-[9.5px] font-semibold tracking-wider backdrop-blur-md"
                    style={
                      slot.unlocked
                        ? {
                            background: isSelected
                              ? 'rgba(255, 111, 192, 0.9)'
                              : 'rgba(14, 6, 24, 0.78)',
                            color: isSelected ? '#190617' : '#ffb3de',
                            border: '1px solid rgba(255, 179, 222, 0.45)',
                          }
                        : {
                            background: 'rgba(14, 6, 24, 0.82)',
                            color: 'rgba(240, 207, 138, 0.85)',
                            border: '1px solid rgba(240, 207, 138, 0.3)',
                          }
                    }
                  >
                    {slot.unlocked ? (isSelected ? 'กำลังดู' : 'ปลดล็อก') : 'ล็อกอยู่'}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* ==================== 3. แท่นกระจกห้องลองชุด & คำอธิบายคอนเซปต์โมเดล ==================== */}
      {activeOutfit && (
        <section
          aria-live="polite"
          className="relative rounded-[30px] sm:rounded-[36px] p-5 sm:p-8 lg:p-10 border"
          style={{
            background:
              'radial-gradient(700px 420px at 20% 25%, rgba(255, 111, 192, 0.14), transparent 70%), linear-gradient(165deg, rgba(30, 13, 45, 0.94), rgba(14, 6, 23, 0.97))',
            borderColor: activeOutfit.unlocked
              ? 'rgba(240, 207, 138, 0.42)'
              : 'rgba(154, 208, 255, 0.25)',
            boxShadow: '0 24px 70px rgba(0, 0, 0, 0.55)',
          }}
        >
          {/* ลูกตาสองสีประดับมุมกรอบห้องแต่งตัว */}
          <GothicRose
            tone="red"
            size={56}
            className="w-[40px] h-[40px] sm:w-[54px] sm:h-[54px] absolute -left-3 -top-3.5 sm:-left-[22px] sm:-top-[22px]"
          />
          <GothicRose
            tone="blue"
            size={48}
            className="w-[36px] h-[36px] sm:w-[46px] sm:h-[46px] absolute -right-2.5 -bottom-3 sm:-right-[18px] sm:-bottom-[18px]"
          />
          <GothicButterfly
            width={44}
            height={38}
            className="hidden sm:inline-flex absolute right-8 -top-5"
          />

          {activeOutfit.unlocked ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-10 items-start">
              {/* คอลัมน์ซ้าย: กระจกเงาโค้งแสดงภาพโมเดลเต็มตัว / Reference Sheet */}
              <div className="lg:col-span-5 space-y-3.5">
                <div
                  className="relative rounded-t-[180px] sm:rounded-t-[220px] rounded-b-[24px] p-[3px]"
                  style={{
                    background:
                      'linear-gradient(180deg, #f0cf8a 0%, rgba(255, 111, 192, 0.72) 55%, rgba(154, 208, 255, 0.45) 100%)',
                    boxShadow: '0 0 50px rgba(255, 111, 192, 0.24)',
                  }}
                >
                  <div
                    className="relative aspect-[3/4] w-full rounded-t-[177px] sm:rounded-t-[217px] rounded-b-[21px] overflow-hidden flex items-center justify-center"
                    style={{
                      background:
                        'radial-gradient(circle at 50% 38%, rgba(255, 111, 192, 0.24), #090312 76%)',
                    }}
                  >
                    {currentMediaUrl ? (
                      isVideoMedia(currentMediaUrl) ? (
                        <video
                          ref={ensureInlineMutedVideo}
                          key={currentMediaUrl}
                          src={currentMediaUrl}
                          autoPlay
                          loop
                          muted
                          playsInline
                          preload="auto"
                          className={`xevie-bg-video pointer-events-none w-full h-full ${
                            activeOutfit.imageFit === 'cover'
                              ? 'object-cover object-top'
                              : 'object-contain p-3 sm:p-4'
                          }`}
                        />
                      ) : (
                        <img
                          key={currentMediaUrl}
                          src={currentMediaUrl}
                          alt={activeOutfit.title}
                          className={`w-full h-full ${
                            activeOutfit.imageFit === 'cover'
                              ? 'object-cover object-top'
                              : 'object-contain p-3 sm:p-4'
                          } transition-all duration-300`}
                        />
                      )
                    ) : (
                      <div className="text-sm" style={{ color: 'var(--muted)' }}>
                        ยังไม่ได้อัปโหลดภาพสำหรับชุดนี้
                      </div>
                    )}

                    {/* ปุ่มขยายดูแผ่นดีไซน์ขนาดเต็ม */}
                    {currentMediaUrl && !isVideoMedia(currentMediaUrl) && (
                      <button
                        type="button"
                        onClick={() =>
                          setLightboxUrl({ url: currentMediaUrl, title: activeOutfit.title })
                        }
                        className="absolute right-3.5 bottom-3.5 min-h-[40px] px-3.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 backdrop-blur-md transition-transform hover:scale-105 cursor-pointer"
                        style={{
                          background: 'rgba(12, 5, 20, 0.85)',
                          border: '1px solid rgba(240, 207, 138, 0.55)',
                          color: 'var(--cream)',
                        }}
                      >
                        <Maximize2 className="w-3.5 h-3.5 text-[var(--gold)]" />
                        <span>ขยายภาพเต็ม</span>
                      </button>
                    )}
                  </div>

                  <span className="hidden sm:block absolute -left-4 bottom-12 pointer-events-none z-10">
                    <SpiritFlame width={26} height={40} tone="pink" />
                  </span>
                </div>

                {/* แกลเลอรีย่อย (กรณีชุดนั้นมีภาพเสริม / แผ่น Reference หลายมุม) */}
                {activeMediaList.length > 1 && (
                  <div className="space-y-1.5 text-center">
                    <div className="text-xs font-medium px-1" style={{ color: 'var(--muted)' }}>
                      มุมมองและภาพประกอบของชุดนี้ ({activeMediaList.length} ภาพ):
                    </div>
                    <div className="flex items-center justify-center gap-2.5 overflow-x-auto pb-1">
                      {activeMediaList.map((url, mIdx) => {
                        const activeThumb = mIdx === activeMediaIdx;
                        return (
                          <button
                            key={`${url}-${mIdx}`}
                            type="button"
                            onClick={() => setActiveMediaIdx(mIdx)}
                            className="relative w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-2xl overflow-hidden shrink-0 border-2 transition-all cursor-pointer"
                            style={{
                              borderColor: activeThumb
                                ? 'var(--gold)'
                                : 'rgba(255, 255, 255, 0.14)',
                              background: '#0b0414',
                              opacity: activeThumb ? 1 : 0.72,
                            }}
                          >
                            {isVideoMedia(url) ? (
                              <video
                                src={url}
                                muted
                                playsInline
                                className="w-full h-full object-cover object-top"
                              />
                            ) : (
                              <img
                                src={url}
                                alt={`${activeOutfit.title} มุมที่ ${mIdx + 1}`}
                                className="w-full h-full object-cover object-top"
                              />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* คอลัมน์ขวา: รายละเอียดคอนเซปต์ ดีเทลชุด และโทนสี */}
              <div className="lg:col-span-7 space-y-6">
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-semibold tracking-wider uppercase"
                      style={{
                        background: 'rgba(255, 111, 192, 0.18)',
                        border: '1px solid rgba(255, 143, 208, 0.45)',
                        color: 'var(--pink-soft)',
                      }}
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{activeOutfit.badge}</span>
                    </span>
                    <span
                      className="text-xs px-3 py-1 rounded-full"
                      style={{
                        background: 'rgba(240, 207, 138, 0.12)',
                        border: '1px solid rgba(240, 207, 138, 0.3)',
                        color: 'var(--gold)',
                      }}
                    >
                      บานหน้าต่างที่ {selectedIdx + 1} / {outfits.length}
                    </span>
                  </div>

                  <h2 className="m-0 text-[26px] sm:text-[36px] font-semibold leading-tight">
                    {activeOutfit.title}
                  </h2>

                  {activeOutfit.subtitle && (
                    <p
                      className="m-0 text-[15px] sm:text-[17px] font-medium"
                      style={{ color: 'var(--gold)' }}
                    >
                      {activeOutfit.subtitle}
                    </p>
                  )}
                </div>

                {/* กล่องอธิบายคอนเซปต์หลัก */}
                {activeOutfit.concept && (
                  <div
                    className="p-5 sm:p-6 rounded-2xl border space-y-2"
                    style={{
                      background: 'rgba(12, 5, 21, 0.68)',
                      borderColor: 'rgba(255, 143, 208, 0.24)',
                    }}
                  >
                    <div
                      className="text-xs font-semibold uppercase tracking-widest flex items-center gap-1.5"
                      style={{ color: 'var(--pink-soft)' }}
                    >
                      <GoldSparkle size={14} />
                      <span>คอนเซปต์และแรงบันดาลใจของชุด</span>
                    </div>
                    <p
                      className="m-0 text-[15px] sm:text-[16px] leading-[1.8] whitespace-pre-line"
                      style={{ color: 'var(--cream)' }}
                    >
                      {activeOutfit.concept}
                    </p>
                  </div>
                )}

                {/* รายการเจาะลึกดีเทลการออกแบบ */}
                {activeOutfit.highlights && activeOutfit.highlights.length > 0 && (
                  <div className="space-y-3">
                    <h3 className="m-0 text-sm sm:text-base font-semibold flex items-center gap-2">
                      <span style={{ color: 'var(--gold)' }}>✦</span>
                      <span>จุดเด่นดีไซน์และองค์ประกอบบนชุด</span>
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {activeOutfit.highlights.map((item, hIdx) => (
                        <div
                          key={hIdx}
                          className="xevie-hover-card p-3.5 sm:p-4 rounded-2xl border flex items-start gap-3"
                          style={{
                            background: 'rgba(22, 10, 34, 0.72)',
                            borderColor: 'rgba(240, 207, 138, 0.2)',
                          }}
                        >
                          <span
                            className="w-6 h-6 rounded-full shrink-0 text-xs font-bold inline-flex items-center justify-center mt-0.5"
                            style={{
                              background: 'rgba(255, 111, 192, 0.2)',
                              border: '1px solid rgba(255, 143, 208, 0.45)',
                              color: 'var(--pink-soft)',
                            }}
                          >
                            {hIdx + 1}
                          </span>
                          <span
                            className="text-[14px] sm:text-[14.5px] leading-relaxed"
                            style={{ color: 'var(--muted)' }}
                          >
                            {item}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* แถบโทนสีประจำชุด + เครดิตผู้ออกแบบ */}
                {(activeOutfit.palette?.length > 0 || activeOutfit.designerCredit) && (
                  <div
                    className="pt-2 flex flex-wrap items-center justify-between gap-4 border-t"
                    style={{ borderColor: 'rgba(255, 143, 208, 0.14)' }}
                  >
                    {activeOutfit.palette && activeOutfit.palette.length > 0 && (
                      <div className="flex items-center gap-2.5">
                        <span
                          className="text-xs inline-flex items-center gap-1.5"
                          style={{ color: 'var(--muted)' }}
                        >
                          <Palette className="w-3.5 h-3.5 text-[var(--gold)]" />
                          <span>โทนสีประจำชุด:</span>
                        </span>
                        <div className="flex items-center gap-1.5">
                          {activeOutfit.palette.map((hex, cIdx) => (
                            <span
                              key={`${hex}-${cIdx}`}
                              title={hex}
                              className="w-6 h-6 rounded-full border border-white/30 shadow-sm"
                              style={{ backgroundColor: hex }}
                            />
                          ))}
                        </div>
                      </div>
                    )}

                    {activeOutfit.designerCredit && (
                      <div className="text-xs sm:text-sm" style={{ color: 'var(--muted)' }}>
                        <span style={{ color: 'var(--gold)' }}>รังสรรค์ชุดโดย: </span>
                        <span>{activeOutfit.designerCredit}</span>
                      </div>
                    )}
                  </div>
                )}

                {/* ปุ่มสลับชุดก่อนหน้า / ชุดถัดไป + ลิงก์ไปคลังผลงาน */}
                <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => stepUnlocked(-1)}
                      className="btn-s !px-4 min-h-[44px] text-sm"
                    >
                      <ChevronLeft className="w-4 h-4" />
                      <span>ชุดก่อนหน้า</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => stepUnlocked(1)}
                      className="btn-s !px-4 min-h-[44px] text-sm"
                    >
                      <span>ชุดถัดไป</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>

                  <Link to="/gallery" className="text-sm font-medium hover:underline" style={{ color: 'var(--pink-soft)' }}>
                    ดูภาพอาร์ตทั้งหมดในคลังผลงาน →
                  </Link>
                </div>
              </div>
            </div>
          ) : (
            /* ==================== กรณีคลิกเลือกบานหน้าต่างที่ยังล็อกอยู่ ==================== */
            <div className="py-10 sm:py-14 px-4 text-center max-w-xl mx-auto space-y-5">
              <div
                className="w-20 h-20 mx-auto rounded-full flex items-center justify-center border relative"
                style={{
                  background: 'radial-gradient(circle, rgba(240, 207, 138, 0.18), rgba(16, 7, 26, 0.92))',
                  borderColor: 'rgba(240, 207, 138, 0.55)',
                  color: 'var(--gold)',
                  boxShadow: '0 0 36px rgba(240, 207, 138, 0.24)',
                }}
              >
                <Lock className="w-8 h-8" />
              </div>

              <div className="space-y-2">
                <span
                  className="inline-block px-3.5 py-1 rounded-full text-xs font-mono tracking-widest uppercase"
                  style={{
                    background: 'rgba(240, 207, 138, 0.12)',
                    border: '1px solid rgba(240, 207, 138, 0.35)',
                    color: 'var(--gold)',
                  }}
                >
                  {activeOutfit.badge || `LOCKED · OUTFIT ${String(selectedIdx + 1).padStart(2, '0')}`}
                </span>
                <h2 className="m-0 text-2xl sm:text-3xl font-semibold">
                  {activeOutfit.title || 'ชุดปริศนาในอนาคต'}
                </h2>
                {activeOutfit.subtitle && (
                  <p className="m-0 text-sm sm:text-base" style={{ color: 'var(--pink-soft)' }}>
                    {activeOutfit.subtitle}
                  </p>
                )}
              </div>

              <p
                className="m-0 text-[15px] sm:text-[16px] leading-relaxed"
                style={{ color: 'var(--muted)' }}
              >
                {activeOutfit.lockedHint ||
                  'บานหน้าต่างห้องลองชุดนี้ยังถูกปิดล็อกไว้ รอติดตามการเปิดตัวคอนเซปต์ชุดใหม่ของเซวี่ในอนาคต'}
              </p>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedIdx(firstUnlockedIdx)}
                  className="btn-p min-h-[46px] px-6 text-sm"
                >
                  <Unlock className="w-4 h-4" />
                  <span>กลับไปดูชุดที่ปลดล็อกแล้ว</span>
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      {/* ==================== Lightbox ขยายดูภาพแผ่นดีไซน์ขนาดเต็ม ==================== */}
      {lightboxUrl && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lightboxUrl.title}
          className="fixed inset-0 z-[9999] bg-black/85 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setLightboxUrl(null)}
        >
          <div
            className="relative max-w-5xl w-full max-h-[90vh] flex flex-col items-center"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLightboxUrl(null)}
              aria-label="ปิดภาพขยาย"
              className="absolute -top-3 -right-2 sm:right-0 z-10 w-11 h-11 rounded-full bg-[#1a0b28] border border-[var(--gold)] text-white inline-flex items-center justify-center cursor-pointer hover:scale-105 transition-transform"
            >
              <X className="w-5 h-5" />
            </button>
            <img
              src={lightboxUrl.url}
              alt={lightboxUrl.title}
              className="max-h-[82vh] w-auto max-w-full object-contain rounded-2xl border border-white/15 shadow-2xl"
            />
            <p className="mt-3 mb-0 text-sm font-medium text-center" style={{ color: 'var(--cream)' }}>
              {lightboxUrl.title}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
