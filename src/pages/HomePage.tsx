import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { DEFAULT_SITE_CONFIG, type HomeZoneKey } from '@/config/site.config';
import { useSite } from '@/context/SiteContext';
import {
  DcArrowRightIcon,
  DcDownloadIcon,
  DcHeartIcon,
  DcSearchIcon,
  GoldSparkle,
  GothicButterfly,
  GothicRose,
  SectionFloralDivider,
  SpiritFlame,
  XevieCrest,
  XevieWordmarkLogo,
} from '@/components/GhostBrideOrnaments';
import { SocialButtons } from '@/components/SocialButtons';

const ZONE_THEME_MAP: Record<
  HomeZoneKey,
  {
    to: string;
    tint: string;
    tintSoft: string;
    bgGrad: string;
    glow: string;
  }
> = {
  preorder: {
    to: '/shop?zone=preorder',
    tint: '#ff6fc0',
    tintSoft: '#ffb3de',
    bgGrad: 'rgba(255, 111, 192, 0.22)',
    glow: '0 0 40px rgba(255, 111, 192, 0.18)',
  },
  wallpapers: {
    to: '/wallpapers',
    tint: '#9ad0ff',
    tintSoft: '#9ad0ff',
    bgGrad: 'rgba(154, 208, 255, 0.2)',
    glow: '0 0 40px rgba(154, 208, 255, 0.14)',
  },
  ready: {
    to: '/shop?zone=sale',
    tint: '#f0cf8a',
    tintSoft: '#f0cf8a',
    bgGrad: 'rgba(240, 207, 138, 0.2)',
    glow: '0 0 40px rgba(240, 207, 138, 0.12)',
  },
};

const ensureInlineMutedAutoplay = (el: HTMLVideoElement | null) => {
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
};

function extractYoutubeEmbedUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  try {
    const u = new URL(raw.trim());
    const host = u.hostname.replace(/^www\./, '').toLowerCase();
    let videoId = '';
    if (host === 'youtu.be') {
      videoId = u.pathname.replace(/^\//, '').split('/')[0];
    } else if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
      if (u.pathname.startsWith('/watch')) videoId = u.searchParams.get('v') || '';
      else if (u.pathname.startsWith('/shorts/')) videoId = u.pathname.split('/')[2] || '';
      else if (u.pathname.startsWith('/embed/')) videoId = u.pathname.split('/')[2] || '';
      else if (u.pathname.startsWith('/live/')) videoId = u.pathname.split('/')[2] || '';
    }
    if (videoId && /^[a-zA-Z0-9_-]{6,20}$/.test(videoId)) {
      return `https://www.youtube-nocookie.com/embed/${videoId}?rel=0`;
    }
  } catch {
    return null;
  }
  return null;
}

