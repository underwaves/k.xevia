import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { DEFAULT_SITE_CONFIG } from '@/config/site.config';
import { useSite } from '@/context/SiteContext';
import {
  DcArrowRightIcon,
  DcDownloadIcon,
  DcHeartIcon,
  GoldSparkle,
  GothicRose,
  SpiritFlame,
} from '@/components/GhostBrideOrnaments';

function isVideoMedia(url: string): boolean {
  return /\.(mp4|webm|mov)(\?.*)?$/i.test(url || '');
}

export function StoryPage() {
  const { config } = useSite();
  const [certModalOpen, setCertModalOpen] = useState(false);

  const st = config.story || DEFAULT_SITE_CONFIG.story;
  const chapters =
    Array.isArray(st.chapters) && st.chapters.length > 0
      ? st.chapters
      : DEFAULT_SITE_CONFIG.story.chapters;
  const qualifications = Array.isArray(st.qualifications)
    ? st.qualifications
    : DEFAULT_SITE_CONFIG.story.qualifications;
  const canDownloadCert = st.allowCertDownload !== false;

  const discord = config.socials.find(
    (s) => s.id === 'discord' && s.enabled && /^https?:\/\//i.test(s.url || '')
  );

  const heroSrc = st.heroImageUrl || '/art/promo-gothic-chains.webp';
  const certPreviewSrc = st.certPreviewImageUrl || '/art/marriage-certificate-preview.webp';
  const certFullSrc = st.certFullImageUrl || '/art/xevie-ghost-marriage-certificate.webp';

  return (
    <div className="container-dc pt-6 sm:pt-8 pb-16 sm:pb-24">
      {/* ส่วนหัวประวัติเจ้าสาว + ภาพประกอบหลัก */}
      <section className="flex flex-col lg:flex-row lg:items-center gap-8 lg:gap-12 mb-12 sm:mb-20">
        <div className="flex-1 lg:basis-[440px] min-w-0">
          <div className="font-cormorant text-[20px] sm:text-[22px]" style={{ color: 'var(--gold)' }}>
            {st.eyebrow}
          </div>
          <h1 className="mt-2 mb-4 sm:mb-[18px] text-[34px] sm:text-[52px] font-semibold leading-[1.25] whitespace-pre-line">
            {st.heading}
          </h1>
          <p
            className="m-0 text-[16px] sm:text-[18px] leading-[1.8] max-w-[520px] whitespace-pre-line"
            style={{ color: 'var(--muted)' }}
          >
            {st.intro}
          </p>
        </div>

        <div className="flex-1 lg:basis-[400px] min-w-0 relative max-w-[520px] w-full mx-auto lg:mx-0">
          <div
            className="relative p-2.5 sm:p-3 rounded-[24px] sm:rounded-[28px]"
            style={{
              background: 'linear-gradient(160deg, #2a1238, #12081c)',
              border: '1px solid var(--gold)',
              boxShadow:
                '0 0 0 6px rgba(240, 207, 138, 0.1), 0 0 60px rgba(255, 95, 183, 0.4)',
            }}
          >
            <div className="aspect-square overflow-hidden rounded-[18px] bg-black">
              {isVideoMedia(heroSrc) ? (
                <video
                  src={heroSrc}
                  autoPlay
                  loop
                  muted
                  controls
                  playsInline
                  className={`w-full h-full block ${
                    st.heroImageFit === 'contain' ? 'object-contain p-2' : 'object-cover'
                  }`}
                />
              ) : (
                <img
                  src={heroSrc}
                  alt={st.heading.replace(/\s+/g, ' ')}
                  className={`w-full h-full block ${
                    st.heroImageFit === 'contain' ? 'object-contain p-2' : 'object-cover'
                  }`}
                />
              )}
            </div>
            <GothicRose
              tone="red"
              size={56}
              className="w-[42px] h-[42px] sm:w-[56px] sm:h-[56px] absolute -left-3 -top-3.5 sm:-left-[24px] sm:-top-[24px]"
            />
            <GothicRose
              tone="blue"
              size={46}
              className="w-[36px] h-[36px] sm:w-[46px] sm:h-[46px] absolute -right-2.5 -bottom-3 sm:-right-[18px] sm:-bottom-[18px]"
            />
          </div>

          <SpiritFlame
            width={30}
            height={46}
            className="hidden sm:block absolute -right-[30px] top-[60px]"
          />
        </div>
      </section>

      {/* เนื้อเรื่องแต่ละบท (แก้ไข เพิ่ม ลบ สลับลำดับได้จากหลังบ้าน) */}
      <div className="flex flex-col gap-5">
        {chapters.map((c, idx) => {
          const toneClass =
            idx % 3 === 1
              ? 'xevie-hover-card--blue'
              : idx % 3 === 2
                ? 'xevie-hover-card--gold'
                : '';
          return (
            <article
              key={c.id || idx}
              className={`xevie-hover-card ${toneClass} group flex flex-col md:flex-row md:items-center gap-5 md:gap-9 p-6 sm:p-[32px_36px] rounded-[24px] sm:rounded-[28px]`}
              style={{
                background: 'var(--card)',
                border: '1px solid var(--line)',
              }}
            >
              <div
                className="md:basis-[96px] md:shrink-0 font-cormorant text-[56px] sm:text-[84px] leading-none select-none"
                style={{ color: c.tint || '#ff6fc0' }}
              >
                {c.numberLabel}
              </div>

              <div className="flex-1 min-w-0">
                <h2 className="m-0 mb-2.5 text-[22px] sm:text-[28px] font-semibold">{c.title}</h2>
                <p
                  className="m-0 text-[16px] sm:text-[17px] leading-[1.8] whitespace-pre-line"
                  style={{ color: 'var(--muted)' }}
                >
                  {c.body}
                </p>
              </div>

              {c.imageUrl && (
                <div
                  className="w-full md:w-[168px] h-[180px] md:h-[168px] shrink-0 rounded-[20px] overflow-hidden"
                  style={{
                    background: '#10061a',
                    border: `1px solid ${c.tint || '#ff6fc0'}`,
                  }}
                >
                  {isVideoMedia(c.imageUrl) ? (
                    <video
                      src={c.imageUrl}
                      autoPlay
                      loop
                      muted
                      controls
                      playsInline
                      className={`w-full h-full ${
                        c.imageFit === 'contain' ? 'object-contain p-1.5' : 'object-cover'
                      }`}
                    />
                  ) : (
                    <img
                      src={c.imageUrl}
                      alt={c.title}
                      loading="lazy"
                      className={`w-full h-full ${
                        c.imageFit === 'contain' ? 'object-contain p-1.5' : 'object-cover'
                      } transition-transform duration-500 group-hover:scale-[1.05]`}
                    />
                  )}
                </div>
              )}
            </article>
          );
        })}
      </div>

      {/* กรอบทองซ้อนสองชั้น: ใบสมัครสามีใหม่ & ทะเบียนสมรสผีเจ้าสาว */}
      <div className="mt-10 sm:mt-[56px] double-gold-outer">
        <div className="double-gold-inner p-6 sm:p-[40px_36px] grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div>
              <div className="xevie-eyebrow-italic">
                <GoldSparkle size={18} />
                <span>{st.certEyebrow}</span>
              </div>
              <h2 className="mt-2.5 mb-0 text-[26px] sm:text-[34px] font-semibold leading-[1.3]">
                {st.certHeading}
              </h2>
              <p
                className="mt-3 mb-0 text-[15px] sm:text-[16px] leading-[1.75] whitespace-pre-line"
                style={{ color: 'var(--muted)' }}
              >
                {st.certDescription}
              </p>
            </div>

            {qualifications.length > 0 && (
              <ul className="m-0 p-0 list-none flex flex-col gap-3 text-[16px] sm:text-[17px]">
                {qualifications.map((q, idx) => (
                  <li key={idx} className="flex items-start sm:items-center gap-3">
                    <span className="mt-1 sm:mt-0 shrink-0" style={{ color: '#ff6fc0' }}>
                      <DcHeartIcon filled className="w-[22px] h-[22px]" />
                    </span>
                    <span>{q}</span>
                  </li>
                ))}
              </ul>
            )}

            <div className="flex flex-wrap gap-3 pt-1">
              {canDownloadCert && (
                <a
                  href={certFullSrc}
                  download="Xevie-Ghost-Marriage-Certificate"
                  className="btn-s min-h-[46px] px-5 text-[15px]"
                >
                  <DcDownloadIcon className="w-[18px] h-[18px]" />
                  <span>{st.certDownloadLabel}</span>
                </a>
              )}
              <button
                type="button"
                onClick={() => setCertModalOpen(true)}
                className="btn-s min-h-[46px] px-5 text-[15px]"
              >
                {st.certZoomLabel}
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 flex justify-center">
            <button
              type="button"
              onClick={() => setCertModalOpen(true)}
              aria-label="คลิกเพื่อขยายดูใบทะเบียนสมรสฉบับผีเจ้าสาว"
              className="xevie-hover-card xevie-hover-card--gold p-2 rounded-[22px] cursor-pointer max-w-[290px] w-full"
              style={{
                background: '#10061a',
                border: '1.5px solid var(--gold)',
                boxShadow: '0 0 40px rgba(255, 111, 192, 0.28)',
              }}
            >
              <img
                src={certPreviewSrc}
                alt={st.certHeading}
                loading="lazy"
                className="w-full h-auto rounded-[16px] block"
              />
            </button>
          </div>
        </div>
      </div>

      {/* ปุ่มท้ายหน้า */}
      <div className="mt-9 sm:mt-10 flex flex-col sm:flex-row justify-center gap-3.5">
        {discord ? (
          <a
            href={discord.url}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-p w-full sm:w-auto"
          >
            <span>{st.discordCtaLabel}</span>
            <DcArrowRightIcon className="w-[18px] h-[18px]" />
          </a>
        ) : (
          <Link to="/#channels" className="btn-p w-full sm:w-auto">
            <span>{st.discordCtaLabel}</span>
            <DcArrowRightIcon className="w-[18px] h-[18px]" />
          </Link>
        )}

        <Link to="/shop" className="btn-s w-full sm:w-auto">
          {st.shopCtaLabel}
        </Link>
      </div>

      {/* Modal ขยายดูใบทะเบียนสมรสผีเจ้าสาว */}
      {certModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={st.certHeading}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
          onClick={() => setCertModalOpen(false)}
        >
          <div
            className="double-gold-outer max-w-xl w-full max-h-[92vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="double-gold-inner p-4 sm:p-6 space-y-4" style={{ background: '#14091f' }}>
              <div className="flex items-center justify-between gap-3">
                <h3 className="m-0 text-[18px] sm:text-[20px] font-semibold">{st.certHeading}</h3>
                <button
                  type="button"
                  onClick={() => setCertModalOpen(false)}
                  aria-label="ปิดหน้าต่าง"
                  className="icon-btn"
                >
                  ✕
                </button>
              </div>

              <div className="rounded-2xl overflow-hidden bg-[#06020b] border border-[var(--line)] flex items-center justify-center p-2">
                <img
                  src={certFullSrc}
                  alt={st.certHeading}
                  className="max-h-[68vh] w-auto object-contain rounded-xl"
                />
              </div>

              {canDownloadCert && (
                <div className="flex justify-end">
                  <a
                    href={certFullSrc}
                    download="Xevie-Ghost-Marriage-Certificate"
                    className="btn-p min-h-[46px] px-6 text-[15px]"
                  >
                    <DcDownloadIcon className="w-[18px] h-[18px]" />
                    <span>{st.certDownloadLabel}</span>
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
