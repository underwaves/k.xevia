import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Calendar,
  Dices,
  ExternalLink,
  Film,
  Gift,
  Megaphone,
  Pin,
  Play,
  Sparkles,
  X,
  ZoomIn,
} from 'lucide-react';
import {
  EVENT_CATEGORY_LABELS,
  EVENT_STATUS_LABELS,
  type EventCategory,
  type EventEntry,
  type EventStatus,
} from '@/types';
import { SectionFloralDivider, SpiritFlame } from '@/components/GhostBrideOrnaments';

function extractYoutubeEmbedUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  try {
    const u = new URL(trimmed);
    const host = u.hostname.replace(/^www\./, '').toLowerCase();
    let videoId = '';
    if (host === 'youtu.be') {
      videoId = u.pathname.replace(/^\//, '').split('/')[0];
    } else if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
      if (u.pathname.startsWith('/watch')) {
        videoId = u.searchParams.get('v') || '';
      } else if (u.pathname.startsWith('/shorts/')) {
        videoId = u.pathname.split('/')[2] || '';
      } else if (u.pathname.startsWith('/embed/')) {
        videoId = u.pathname.split('/')[2] || '';
      } else if (u.pathname.startsWith('/live/')) {
        videoId = u.pathname.split('/')[2] || '';
      }
    }
    if (videoId && /^[a-zA-Z0-9_-]{6,20}$/.test(videoId)) {
      return `https://www.youtube-nocookie.com/embed/${videoId}?rel=0`;
    }
  } catch {
    return null;
  }
  return null;
}

function isDirectVideo(url: string | null | undefined): boolean {
  if (!url) return false;
  return /\.(mp4|webm|mov)(\?.*)?$/i.test(url.trim());
}

function CategoryIcon({ category, className = 'w-4 h-4' }: { category: EventCategory; className?: string }) {
  if (category === 'giveaway') return <Gift className={className} aria-hidden="true" />;
  if (category === 'clip') return <Film className={className} aria-hidden="true" />;
  if (category === 'announcement') return <Megaphone className={className} aria-hidden="true" />;
  return <Sparkles className={className} aria-hidden="true" />;
}

function statusPillStyle(status: EventStatus): React.CSSProperties {
  if (status === 'active') {
    return {
      background: 'rgba(38, 122, 88, 0.28)',
      border: '1px solid rgba(116, 218, 172, 0.5)',
      color: '#cbf7e2',
    };
  }
  if (status === 'upcoming') {
    return {
      background: 'rgba(240, 207, 138, 0.16)',
      border: '1px solid rgba(240, 207, 138, 0.45)',
      color: 'var(--gold)',
    };
  }
  return {
    background: 'rgba(255, 255, 255, 0.06)',
    border: '1px solid rgba(255, 255, 255, 0.16)',
    color: 'var(--muted)',
  };
}

function categoryTint(category: EventCategory): { color: string; bg: string; border: string } {
  if (category === 'giveaway') {
    return {
      color: 'var(--pink-soft)',
      bg: 'rgba(255, 111, 192, 0.16)',
      border: 'rgba(255, 111, 192, 0.42)',
    };
  }
  if (category === 'clip') {
    return {
      color: 'var(--blue)',
      bg: 'rgba(154, 208, 255, 0.15)',
      border: 'rgba(154, 208, 255, 0.42)',
    };
  }
  if (category === 'announcement') {
    return {
      color: '#d8b4fe',
      bg: 'rgba(168, 85, 247, 0.16)',
      border: 'rgba(192, 132, 252, 0.4)',
    };
  }
  return {
    color: 'var(--gold)',
    bg: 'rgba(240, 207, 138, 0.15)',
    border: 'rgba(240, 207, 138, 0.42)',
  };
}

