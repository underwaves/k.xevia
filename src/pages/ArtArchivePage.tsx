import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useSite } from '@/context/SiteContext';
import type { ArtGalleryEntry } from '@/types';
import {
  ART_GALLERY_ITEMS,
  type ArtGalleryCategory,
  type ArtGalleryItem,
} from '@/data/artGallery';
import {
  DcArrowRightIcon,
  DcDownloadIcon,
  SectionFloralDivider,
  SpiritFlame,
} from '@/components/GhostBrideOrnaments';

const GALLERY_TABS: Array<{ id: 'all' | ArtGalleryCategory; label: string }> = [
  { id: 'all', label: 'ทั้งหมด' },
  { id: 'promo', label: 'ภาพโปรโมท & ฉาก' },
  { id: 'character', label: 'ตัวละครเซวี่' },
  { id: 'chibi', label: 'จิบิ & พวงกุญแจ' },
  { id: 'community', label: 'คอมมูนิตี้ & มีม' },
];

export function ArtArchivePage() {
  const { config } = useSite();
  const [galleryItems, setGalleryItems] = useState<ArtGalleryItem[]>(ART_GALLERY_ITEMS);
  const [galleryTab, setGalleryTab] = useState<'all' | ArtGalleryCategory>('all');
  const [lightboxItem, setLightboxItem] = useState<ArtGalleryItem | null>(null);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    let mounted = true;
    fetch('/api/art-gallery')
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { items?: ArtGalleryEntry[] } | null) => {
        if (mounted && data && Array.isArray(data.items)) {
          setGalleryItems(
            data.items.map((it) => ({
              id: String(it.id),
              title: it.title,
              category: it.category,
              src: it.image_url,
              fit: it.fit,
              downloadUrl: it.download_url || undefined,
              allowDownload: Boolean(it.allow_download),
            }))
          );
        }
      })
      .catch(() => {
        // fallback to ART_GALLERY_ITEMS
      });

    return () => {
      mounted = false;
    };
  }, []);

  const handleDownloadArtwork = async (item: ArtGalleryItem) => {
    if (!item.allowDownload) return;
    const targetUrl = item.downloadUrl || item.src;
    if (!targetUrl) return;
    setDownloading(true);
    try {
      const res = await fetch(targetUrl);
      const blob = await res.blob();
      const objUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = objUrl;
      const ext = targetUrl.split('.').pop()?.split('?')[0] || 'webp';
      a.download = `xevie-art-${item.id}.${ext}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(objUrl);
    } catch {
      window.open(targetUrl, '_blank', 'noopener,noreferrer');
    } finally {
      setDownloading(false);
    }
  };

  const visibleArt =
    galleryTab === 'all'
      ? galleryItems
      : galleryItems.filter((item) => item.category === galleryTab);

  const archiveCopy = config.artArchive;

  return (
    <div className="relative container-dc pt-8 pb-16 sm:pb-[104px]">
      {/* ส่วนหัวหน้าผลงานอาร์ต */}
      <div className="relative text-center max-w-[780px] mx-auto mb-9 sm:mb-12">
        <SpiritFlame
          width={28}
          height={42}
          tone="pink"
          className="hidden sm:inline-block absolute left-0 top-6"
        />
        <SpiritFlame
          width={24}
          height={36}
          tone="pink"
          delayClass="dc-flame-2"
          className="hidden sm:inline-block absolute right-0 top-12"
        />

        <SectionFloralDivider variant="roses" className="!mt-0 !mb-2" />

        <div className="font-cormorant text-[20px] sm:text-[22px]" style={{ color: 'var(--gold)' }}>
          {archiveCopy?.eyebrow || 'official art archive'}
        </div>
        <h1 className="mt-1.5 mb-3 text-[30px] sm:text-[46px] font-semibold leading-[1.25]">
          {archiveCopy?.heading || 'คลังผลงานอาร์ตของเซวี่'}
        </h1>
        <p
          className="m-0 text-[15.5px] sm:text-[17px] leading-[1.75]"
          style={{ color: 'var(--muted)' }}
        >
          {archiveCopy?.description ||
            'รวมภาพโปรโมท ตัวละคร จิบิพวงกุญแจ และกราฟิกทางการของเซวี่ คลิกที่ภาพเพื่อขยายดูขนาดเต็ม'}
        </p>

        {/* แถบปุ่มกรองหมวดหมู่ */}
        <div
          role="group"
          aria-label="หมวดคลังภาพอาร์ต"
          className="mt-6 flex flex-wrap items-center justify-center gap-2"
        >
          {GALLERY_TABS.map((tab) => {
            const active = galleryTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                aria-pressed={active}
                onClick={() => setGalleryTab(tab.id)}
                className={`dc-chip text-[14px] px-4 ${active ? 'is-active' : ''}`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* กริดผลงานอาร์ต */}
      <section aria-label="รายการผลงานอาร์ต">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5">
          {visibleArt.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setLightboxItem(item)}
              className="group p-0 border-0 bg-transparent text-left cursor-pointer flex flex-col min-w-0"
            >
              <div
                className="xevie-hover-card relative aspect-[4/5] w-full rounded-[18px] sm:rounded-[20px] overflow-hidden flex items-center justify-center"
                style={{
                  background:
                    item.fit === 'contain'
                      ? 'radial-gradient(180px 180px at 50% 55%, rgba(255, 111, 192, 0.22), transparent 72%), #12081c'
                      : '#12081c',
                  border: '1px solid var(--line)',
                }}
              >
                <img
                  src={item.src}
                  alt={item.title}
                  loading="lazy"
                  draggable={Boolean(item.allowDownload)}
                  onContextMenu={
                    item.allowDownload ? undefined : (e) => e.preventDefault()
                  }
                  className={
                    item.fit === 'cover'
                      ? 'w-full h-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-[1.04]'
                      : 'w-full h-full object-contain p-3.5 transition-transform duration-500 ease-out group-hover:scale-[1.05]'
                  }
                />
              </div>
              <span
                className="mt-2 px-1 text-[13.5px] sm:text-[14.5px] font-medium line-clamp-1 transition-colors duration-200 group-hover:text-[var(--pink-soft)]"
                style={{ color: 'var(--cream)' }}
              >
                {item.title}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* กรอบทองซ้อนสองชั้น: ข้อตกลงการใช้ภาพ + ลิงก์ไปหน้าเครดิตนักวาด */}
      <div className="mt-14 sm:mt-16 double-gold-outer">
        <div className="double-gold-inner p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-5 sm:gap-8">
          <div className="flex-1 basis-[380px] min-w-0">
            <h2 className="m-0 mb-2 text-[22px] font-semibold">
              {archiveCopy?.termsTitle || 'ข้อตกลงการใช้ภาพ'}
            </h2>
            <p className="m-0 text-[15px] leading-[1.75]" style={{ color: 'var(--muted)' }}>
              {archiveCopy?.termsBody ||
                'ภาพและตัวละครทั้งหมดเป็นลิขสิทธิ์ของเจ้าของผลงาน ห้ามนำไปแก้ไข ดัดแปลง หรือใช้เพื่อการค้าโดยไม่ได้รับอนุญาต วอลเปเปอร์ฟรีใช้ส่วนตัวได้เท่านั้น'}
            </p>
          </div>
          <Link to="/credits" className="btn-s min-h-[48px] w-full sm:w-auto shrink-0">
            <span>ดูเครดิตผู้สร้างสรรค์</span>
            <DcArrowRightIcon className="w-[18px] h-[18px]" />
          </Link>
        </div>
      </div>

      {/* Lightbox ขยายดูภาพอาร์ต */}
      {lightboxItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lightboxItem.title}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
          onClick={() => setLightboxItem(null)}
        >
          <div
            className="double-gold-outer max-w-2xl w-full max-h-[92vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="double-gold-inner p-4 sm:p-6 space-y-4" style={{ background: '#14091f' }}>
              <div className="flex items-center justify-between gap-3">
                <h3 className="m-0 text-[18px] sm:text-[20px] font-semibold">
                  {lightboxItem.title}
                </h3>
                <button
                  type="button"
                  onClick={() => setLightboxItem(null)}
                  aria-label="ปิดภาพขยาย"
                  className="icon-btn"
                >
                  ✕
                </button>
              </div>

              <div
                className="rounded-2xl overflow-hidden bg-[#06020b] border border-[var(--line)] flex items-center justify-center p-2"
                onContextMenu={
                  lightboxItem.allowDownload ? undefined : (e) => e.preventDefault()
                }
              >
                <img
                  src={lightboxItem.src}
                  alt={lightboxItem.title}
                  draggable={Boolean(lightboxItem.allowDownload)}
                  className="max-h-[68vh] w-auto object-contain rounded-xl"
                />
              </div>

              {lightboxItem.allowDownload && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={downloading}
                    onClick={() => handleDownloadArtwork(lightboxItem)}
                    className="btn-p min-h-[44px] px-5 text-[15px]"
                  >
                    <DcDownloadIcon className="w-[18px] h-[18px]" />
                    <span>{downloading ? 'กำลังดาวน์โหลด...' : 'ดาวน์โหลดภาพ'}</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