export function HomePage() {
  const { config } = useSite();
  const [zoomImg, setZoomImg] = useState<{ src: string; title: string } | null>(null);
  const heroVideoRef = useRef<HTMLVideoElement | null>(null);
  const userManuallyMutedRef = useRef(false);
  const [heroMuted, setHeroMuted] = useState(false);
  const [heroPaused, setHeroPaused] = useState(false);
  const allowFree = Boolean(config.features.enableFreeWallpapers);
  const homeZonesCfg = config.homeZones || DEFAULT_SITE_CONFIG.homeZones;
  const rawCards =
    Array.isArray(homeZonesCfg.cards) && homeZonesCfg.cards.length > 0
      ? homeZonesCfg.cards
      : DEFAULT_SITE_CONFIG.homeZones.cards;

  const visibleZones = rawCards
    .filter((card) => {
      if (card.key === 'wallpapers') return allowFree && card.enabled !== false;
      return card.enabled !== false;
    })
    .map((card) => {
      const theme = ZONE_THEME_MAP[card.key] || ZONE_THEME_MAP.preorder;
      return {
        key: card.key,
        title: card.title,
        textDesktop: card.description,
        textMobile: card.descriptionMobile || card.description,
        cta: card.ctaText,
        to: card.targetUrl || theme.to,
        tint: theme.tint,
        tintSoft: theme.tintSoft,
        bgGrad: theme.bgGrad,
        glow: theme.glow,
        iconSrc: card.iconUrl,
        previewSrc: card.previewImageUrl,
        previewFit: card.previewFit === 'contain' ? 'object-contain p-2' : 'object-cover',
      };
    });
  const trackBanner = homeZonesCfg.trackBanner || DEFAULT_SITE_CONFIG.homeZones.trackBanner;
  const storyCfg = config.story || DEFAULT_SITE_CONFIG.story;

  const rawHeroImg = config.brand.heroCharacterImageUrl;
  const isDefaultGothicMotion =
    !rawHeroImg ||
    rawHeroImg === '/assets/xevie-idle-web.webp' ||
    rawHeroImg === '/art/xevie-hero-motion.mp4';
  const heroSrc = isDefaultGothicMotion ? '/art/xevie-hero-motion.mp4' : rawHeroImg;
  const heroYoutubeEmbed = extractYoutubeEmbedUrl(heroSrc);
  const isHeroVideo = !heroYoutubeEmbed && /\.(mp4|webm|mov)(\?.*)?$/i.test(heroSrc);

  // พยายามเล่นแบบเปิดเสียงไว้เลยตั้งแต่แรก หากเบราว์เซอร์บล็อกจะเปิดเสียงให้อัตโนมัติทันทีที่ผู้ใช้คลิกครั้งแรก
  useEffect(() => {
    const el = heroVideoRef.current;
    if (!isHeroVideo || !el) return;
    userManuallyMutedRef.current = false;
    el.playsInline = true;
    el.volume = 1;
    el.defaultMuted = false;
    el.muted = false;

    const unlockUnmuted = () => {
      if (userManuallyMutedRef.current) return;
      const vid = heroVideoRef.current;
      if (!vid) return;
      vid.muted = false;
      vid.volume = 1;
      vid
        .play()
        .then(() => {
          setHeroMuted(false);
          setHeroPaused(false);
        })
        .catch(() => {});
    };

    const p = el.play();
    if (p && typeof p.then === 'function') {
      p.then(() => {
        setHeroMuted(false);
        setHeroPaused(false);
      }).catch(() => {
        // เบราว์เซอร์บล็อก autoplay แบบมีเสียง -> เล่นแบบปิดเสียงรอไว้ก่อน แล้วเปิดเสียงทันทีที่คลิกแรก
        el.muted = true;
        setHeroMuted(true);
        el.play().catch(() => {});
        window.addEventListener('pointerdown', unlockUnmuted, { once: true, capture: true });
        window.addEventListener('keydown', unlockUnmuted, { once: true, capture: true });
      });
    }

    return () => {
      window.removeEventListener('pointerdown', unlockUnmuted, { capture: true });
      window.removeEventListener('keydown', unlockUnmuted, { capture: true });
    };
  }, [heroSrc, isHeroVideo]);

  const toggleHeroMute = () => {
    const el = heroVideoRef.current;
    if (!el) return;
    const nextMuted = !heroMuted;
    userManuallyMutedRef.current = nextMuted;
    el.muted = nextMuted;
    if (!nextMuted) {
      el.volume = 1;
      if (el.paused) {
        el.play().catch(() => {});
        setHeroPaused(false);
      }
    }
    setHeroMuted(nextMuted);
  };

  const toggleHeroPlay = () => {
    const el = heroVideoRef.current;
    if (!el) return;
    if (el.paused) {
      el.play().catch(() => {});
      setHeroPaused(false);
    } else {
      el.pause();
      setHeroPaused(true);
    }
  };

  const discordSocial = config.socials.find(
    (s) => s.id === 'discord' && s.enabled && /^https?:\/\//i.test(s.url || '')
  );
  const gankSocial = config.socials.find(
    (s) => s.id === 'gank' && s.enabled && /^https?:\/\//i.test(s.url || '')
  );

  return (
    <div>
      {/* ===================================================================
          1. HERO — ข้อความซ้าย + กรอบตัวละครขวา + เถากุหลาบกอธิกตามรูปต้นแบบ
         =================================================================== */}
      <div className="relative overflow-hidden border-b border-[rgba(255,143,208,0.1)]">
        {/* เถากุหลาบด้านขวาของกรอบตัวละคร (ตรงตามภาพต้นแบบรูปสุดท้าย) */}
        <img
          src="/art/ornament-rose-right.png"
          alt=""
          aria-hidden="true"
          className="hidden md:block pointer-events-none select-none absolute -right-4 top-[18%] w-[210px] lg:w-[295px] h-auto opacity-[0.28]"
        />

        <section
          id="top"
          className="relative z-10 container-dc pt-5 sm:pt-9 pb-14 sm:pb-[84px] flex flex-col lg:flex-row lg:items-center gap-7 lg:gap-[54px]"
        >
          <div className="flex-1 lg:basis-[440px] min-w-0">
            <div
              className="inline-flex items-center gap-2 sm:gap-2.5 px-3.5 sm:px-4 py-[7px] sm:py-2 rounded-full text-[14px]"
              style={{
                border: '1px solid var(--line)',
                background: 'rgba(26, 13, 39, 0.8)',
                color: 'var(--pink-soft)',
              }}
            >
              <XevieCrest className="w-5 h-5" />
              <span
                className="dc-dot w-[8px] h-[8px] rounded-full shrink-0"
                style={{
                  background: 'var(--pink)',
                  boxShadow: '0 0 10px var(--pink)',
                }}
                aria-hidden="true"
              />
              <span>กำลังเปิดรับสมัครสามีใหม่</span>
            </div>

            <h1 className="mt-3 sm:mt-4 mb-0">
              <XevieWordmarkLogo
                src={config.brand.logoUrl}
                alt={`${config.brand.nameEn || 'Xevie'} — เซวี่ เจ้าสาวผี`}
                className="h-[112px] sm:h-[156px] lg:h-[178px] w-auto"
              />
            </h1>

            <h2 className="mt-1 sm:mt-1.5 mb-0 text-[22px] sm:text-[28px] font-semibold tracking-[0.01em]">
              {config.brand.heroHeading && config.brand.heroHeading !== 'เซวี่ — ผีเจ้าสาวผู้ตามหา Happy Ending'
                ? config.brand.heroHeading
                : 'เจ้าสาวผี ผู้ตามหาสามีใหม่'}
            </h2>

            <p
              className="mt-3.5 sm:mt-4 mb-0 text-[15.5px] sm:text-[17.5px] leading-[1.75] max-w-[510px]"
              style={{ color: 'var(--muted)' }}
            >
              {config.brand.heroIntro ||
                'รักแรกพัง วิ่งหนีงานแต่งจนสะดุดยอดหญ้าตายคาชุดเจ้าสาว แล้วตั้งปณิธานไว้ว่า “ชาตินี้ฉันจะหาคนใหม่ และต้องใหญ่กว่าคนเก่าให้ได้!”'}
            </p>

            <div className="hidden lg:flex flex-wrap gap-3.5 mt-7">
              <Link className="btn-p" to="/shop">
                <DcHeartIcon filled className="w-5 h-5" />
                <span>เข้าห้องหอ</span>
              </Link>
              {allowFree ? (
                <Link className="btn-s" to="/wallpapers">
                  <DcDownloadIcon className="w-5 h-5" />
                  <span>โหลดวอลเปเปอร์ฟรี</span>
                </Link>
              ) : (
                <Link className="btn-s" to="/story">
                  <span>อ่านประวัติเจ้าสาว</span>
                  <DcArrowRightIcon className="w-[18px] h-[18px]" />
                </Link>
              )}
            </div>
          </div>

          <div className="flex-[1.32] lg:basis-[540px] min-w-0 relative">
            <div
              className="relative p-[9px] sm:p-[12px] rounded-[24px] sm:rounded-[30px]"
              style={{
                background: 'linear-gradient(160deg, #241030, #0d0516)',
                border: '1.5px solid rgba(240, 207, 138, 0.58)',
                boxShadow:
                  '0 0 0 5px rgba(255, 111, 192, 0.08), 0 0 85px rgba(255, 95, 183, 0.48)',
              }}
            >
              <div
                className="relative aspect-[5/4] overflow-hidden rounded-[16px] sm:rounded-[20px]"
                style={{
                  background: '#05020a',
                }}
              >
                {heroYoutubeEmbed ? (
                  <iframe
                    src={heroYoutubeEmbed}
                    title="คลิปแนะนำเซวี่ เจ้าสาวผี"
                    className="w-full h-full border-0 block"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                ) : isHeroVideo ? (
                  <>
                    <video
                      ref={heroVideoRef}
                      src={heroSrc}
                      poster={
                        heroSrc === '/art/xevie-hero-motion.mp4'
                          ? '/art/xevie-hero-motion-poster.webp'
                          : undefined
                      }
                      autoPlay
                      loop
                      muted={heroMuted}
                      playsInline
                      preload="auto"
                      onClick={toggleHeroMute}
                      onPlay={() => setHeroPaused(false)}
                      onPause={() => setHeroPaused(true)}
                      className="xevie-bg-video w-full h-full object-cover object-center select-none cursor-pointer"
                    />

                    {/* ปุ่มควบคุมเสียงและเล่น/หยุดคลิป */}
                    <div className="absolute bottom-3 right-3 z-10 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={toggleHeroPlay}
                        aria-label={heroPaused ? 'เล่นคลิป' : 'หยุดคลิปชั่วคราว'}
                        title={heroPaused ? 'เล่นคลิป' : 'หยุดคลิป'}
                        className="w-9 h-9 rounded-full inline-flex items-center justify-center cursor-pointer transition-transform hover:scale-105 backdrop-blur-md"
                        style={{
                          background: 'rgba(14, 6, 24, 0.78)',
                          border: '1px solid rgba(255, 179, 222, 0.45)',
                          color: 'var(--cream)',
                          boxShadow: '0 4px 14px rgba(0, 0, 0, 0.5)',
                        }}
                      >
                        {heroPaused ? (
                          <Play className="w-4 h-4 ml-0.5" aria-hidden="true" />
                        ) : (
                          <Pause className="w-4 h-4" aria-hidden="true" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={toggleHeroMute}
                        aria-label={heroMuted ? 'เปิดเสียงคลิป' : 'ปิดเสียงคลิป'}
                        className="h-9 px-3.5 rounded-full inline-flex items-center gap-1.5 text-xs sm:text-[13px] font-semibold cursor-pointer transition-all hover:scale-105 backdrop-blur-md"
                        style={
                          heroMuted
                            ? {
                                background: 'rgba(255, 111, 192, 0.9)',
                                border: '1px solid rgba(255, 220, 240, 0.8)',
                                color: '#1a0716',
                                boxShadow: '0 4px 16px rgba(255, 111, 192, 0.45)',
                              }
                            : {
                                background: 'rgba(14, 6, 24, 0.82)',
                                border: '1px solid rgba(240, 207, 138, 0.65)',
                                color: 'var(--gold)',
                                boxShadow: '0 4px 14px rgba(0, 0, 0, 0.5)',
                              }
                        }
                      >
                        {heroMuted ? (
                          <>
                            <VolumeX className="w-4 h-4 shrink-0" aria-hidden="true" />
                            <span>เปิดเสียง</span>
                          </>
                        ) : (
                          <>
                            <Volume2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                            <span>ปิดเสียง</span>
                          </>
                        )}
                      </button>
                    </div>
                  </>
                ) : (
                  <img
                    src={heroSrc}
                    alt="เซวี่ เจ้าสาวผี"
                    className="w-full h-full object-cover object-top select-none"
                  />
                )}
              </div>

              <GothicRose
                tone="red"
                size={62}
                className="w-[44px] h-[44px] sm:w-[60px] sm:h-[60px] absolute -left-3.5 -top-4 sm:-left-[26px] sm:-top-[26px]"
              />
              <GothicRose
                tone="blue"
                size={50}
                className="w-[38px] h-[38px] sm:w-[50px] sm:h-[50px] absolute -right-2.5 -bottom-3 sm:-right-[20px] sm:-bottom-[20px]"
              />
              <GothicButterfly
                width={42}
                height={36}
                className="hidden sm:inline-flex absolute right-[22px] -top-[18px]"
              />
              <SpiritFlame
                width={24}
                height={36}
                tone="pink"
                className="sm:hidden absolute -left-2 bottom-[66px]"
              />
            </div>

            {/* ดวงไฟวิญญาณสีชมพูและเส้นแสงประดับรอบกรอบ (ตรงตามภาพต้นแบบรูปสุดท้าย) */}
            <SpiritFlame
              width={32}
              height={48}
              tone="pink"
              className="hidden lg:inline-block absolute -left-[38px] top-[22%]"
            />
            <SpiritFlame
              width={26}
              height={40}
              tone="pink"
              delayClass="dc-flame-2"
              className="hidden lg:inline-block absolute -right-[30px] top-[54%]"
            />
            <SpiritFlame
              width={28}
              height={42}
              tone="pink"
              delayClass="dc-flame-3"
              className="hidden lg:inline-block absolute left-[13%] -bottom-[34px]"
            />
            <span
              aria-hidden="true"
              className="hidden lg:block absolute -left-2 -bottom-[26px] w-[72px] h-[3px] rounded-full"
              style={{
                background: 'linear-gradient(90deg, #ffb3de, #ff6fc0)',
                boxShadow: '0 0 12px rgba(255, 111, 192, 0.85)',
              }}
            />

            <div className="flex lg:hidden flex-col gap-3 mt-6">
              <Link className="btn-p w-full min-h-[50px]" to="/shop">
                <DcHeartIcon filled className="w-5 h-5" />
                <span>เข้าห้องหอ</span>
              </Link>
              {allowFree ? (
                <Link className="btn-s w-full min-h-[50px]" to="/wallpapers">
                  <DcDownloadIcon className="w-5 h-5" />
                  <span>โหลดวอลเปเปอร์ฟรี</span>
                </Link>
              ) : (
                <Link className="btn-s w-full min-h-[50px]" to="/story">
                  <span>อ่านประวัติเจ้าสาว</span>
                  <DcArrowRightIcon className="w-[18px] h-[18px]" />
                </Link>
              )}
            </div>
          </div>
        </section>
      </div>

      {/* พุ่มกุหลาบประดับช่วงรอยต่อใต้ Hero (ตรงตามภาพต้นแบบรูปสุดท้าย) */}
      <div className="relative overflow-hidden pt-10 sm:pt-14">
        <img
          src="/art/ornament-rose-bl.png"
          alt=""
          aria-hidden="true"
          className="hidden md:block pointer-events-none select-none absolute left-[1.5%] top-6 w-[180px] lg:w-[240px] h-auto opacity-[0.17]"
        />
        <img
          src="/art/ornament-rose-br.png"
          alt=""
          aria-hidden="true"
          className="hidden md:block pointer-events-none select-none absolute right-[3%] top-2 w-[210px] lg:w-[290px] h-auto opacity-[0.19]"
        />

      {/* ===================================================================
          2. STORY TEASER — กรอบทองซ้อนสองชั้น + ภาพคู่เจ้าสาวผีจาก Art/
         =================================================================== */}
      <section className="relative z-10 container-dc pb-12 sm:pb-[88px]">
        <div className="double-gold-outer">
          <div className="double-gold-inner p-[24px_20px] sm:p-[36px_40px] flex flex-col lg:flex-row items-center justify-between gap-6 lg:gap-10">
            <div className="flex items-center gap-5 w-full lg:w-auto flex-1 min-w-0">
              <div
                className="hidden sm:block w-[116px] h-[116px] shrink-0 rounded-[20px] overflow-hidden border"
                style={{
                  borderColor: 'var(--gold)',
                  background: '#ffffff',
                }}
              >
                <img
                  src={storyCfg.teaserImageUrl || '/art/char-wedding-couple-full.webp'}
                  alt="เซวี่และเจ้าบ่าวในชุดวิวาห์"
                  loading="lazy"
                  className="w-full h-full object-cover object-bottom block"
                />
              </div>

              <div className="min-w-0">
                <div className="xevie-eyebrow-italic">
                  <GoldSparkle size={18} />
                  <span>{storyCfg.teaserEyebrow || 'the tale of the ghost bride'}</span>
                </div>
                <p className="font-heading-th mt-2 sm:mt-2.5 mb-0 text-[24px] sm:text-[32px] font-bold leading-[1.45] whitespace-pre-line">
                  {storyCfg.teaserQuote ||
                    '“ชาตินี้ ฉันจะหาคนใหม่\nและต้องใหญ่กว่าคนเก่าให้ได้!”'}
                </p>
                <p
                  className="mt-2.5 mb-0 text-[15px] sm:text-[16px] leading-[1.75]"
                  style={{ color: 'var(--muted)' }}
                >
                  {storyCfg.teaserSubtitle ||
                    'อ่านที่มาของความแค้น คำสาป และดูใบทะเบียนสมรสรับสมัครสามีใหม่ของเซวี่'}
                </p>
              </div>
            </div>

            <Link
              className="btn-s w-full lg:w-auto shrink-0 min-h-[50px] sm:min-h-[48px]"
              to="/story"
            >
              <span>{storyCfg.teaserCtaLabel || 'อ่านประวัติเจ้าสาว'}</span>
              <DcArrowRightIcon className="hidden sm:inline-block w-[18px] h-[18px]" />
            </Link>
          </div>
        </div>
      </section>

      {/* ===================================================================
          3. THE 3 ZONES — พร้อมไอคอนและภาพตัวอย่างจริงจากโฟลเดอร์ Art/
         =================================================================== */}
      {(visibleZones.length > 0 || trackBanner.enabled !== false) && (
        <section className="relative z-10 container-dc pb-10 sm:pb-[56px]">
          {visibleZones.length > 0 && (
            <>
              <div className="text-center max-w-[720px] mx-auto mb-[22px] sm:mb-[40px]">
                <SectionFloralDivider variant="roses" className="!mt-0 !mb-3" />
                <div className="font-cormorant text-[20px] sm:text-[22px]" style={{ color: 'var(--gold)' }}>
                  {homeZonesCfg.eyebrow || 'the bridal chamber'}
                </div>
                <h2 className="mt-1.5 sm:mt-2 mb-0 text-[28px] sm:text-[42px] font-semibold leading-[1.3]">
                  {homeZonesCfg.heading?.trim()
                    ? homeZonesCfg.heading
                    : `ห้องหอของเซวี่ มี ${visibleZones.length} โซน`}
                </h2>
              </div>

              {/* การ์ดโซนบนจอคอม */}
              <div
                className={`hidden md:grid gap-6 ${
                  visibleZones.length === 1
                    ? 'md:grid-cols-1 max-w-[440px] mx-auto'
                    : visibleZones.length === 2
                      ? 'md:grid-cols-2 max-w-[860px] mx-auto'
                      : 'md:grid-cols-3'
                }`}
              >
                {visibleZones.map((z) => {
                  const zoneTone =
                    z.key === 'ready'
                      ? 'xevie-hover-card--gold'
                      : z.key === 'wallpapers'
                        ? 'xevie-hover-card--blue'
                        : '';
                  return (
                  <Link
                    key={z.key}
                    to={z.to}
                    className={`xevie-hover-card ${zoneTone} group p-6 rounded-[26px] flex flex-col min-w-0`}
                    style={{
                      background: `linear-gradient(160deg, ${z.bgGrad}, rgba(26, 13, 39, 0.92))`,
                      border: `1.5px solid ${z.tint}`,
                      color: 'var(--cream)',
                      boxShadow: z.glow,
                    }}
                  >
                    <div
                      className="relative aspect-[16/10] w-full rounded-[18px] overflow-hidden mb-5"
                      style={{
                        background: '#0c0514',
                        border: '1px solid rgba(255, 255, 255, 0.1)',
                      }}
                    >
                      {/\.(mp4|webm|mov)(\?.*)?$/i.test(z.previewSrc) ? (
                        <video
                          ref={ensureInlineMutedAutoplay}
                          src={z.previewSrc}
                          autoPlay
                          loop
                          muted
                          playsInline
                          preload="metadata"
                          className={`xevie-bg-video w-full h-full pointer-events-none ${z.previewFit} transition-transform duration-500 group-hover:scale-[1.04]`}
                        />
                      ) : (
                        <img
                          src={z.previewSrc}
                          alt={z.title}
                          loading="lazy"
                          className={`w-full h-full ${z.previewFit} transition-transform duration-500 group-hover:scale-[1.04]`}
                        />
                      )}
                      {z.iconSrc && (
                        <span
                          className="absolute left-3 top-3 w-11 h-11 rounded-full flex items-center justify-center p-1.5 backdrop-blur-md"
                          style={{
                            background: 'rgba(10, 5, 16, 0.78)',
                            border: `1px solid ${z.tint}`,
                          }}
                        >
                          <img src={z.iconSrc} alt="" loading="lazy" className="w-full h-full object-contain" />
                        </span>
                      )}
                    </div>

                    <h3 className="m-0 mb-2 text-[25px] font-semibold">{z.title}</h3>
                    <p className="m-0 text-[15.5px] leading-[1.7]" style={{ color: 'var(--muted)' }}>
                      {z.textDesktop}
                    </p>
                    <div
                      className="mt-auto pt-5 inline-flex items-center gap-2 font-semibold"
                      style={{ color: z.tintSoft }}
                    >
                      <span>{z.cta}</span>
                      <DcArrowRightIcon className="w-[18px] h-[18px] transition-transform duration-200 group-hover:translate-x-1.5" />
                    </div>
                  </Link>
                  );
                })}
              </div>

              {/* การ์ดโซนบนมือถือ */}
              <div className="flex md:hidden flex-col gap-3.5">
                {visibleZones.map((z) => (
                  <Link
                    key={z.key}
                    to={z.to}
                    className="flex items-center gap-4 p-4 rounded-[20px]"
                    style={{
                      background: `linear-gradient(160deg, ${z.bgGrad}, rgba(26, 13, 39, 0.92))`,
                      border: `1.5px solid ${z.tint}`,
                      color: 'var(--cream)',
                    }}
                  >
                    {z.iconSrc && (
                      <span
                        className="w-[54px] h-[54px] shrink-0 rounded-2xl inline-flex items-center justify-center p-2"
                        style={{
                          background: 'rgba(10, 5, 16, 0.65)',
                          border: `1px solid ${z.tint}`,
                        }}
                      >
                        <img src={z.iconSrc} alt="" loading="lazy" className="w-full h-full object-contain" />
                      </span>
                    )}
                    <span className="flex-1 min-w-0">
                      <span className="font-heading-th block text-[21px] font-bold leading-snug">
                        {z.title}
                      </span>
                      <span
                        className="block mt-0.5 text-[14px] leading-[1.55]"
                        style={{ color: 'var(--muted)' }}
                      >
                        {z.textMobile}
                      </span>
                    </span>
                  </Link>
                ))}
              </div>
            </>
          )}

          {/* แถบลิงก์ไปหน้าเช็กเลขพัสดุ พร้อมจิบิเซวี่ */}
          {trackBanner.enabled !== false && (
            <Link
              to="/track"
              className="xevie-hover-card xevie-hover-card--blue group mt-4 sm:mt-6 flex items-center justify-between gap-3 sm:gap-6 px-5 sm:px-7 py-3.5 sm:py-4 rounded-[16px] sm:rounded-[20px] min-h-[58px] box-border"
              style={{
                background: 'var(--card)',
                border: '1px solid var(--line)',
                color: 'var(--cream)',
              }}
            >
              <span className="flex items-center gap-3 sm:gap-3.5 text-[15px] sm:text-[17px]">
                {trackBanner.chibiImageUrl && (
                  <img
                    src={trackBanner.chibiImageUrl}
                    alt=""
                    loading="lazy"
                    className="w-10 h-10 sm:w-11 sm:h-11 object-contain shrink-0"
                  />
                )}
                <span className="sm:hidden">{trackBanner.textMobile || trackBanner.textDesktop}</span>
                <span className="hidden sm:inline">{trackBanner.textDesktop}</span>
              </span>
              <span className="inline-flex items-center gap-2 font-semibold shrink-0" style={{ color: 'var(--blue)' }}>
                <DcSearchIcon className="hidden sm:inline-block w-5 h-5" />
                <span className="sm:hidden">→</span>
                <span className="hidden sm:inline">{trackBanner.ctaText || 'เช็กพัสดุ'} →</span>
              </span>
            </Link>
          )}
        </section>
      )}

      {/* ===================================================================
          4. CHANNELS & COMMUNITY — ช่องทางติดตาม + ตารางไลฟ์ Discord & QR จาก Art/
         =================================================================== */}
      <section id="channels" className="container-dc pb-14 sm:pb-[104px] scroll-mt-20">
        <div
          className="p-[28px_20px] sm:p-[48px_32px] rounded-[26px] sm:rounded-[32px] text-center space-y-8"
          style={{
            background:
              'radial-gradient(600px 300px at 50% 0%, rgba(255, 111, 192, 0.2), transparent 70%), var(--card)',
            border: '1px solid var(--line)',
          }}
        >
          <div>
            <SectionFloralDivider variant="heart" className="!mt-0 !mb-2" />
            <h2 className="mt-1 sm:mt-2 mb-2 text-[26px] sm:text-[36px] font-semibold leading-[1.3]">
              ตามเซวี่ได้ที่ไหนบ้าง
            </h2>
            <p
              className="mx-auto mb-[22px] sm:mb-7 max-w-[560px] text-[15px] sm:text-[16px] leading-[1.7]"
              style={{ color: 'var(--muted)' }}
            >
              ห้องหอเปิด 24 ชั่วโมงสำหรับผู้สมัครสามีใหม่ (และแฟนคลับที่แค่อยากมาฮา)
            </p>

            <SocialButtons socials={config.socials} />
          </div>

          {/* ตารางกิจกรรม Discord + ป้ายทางเข้า QR + โดเนท จากโฟลเดอร์ Art/กราฟิกอื่นๆ */}
          <div
            className="pt-7 text-left space-y-5"
            style={{ borderTop: '1px solid rgba(255, 143, 208, 0.2)' }}
          >
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
              {/* ตารางกิจกรรม Discord */}
              <button
                type="button"
                onClick={() =>
                  setZoomImg({
                    src: '/art/discord-schedule.webp',
                    title: 'ตารางกิจกรรมห้องหอ Discord (20.30 น. เป็นต้นไป)',
                  })
                }
                className="xevie-hover-card lg:col-span-8 p-0 border-0 rounded-[22px] overflow-hidden cursor-pointer text-left group relative"
                style={{
                  background: '#10061a',
                  border: '1px solid var(--line)',
                }}
                aria-label="ขยายดูตารางกิจกรรม Discord"
              >
                <img
                  src="/art/discord-schedule.webp"
                  alt="ตารางกิจกรรม Discord ของเซวี่ 20.30 น. เป็นต้นไป"
                  loading="lazy"
                  className="w-full h-full object-cover block transition-transform duration-500 group-hover:scale-[1.02]"
                />
              </button>

              {/* ป้าย QR ทางเข้าห้องหอ Discord */}
              <div
                className="xevie-hover-card xevie-hover-card--blue lg:col-span-4 rounded-[22px] overflow-hidden flex flex-col"
                style={{
                  background: '#10061a',
                  border: '1px solid rgba(154, 208, 255, 0.4)',
                }}
              >
                <button
                  type="button"
                  onClick={() =>
                    setZoomImg({
                      src: '/art/discord-qr.webp',
                      title: 'สแกน QR เข้าห้องหอ Discord ของเซวี่',
                    })
                  }
                  className="p-0 border-0 bg-transparent cursor-pointer overflow-hidden flex-1"
                  aria-label="ขยายดู QR เข้าห้องหอ Discord"
                >
                  <img
                    src="/art/discord-qr.webp"
                    alt="QR Code ทางเข้า Discord ห้องหอของเซวี่"
                    loading="lazy"
                    className="w-full h-full object-cover block"
                  />
                </button>
                {discordSocial && (
                  <div className="p-3.5 text-center">
                    <a
                      href={discordSocial.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-b w-full min-h-[44px] text-[14.5px]"
                    >
                      เข้าห้องหอ Discord (18+) →
                    </a>
                  </div>
                )}
              </div>
            </div>

            {/* แบนเนอร์สนับสนุนเซวี่ (Donate Banner จาก Art/กราฟิกอื่นๆ/โดเนท.png) */}
            {gankSocial && (
              <a
                href={gankSocial.url}
                target="_blank"
                rel="noopener noreferrer"
                className="xevie-hover-card xevie-hover-card--gold block rounded-[20px] overflow-hidden"
                style={{ border: '1px solid rgba(240, 207, 138, 0.45)' }}
              >
                <img
                  src="/art/banner-donate.webp"
                  alt="สนับสนุนค่าขนมและห้องหอของเซวี่ (Donate Now)"
                  loading="lazy"
                  className="w-full max-h-[190px] object-cover block"
                />
              </a>
            )}
          </div>
        </div>
      </section>
      </div>

      {/* Lightbox ขยายดูตาราง Discord / QR */}
      {zoomImg && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={zoomImg.title}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
          onClick={() => setZoomImg(null)}
        >
          <div
            className="double-gold-outer max-w-3xl w-full"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="double-gold-inner p-4 sm:p-6 space-y-4" style={{ background: '#14091f' }}>
              <div className="flex items-center justify-between gap-3">
                <h3 className="m-0 text-[17px] sm:text-[19px] font-semibold">{zoomImg.title}</h3>
                <button
                  type="button"
                  onClick={() => setZoomImg(null)}
                  aria-label="ปิดภาพขยาย"
                  className="icon-btn"
                >
                  ✕
                </button>
              </div>
              <div className="rounded-2xl overflow-hidden bg-[#06020b] border border-[var(--line)] flex items-center justify-center p-2">
                <img
                  src={zoomImg.src}
                  alt={zoomImg.title}
                  className="max-h-[72vh] w-auto object-contain rounded-xl"
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