export function EventsPage() {
  const [events, setEvents] = useState<EventEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeCategory, setActiveCategory] = useState<'all' | EventCategory>('all');
  const [lightboxImage, setLightboxImage] = useState<{ src: string; title: string } | null>(null);

  const loadEvents = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/events');
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'ไม่สามารถโหลดข้อมูลอีเว้นท์ได้ในขณะนี้');
        return;
      }
      setEvents(Array.isArray(data.events) ? data.events : []);
    } catch {
      setError('ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้ กรุณาลองใหม่อีกครั้ง');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEvents();
  }, []);

  useEffect(() => {
    if (!lightboxImage) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxImage(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxImage]);

  const filtered = useMemo(() => {
    if (activeCategory === 'all') return events;
    return events.filter((e) => e.category === activeCategory);
  }, [events, activeCategory]);

  const categories: Array<{ id: 'all' | EventCategory; label: string }> = [
    { id: 'all', label: 'ทั้งหมด' },
    { id: 'giveaway', label: EVENT_CATEGORY_LABELS.giveaway },
    { id: 'clip', label: EVENT_CATEGORY_LABELS.clip },
    { id: 'event', label: EVENT_CATEGORY_LABELS.event },
    { id: 'announcement', label: EVENT_CATEGORY_LABELS.announcement },
  ];

  return (
    <div className="pb-20">
      {/* ส่วนหัวหน้าโซนอีเว้นท์ */}
      <section className="container-dc pt-8 sm:pt-12 pb-6 text-center">
        <div className="xevie-eyebrow-italic justify-center">
          <SpiritFlame width={20} height={24} />
          <span>Events · Giveaways &amp; Clips</span>
          <SpiritFlame width={20} height={24} />
        </div>

        <h1 className="mt-3 mb-0 text-[34px] sm:text-[48px] font-bold leading-tight">
          โซนอีเว้นท์ &amp; แจกของห้องหอ
        </h1>

        <p
          className="mt-3 mx-auto max-w-[660px] text-[15px] sm:text-[16.5px] leading-[1.75]"
          style={{ color: 'var(--muted)' }}
        >
          รวมกิจกรรมสุ่มแจกของคืนยอดโดเนท คลิปไฮไลต์ และลิงก์ร่วมสนุกพิเศษจากเซวี่ อัปเดตไว้ครบในที่เดียวค่ะ
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link to="/gacha" className="btn-p min-h-[48px] px-6 text-[15px]">
            <Dices className="w-5 h-5" aria-hidden="true" />
            <span>ไปตู้สุ่มฟรีรายวัน</span>
          </Link>
          <Link to="/notes" className="btn-s min-h-[48px] px-6 text-[15px]">
            <Sparkles className="w-4 h-4" aria-hidden="true" />
            <span>ฝากโน้ตถึงเซวี่</span>
          </Link>
        </div>

        <div className="mt-7">
          <SectionFloralDivider />
        </div>
      </section>

      {/* แถบกรองหมวดหมู่อีเว้นท์ */}
      <section className="container-dc mb-7">
        <div className="flex flex-wrap items-center justify-center gap-2">
          {categories.map((cat) => {
            const active = activeCategory === cat.id;
            const count =
              cat.id === 'all'
                ? events.length
                : events.filter((e) => e.category === cat.id).length;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategory(cat.id)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-[14px] font-medium cursor-pointer transition-all"
                style={{
                  background: active ? 'rgba(255, 111, 192, 0.22)' : 'rgba(22, 10, 34, 0.8)',
                  border: active ? '1.5px solid var(--pink)' : '1px solid var(--line)',
                  color: active ? 'var(--pink-soft)' : 'var(--cream)',
                }}
              >
                {cat.id !== 'all' && <CategoryIcon category={cat.id} className="w-4 h-4" />}
                <span>{cat.label}</span>
                <span className="text-xs opacity-70">({count})</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* รายการอีเว้นท์ / คลิป / ภาพแจกของ */}
      <section className="container-dc">
        {loading ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {[0, 1].map((i) => (
              <div
                key={i}
                className="h-[360px] rounded-[24px] animate-pulse"
                style={{
                  background: 'rgba(26, 13, 39, 0.7)',
                  border: '1px solid var(--line)',
                }}
              />
            ))}
          </div>
        ) : error ? (
          <div className="py-12 text-center space-y-4">
            <div
              className="inline-flex items-center gap-2 px-4 py-3 rounded-xl text-sm"
              style={{
                background: 'var(--danger-bg)',
                border: '1px solid var(--danger-border)',
                color: 'var(--danger-text)',
              }}
            >
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
            <div>
              <button type="button" onClick={loadEvents} className="btn-s text-sm">
                ลองโหลดใหม่อีกครั้ง
              </button>
            </div>
          </div>
        ) : filtered.length === 0 ? (
          <div
            className="rounded-[26px] p-12 text-center space-y-3"
            style={{
              background: 'rgba(22, 10, 34, 0.78)',
              border: '1px solid var(--line)',
            }}
          >
            <div className="text-4xl">🎁</div>
            <p className="text-[16px] font-medium m-0" style={{ color: 'var(--cream)' }}>
              ยังไม่มีรายการในหมวดนี้ในขณะนี้
            </p>
            <p className="text-sm m-0" style={{ color: 'var(--muted)' }}>
              ติดตามอัปเดตกิจกรรมสุ่มแจกของและคลิปใหม่ๆ ได้เร็วๆ นี้ค่ะ
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-7">
            {filtered.map((ev) => {
              const ytEmbed = extractYoutubeEmbedUrl(ev.video_embed_url);
              const directVideoUrl = isDirectVideo(ev.video_embed_url)
                ? ev.video_embed_url
                : isDirectVideo(ev.media_url)
                  ? ev.media_url
                  : null;
              const posterUrl = ev.media_url && !isDirectVideo(ev.media_url) ? ev.media_url : null;
              const externalClipUrl =
                ev.video_embed_url && !ytEmbed && !isDirectVideo(ev.video_embed_url)
                  ? ev.video_embed_url
                  : null;
              const catStyle = categoryTint(ev.category);

              return (
                <article
                  key={ev.id}
                  className={`rounded-[24px] overflow-hidden flex flex-col transition-all duration-300 hover:-translate-y-1 ${
                    ev.is_pinned && filtered.length > 1 ? 'lg:col-span-2' : ''
                  }`}
                  style={{
                    background: 'linear-gradient(160deg, #211033 0%, #13081f 100%)',
                    border: ev.is_pinned
                      ? '1.5px solid rgba(240, 207, 138, 0.55)'
                      : '1px solid var(--line)',
                    boxShadow: ev.is_pinned
                      ? '0 20px 50px rgba(0,0,0,0.65), 0 0 32px rgba(240, 207, 138, 0.14)'
                      : '0 16px 40px rgba(0,0,0,0.55)',
                  }}
                >
                  <div
                    className={`flex flex-col flex-1 ${
                      ev.is_pinned && filtered.length > 1 ? 'lg:grid lg:grid-cols-12' : ''
                    }`}
                  >
                    {/* โซนสื่อ: YouTube Embed / คลิปอัปโหลด / ภาพโปสเตอร์อีเว้นท์ */}
                    {(ytEmbed || directVideoUrl || posterUrl) && (
                      <div
                        className={`relative bg-[#0a0510] ${
                          ev.is_pinned && filtered.length > 1 ? 'lg:col-span-6' : ''
                        }`}
                      >
                        {ytEmbed ? (
                          <div className="relative w-full aspect-video">
                            <iframe
                              src={ytEmbed}
                              title={ev.title}
                              className="absolute inset-0 w-full h-full border-0"
                              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                              allowFullScreen
                              loading="lazy"
                            />
                          </div>
                        ) : directVideoUrl ? (
                          <video
                            src={directVideoUrl}
                            poster={posterUrl || undefined}
                            controls
                            playsInline
                            className="w-full h-full max-h-[380px] object-contain bg-black"
                          />
                        ) : posterUrl ? (
                          <button
                            type="button"
                            onClick={() => setLightboxImage({ src: posterUrl, title: ev.title })}
                            className="group relative block w-full h-full min-h-[240px] max-h-[380px] overflow-hidden cursor-zoom-in p-0 border-0 bg-transparent"
                            aria-label={`ขยายภาพ ${ev.title}`}
                          >
                            <img
                              src={posterUrl}
                              alt={ev.title}
                              loading="lazy"
                              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                            />
                            <span
                              className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium opacity-85 group-hover:opacity-100 transition-opacity"
                              style={{
                                background: 'rgba(10, 5, 16, 0.82)',
                                border: '1px solid rgba(255, 179, 222, 0.4)',
                                color: 'var(--cream)',
                              }}
                            >
                              <ZoomIn className="w-3.5 h-3.5" />
                              <span>ขยายภาพ</span>
                            </span>
                          </button>
                        ) : null}
                      </div>
                    )}

                    {/* โซนรายละเอียด + ปุ่มลิงก์ภายนอก */}
                    <div
                      className={`p-5 sm:p-7 flex flex-col justify-between gap-4 flex-1 ${
                        ev.is_pinned && filtered.length > 1
                          ? ytEmbed || directVideoUrl || posterUrl
                            ? 'lg:col-span-6'
                            : 'lg:col-span-12'
                          : ''
                      }`}
                    >
                      <div className="space-y-3">
                        {/* ป้ายปักหมุด + หมวดหมู่ + สถานะ */}
                        <div className="flex flex-wrap items-center gap-2">
                          {ev.is_pinned && (
                            <span
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold"
                              style={{
                                background: 'rgba(240, 207, 138, 0.2)',
                                border: '1px solid rgba(240, 207, 138, 0.55)',
                                color: 'var(--gold)',
                              }}
                            >
                              <Pin className="w-3 h-3" aria-hidden="true" />
                              <span>อีเว้นท์แนะนำ</span>
                            </span>
                          )}

                          <span
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium"
                            style={{
                              background: catStyle.bg,
                              border: `1px solid ${catStyle.border}`,
                              color: catStyle.color,
                            }}
                          >
                            <CategoryIcon category={ev.category} className="w-3.5 h-3.5" />
                            <span>{EVENT_CATEGORY_LABELS[ev.category]}</span>
                          </span>

                          <span
                            className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium"
                            style={statusPillStyle(ev.status)}
                          >
                            {EVENT_STATUS_LABELS[ev.status]}
                          </span>
                        </div>

                        <h2 className="m-0 text-[22px] sm:text-[26px] font-bold leading-snug">
                          {ev.title}
                        </h2>

                        {ev.event_date_label && (
                          <div
                            className="inline-flex items-center gap-1.5 text-[13.5px] font-medium"
                            style={{ color: 'var(--gold)' }}
                          >
                            <Calendar className="w-4 h-4 shrink-0" aria-hidden="true" />
                            <span>{ev.event_date_label}</span>
                          </div>
                        )}

                        {ev.description && (
                          <p
                            className="m-0 text-[14.5px] sm:text-[15.5px] leading-[1.75] whitespace-pre-wrap break-words"
                            style={{ color: 'var(--muted)' }}
                          >
                            {ev.description}
                          </p>
                        )}
                      </div>

                      {/* ปุ่มลิงก์ภายนอก / ดูคลิป / ภาพโปสเตอร์เสริม */}
                      {(ev.external_url || externalClipUrl || (ytEmbed && posterUrl)) && (
                        <div className="pt-2 flex flex-wrap items-center gap-3">
                          {ev.external_url && (
                            <a
                              href={ev.external_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="btn-p min-h-[46px] px-5 text-[14.5px]"
                            >
                              <span>{ev.external_label || 'เปิดลิงก์กิจกรรม'}</span>
                              <ExternalLink className="w-4 h-4" aria-hidden="true" />
                            </a>
                          )}

                          {externalClipUrl && (
                            <a
                              href={externalClipUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="btn-b min-h-[46px] px-5 text-[14.5px]"
                            >
                              <Play className="w-4 h-4" aria-hidden="true" />
                              <span>เปิดดูคลิป</span>
                            </a>
                          )}

                          {ytEmbed && posterUrl && (
                            <button
                              type="button"
                              onClick={() => setLightboxImage({ src: posterUrl, title: ev.title })}
                              className="btn-s min-h-[46px] px-4 text-[14px]"
                            >
                              <ZoomIn className="w-4 h-4" aria-hidden="true" />
                              <span>ดูภาพโปสเตอร์</span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Lightbox ขยายภาพโปสเตอร์อีเว้นท์ */}
      {lightboxImage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lightboxImage.title}
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: 'rgba(6, 3, 12, 0.88)', backdropFilter: 'blur(8px)' }}
          onClick={() => setLightboxImage(null)}
        >
          <div className="relative max-w-4xl w-full flex flex-col items-center">
            <button
              type="button"
              onClick={() => setLightboxImage(null)}
              aria-label="ปิดภาพขยาย"
              className="self-end mb-2 w-10 h-10 rounded-full inline-flex items-center justify-center cursor-pointer"
              style={{
                background: 'rgba(26, 13, 39, 0.9)',
                border: '1px solid var(--line)',
                color: 'var(--cream)',
              }}
            >
              <X className="w-5 h-5" />
            </button>
            <img
              src={lightboxImage.src}
              alt={lightboxImage.title}
              className="max-h-[82vh] w-auto max-w-full rounded-2xl border"
              style={{ borderColor: 'var(--line)' }}
              onClick={(e) => e.stopPropagation()}
            />
          </div>
        </div>
      )}
    </div>
  );
}
