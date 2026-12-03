import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  Images,
  Loader2,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  DEFAULT_SITE_CONFIG,
  type StoryChapterConfig,
  type StorySectionConfig,
} from '@/config/site.config';
import { ART_GALLERY_ITEMS } from '@/data/artGallery';
import { useConfirm } from '@/context/ConfirmDialogContext';
import { uploadAdminImage } from '@/utils/uploadImage';

function isVideoMedia(url: string): boolean {
  return /\.(mp4|webm|mov)(\?.*)?$/i.test(url || '');
}

export function AdminStoryTab({
  csrfToken,
  onSettingsSaved,
}: {
  csrfToken: string;
  onSettingsSaved: () => Promise<void> | void;
}) {
  const confirm = useConfirm();
  const [story, setStory] = useState<StorySectionConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingSlot, setUploadingSlot] = useState<string | null>(null);
  const [artPickerSlot, setArtPickerSlot] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    fetch('/api/admin/settings')
      .then((r) => r.json())
      .then((d) => {
        const raw = d?.config?.story || {};
        setStory({
          ...DEFAULT_SITE_CONFIG.story,
          ...raw,
          chapters:
            Array.isArray(raw.chapters) && raw.chapters.length > 0
              ? raw.chapters
              : structuredClone(DEFAULT_SITE_CONFIG.story.chapters),
          qualifications: Array.isArray(raw.qualifications)
            ? raw.qualifications
            : [...DEFAULT_SITE_CONFIG.story.qualifications],
        });
      })
      .finally(() => setLoading(false));
  }, []);

  const persistStory = async (nextStory: StorySectionConfig, okText?: string) => {
    setSaving(true);
    setStatusMsg(null);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-Token': csrfToken,
        },
        body: JSON.stringify({ config: { story: nextStory } }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.config?.story) {
        setStory(data.config.story);
        await onSettingsSaved();
        setStatusMsg({
          type: 'ok',
          text: okText || 'บันทึกข้อมูลหน้าประวัติเจ้าสาวเรียบร้อยแล้ว!',
        });
      } else {
        setStatusMsg({ type: 'err', text: data.error || 'บันทึกไม่สำเร็จ' });
      }
    } catch {
      setStatusMsg({ type: 'err', text: 'เชื่อมต่อเซิร์ฟเวอร์ไม่สำเร็จ' });
    } finally {
      setSaving(false);
    }
  };

  const handleUploadSlot = async (
    slot: string,
    e: React.ChangeEvent<HTMLInputElement>,
    applyToStory: (cur: StorySectionConfig, url: string) => StorySectionConfig,
    labelForMsg: string
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !story) return;

    setUploadingSlot(slot);
    setStatusMsg(null);
    const result = await uploadAdminImage(file, csrfToken);
    setUploadingSlot(null);

    if (!result.ok) {
      setStatusMsg({ type: 'err', text: result.error });
      return;
    }

    const updated = applyToStory(story, result.url);
    setStory(updated);
    await persistStory(updated, `อัปโหลดและบันทึก${labelForMsg}บนหน้าเว็บจริงเรียบร้อยแล้ว!`);
  };

  const updateChapter = (idx: number, patch: Partial<StoryChapterConfig>) => {
    setStory((prev) => {
      if (!prev) return null;
      const chapters = prev.chapters.map((ch, i) => (i === idx ? { ...ch, ...patch } : ch));
      return { ...prev, chapters };
    });
  };

  const handleResetDefault = async () => {
    const ok = await confirm({
      title: 'คืนค่าเริ่มต้นหน้าประวัติเจ้าสาว',
      message: 'ต้องการรีเซ็ตข้อความ เนื้อเรื่องทั้ง 3 บท และรูปประกอบกลับเป็นค่าเริ่มต้นใช่หรือไม่?',
      confirmText: 'คืนค่าเริ่มต้น',
    });
    if (!ok) return;
    const def = structuredClone(DEFAULT_SITE_CONFIG.story);
    setStory(def);
    await persistStory(def, 'คืนค่าเริ่มต้นหน้าประวัติเจ้าสาวเรียบร้อยแล้ว');
  };

  if (loading || !story) {
    return (
      <div className="xevie-card p-8 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
        กำลังโหลดข้อมูลหน้าประวัติเจ้าสาว...
      </div>
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        persistStory(story);
      }}
      className="space-y-6"
    >
      {/* แถบหัวข้อ + ลิงก์ดูหน้าจริง + ปุ่มบันทึกด่วน */}
      <section className="xevie-card p-6 sm:p-7 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-medium flex items-center gap-2 m-0">
            <BookOpen className="w-5 h-5 text-[var(--gold)]" />
            <span>แก้ไขหน้าประวัติเจ้าสาว (/story) และกรอบเกริ่นบนหน้าแรก</span>
          </h2>
          <p className="text-xs mt-1.5 m-0 leading-relaxed" style={{ color: 'var(--text-muted)' }}>
            เปลี่ยนรูปประกอบ หัวข้อ เนื้อเรื่องแต่ละบท คุณสมบัติรับสมัครสามีใหม่ และรูปใบทะเบียนสมรสผีเจ้าสาวได้ครบทุกจุด
            (เมื่ออัปโหลดรูปใหม่ ระบบจะบันทึกขึ้นหน้าเว็บจริงให้อัตโนมัติทันที)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/story"
            target="_blank"
            className="btn-secondary text-xs px-3.5 min-h-[40px] inline-flex items-center gap-1.5"
          >
            <span>ดูหน้าประวัติเจ้าสาวจริง</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
          <button
            type="button"
            onClick={handleResetDefault}
            className="btn-ghost text-xs px-3.5 min-h-[40px] inline-flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>คืนค่าเริ่มต้น</span>
          </button>
          <button type="submit" disabled={saving} className="btn-primary text-xs px-4 min-h-[40px]">
            <Save className="w-4 h-4" />
            <span>{saving ? 'กำลังบันทึก...' : 'บันทึกทั้งหมด'}</span>
          </button>
        </div>
      </section>

      {statusMsg && (
        <div
          role="status"
          className="p-3.5 rounded-xl border text-sm flex items-center justify-between gap-3"
          style={{
            backgroundColor: statusMsg.type === 'ok' ? 'var(--success-bg)' : 'var(--danger-bg)',
            borderColor:
              statusMsg.type === 'ok' ? 'var(--success-border)' : 'var(--danger-border)',
            color: statusMsg.type === 'ok' ? 'var(--success-text)' : 'var(--danger-text)',
          }}
        >
          <span className="flex items-center gap-2">
            {statusMsg.type === 'ok' && <CheckCircle2 className="w-4 h-4 shrink-0" />}
            <span>{statusMsg.text}</span>
          </span>
          <button
            type="button"
            onClick={() => setStatusMsg(null)}
            className="opacity-75 hover:opacity-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 1. ส่วนหัวหน้าประวัติเจ้าสาว + รูปภาพหลัก */}
      <section className="xevie-card p-6 sm:p-7 space-y-5">
        <h3 className="text-lg font-medium m-0">1. ส่วนหัวหน้าประวัติเจ้าสาว & รูปภาพหลักกรอบทอง</h3>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-4">
            <div>
              <label className="block text-xs font-medium mb-1">ข้อความรองภาษาอังกฤษด้านบน (Eyebrow)</label>
              <input
                type="text"
                value={story.eyebrow}
                onChange={(e) => setStory({ ...story, eyebrow: e.target.value })}
                className="xevie-input text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">
                หัวข้อใหญ่หน้าประวัติเจ้าสาว (ขึ้นบรรทัดใหม่ได้)
              </label>
              <textarea
                rows={2}
                value={story.heading}
                onChange={(e) => setStory({ ...story, heading: e.target.value })}
                className="xevie-input text-sm py-2"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">คำโปรยแนะนำเรื่องราว</label>
              <textarea
                rows={3}
                value={story.intro}
                onChange={(e) => setStory({ ...story, intro: e.target.value })}
                className="xevie-input text-sm py-2"
              />
            </div>
          </div>

          <div className="lg:col-span-5 p-4 rounded-2xl border border-[var(--line)] bg-[#0f0619] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-medium" style={{ color: 'var(--gold)' }}>
                รูปภาพหลักด้านขวาหัวเรื่อง
              </span>
              <select
                value={story.heroImageFit}
                onChange={(e) =>
                  setStory({ ...story, heroImageFit: e.target.value as 'cover' | 'contain' })
                }
                className="xevie-input !w-auto text-xs py-1 px-3 min-h-[34px]"
              >
                <option value="cover">เต็มกรอบ (Cover)</option>
                <option value="contain">เต็มตัว (Contain)</option>
              </select>
            </div>

            <div className="aspect-square max-w-[240px] mx-auto rounded-2xl overflow-hidden border border-[var(--gold)] bg-black">
              {isVideoMedia(story.heroImageUrl) ? (
                <video
                  src={story.heroImageUrl}
                  autoPlay
                  loop
                  muted
                  playsInline
                  className={`w-full h-full ${
                    story.heroImageFit === 'contain' ? 'object-contain p-2' : 'object-cover'
                  }`}
                />
              ) : (
                <img
                  src={story.heroImageUrl}
                  alt="ภาพหลักประวัติเจ้าสาว"
                  className={`w-full h-full ${
                    story.heroImageFit === 'contain' ? 'object-contain p-2' : 'object-cover'
                  }`}
                />
              )}
            </div>

            <div className="flex flex-wrap gap-2 justify-center">
              <label className="btn-secondary text-xs px-3.5 min-h-[38px] cursor-pointer">
                {uploadingSlot === 'hero' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Upload className="w-3.5 h-3.5" />
                )}
                <span>อัปโหลดรูปใหม่</span>
                <input
                  type="file"
                  accept="image/*,video/mp4,video/webm,video/quicktime,.mov"
                  className="sr-only"
                  onChange={(e) =>
                    handleUploadSlot(
                      'hero',
                      e,
                      (cur, url) => ({ ...cur, heroImageUrl: url }),
                      'รูปภาพหลักหน้าประวัติเจ้าสาว'
                    )
                  }
                />
              </label>

              <button
                type="button"
                onClick={() =>
                  setArtPickerSlot((cur) => (cur === 'hero' ? null : 'hero'))
                }
                className="btn-ghost text-xs px-3 min-h-[38px]"
              >
                <Images className="w-3.5 h-3.5" />
                <span>เลือกจากคลัง Art</span>
              </button>
            </div>

            {artPickerSlot === 'hero' && (
              <div className="p-2.5 rounded-xl border border-white/15 bg-black/60 grid grid-cols-4 gap-2 max-h-44 overflow-y-auto">
                {ART_GALLERY_ITEMS.map((art) => (
                  <button
                    key={art.id}
                    type="button"
                    title={art.title}
                    onClick={() => {
                      const next = { ...story, heroImageUrl: art.src };
                      setStory(next);
                      setArtPickerSlot(null);
                      persistStory(next, 'เปลี่ยนรูปภาพหลักหน้าประวัติเจ้าสาวเรียบร้อยแล้ว!');
                    }}
                    className="aspect-square rounded-lg overflow-hidden border border-white/15 hover:border-[var(--pink)] cursor-pointer"
                  >
                    <img src={art.src} alt={art.title} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 2. เนื้อเรื่องแต่ละบท */}
      <section className="xevie-card p-6 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-medium m-0">
              2. เนื้อเรื่องแต่ละบท ({story.chapters.length} บท)
            </h3>
            <p className="text-xs mt-0.5 m-0" style={{ color: 'var(--text-muted)' }}>
              แก้ไขตัวเลขบท สี หัวข้อ เนื้อหา และรูปภาพประกอบของแต่ละบท หรือกดเพิ่มบทใหม่ได้อิสระ
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              setStory({
                ...story,
                chapters: [
                  ...story.chapters,
                  {
                    id: `ch-${Date.now()}`,
                    numberLabel: String(story.chapters.length + 1).padStart(2, '0'),
                    tint: '#ff6fc0',
                    title: `บทที่ ${story.chapters.length + 1}`,
                    body: 'พิมพ์เนื้อเรื่องบทใหม่ของเซวี่ได้ที่นี่...',
                    imageUrl: '/art/char-bride-veil.webp',
                    imageFit: 'cover',
                  },
                ],
              })
            }
            className="btn-secondary text-xs px-3.5 min-h-[38px]"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>เพิ่มบทเนื้อเรื่อง</span>
          </button>
        </div>

        <div className="space-y-4">
          {story.chapters.map((ch, idx) => (
            <div
              key={ch.id || idx}
              className="p-4 sm:p-5 rounded-2xl border border-[var(--line)] bg-[#0f0619] space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <input
                    type="text"
                    value={ch.numberLabel}
                    onChange={(e) => updateChapter(idx, { numberLabel: e.target.value })}
                    className="xevie-input !w-20 text-center font-bold text-sm"
                    title="เลขบท เช่น 01"
                  />
                  <input
                    type="color"
                    value={ch.tint || '#ff6fc0'}
                    onChange={(e) => updateChapter(idx, { tint: e.target.value })}
                    className="w-10 h-10 rounded-lg border border-white/20 bg-transparent cursor-pointer"
                    title="สีประจำบท"
                  />
                  <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    บทลำดับที่ {idx + 1}
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => {
                      const next = [...story.chapters];
                      [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                      setStory({ ...story, chapters: next });
                    }}
                    className="btn-icon !w-9 !h-9"
                    title="เลื่อนขึ้น"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === story.chapters.length - 1}
                    onClick={() => {
                      const next = [...story.chapters];
                      [next[idx + 1], next[idx]] = [next[idx], next[idx + 1]];
                      setStory({ ...story, chapters: next });
                    }}
                    className="btn-icon !w-9 !h-9"
                    title="เลื่อนลง"
                  >
                    <ArrowDown className="w-4 h-4" />
                  </button>
                  {story.chapters.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setStory({
                          ...story,
                          chapters: story.chapters.filter((_, i) => i !== idx),
                        })
                      }
                      className="btn-icon !w-9 !h-9 text-rose-300"
                      title="ลบบทนี้"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                <div className="lg:col-span-8 space-y-3">
                  <div>
                    <label className="block text-xs font-medium mb-1">ชื่อบท</label>
                    <input
                      type="text"
                      value={ch.title}
                      onChange={(e) => updateChapter(idx, { title: e.target.value })}
                      className="xevie-input text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">เนื้อหาในบทนี้</label>
                    <textarea
                      rows={3}
                      value={ch.body}
                      onChange={(e) => updateChapter(idx, { body: e.target.value })}
                      className="xevie-input text-sm py-2"
                    />
                  </div>
                </div>

                <div className="lg:col-span-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium">รูปประกอบบท</span>
                    <select
                      value={ch.imageFit}
                      onChange={(e) =>
                        updateChapter(idx, {
                          imageFit: e.target.value as 'cover' | 'contain',
                        })
                      }
                      className="xevie-input !w-auto text-xs py-1 px-2.5 min-h-[30px]"
                    >
                      <option value="cover">เต็มกรอบ</option>
                      <option value="contain">เต็มตัว</option>
                    </select>
                  </div>

                  <div className="flex items-center gap-3">
                    <div
                      className="w-24 h-24 rounded-xl overflow-hidden border shrink-0 bg-black"
                      style={{ borderColor: ch.tint || 'var(--line)' }}
                    >
                      <img
                        src={ch.imageUrl}
                        alt={ch.title}
                        className={`w-full h-full ${
                          ch.imageFit === 'contain' ? 'object-contain p-1' : 'object-cover'
                        }`}
                      />
                    </div>
                    <div className="flex flex-col gap-2">
                      <label className="btn-secondary text-xs px-3 min-h-[36px] cursor-pointer">
                        {uploadingSlot === `ch-${idx}` ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Upload className="w-3.5 h-3.5" />
                        )}
                        <span>เปลี่ยนรูป</span>
                        <input
                          type="file"
                          accept="image/*,video/mp4,video/webm,video/quicktime,.mov"
                          className="sr-only"
                          onChange={(e) =>
                            handleUploadSlot(
                              `ch-${idx}`,
                              e,
                              (cur, url) => ({
                                ...cur,
                                chapters: cur.chapters.map((item, i) =>
                                  i === idx ? { ...item, imageUrl: url } : item
                                ),
                              }),
                              `รูปประกอบบทที่ ${idx + 1}`
                            )
                          }
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() =>
                          setArtPickerSlot((cur) => (cur === `ch-${idx}` ? null : `ch-${idx}`))
                        }
                        className="btn-ghost text-xs px-3 min-h-[34px]"
                      >
                        <Images className="w-3.5 h-3.5" />
                        <span>คลัง Art</span>
                      </button>
                    </div>
                  </div>

                  {artPickerSlot === `ch-${idx}` && (
                    <div className="p-2 rounded-xl border border-white/15 bg-black/60 grid grid-cols-4 gap-1.5 max-h-36 overflow-y-auto">
                      {ART_GALLERY_ITEMS.map((art) => (
                        <button
                          key={art.id}
                          type="button"
                          onClick={() => {
                            const nextChapters = story.chapters.map((item, i) =>
                              i === idx ? { ...item, imageUrl: art.src } : item
                            );
                            const next = { ...story, chapters: nextChapters };
                            setStory(next);
                            setArtPickerSlot(null);
                            persistStory(next, `เปลี่ยนรูปประกอบบทที่ ${idx + 1} เรียบร้อยแล้ว!`);
                          }}
                          className="aspect-square rounded-lg overflow-hidden border border-white/15 hover:border-[var(--pink)] cursor-pointer"
                        >
                          <img src={art.src} alt={art.title} className="w-full h-full object-cover" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 3. กรอบรับสมัครสามีใหม่ & ทะเบียนสมรสผีเจ้าสาว */}
      <section className="xevie-card p-6 sm:p-7 space-y-5">
        <h3 className="text-lg font-medium m-0">
          3. กรอบรับสมัครสามีใหม่ & ใบทะเบียนสมรสผีเจ้าสาว
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium mb-1">Eyebrow เหนือหัวข้อใบสมัคร</label>
            <input
              type="text"
              value={story.certEyebrow}
              onChange={(e) => setStory({ ...story, certEyebrow: e.target.value })}
              className="xevie-input text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">หัวข้อรับสมัครสามีใหม่</label>
            <input
              type="text"
              value={story.certHeading}
              onChange={(e) => setStory({ ...story, certHeading: e.target.value })}
              className="xevie-input text-sm"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-medium mb-1">คำอธิบายเชิญชวนกรอกใบสมัคร</label>
            <textarea
              rows={2}
              value={story.certDescription}
              onChange={(e) => setStory({ ...story, certDescription: e.target.value })}
              className="xevie-input text-sm py-2"
            />
          </div>
        </div>

        {/* รายการคุณสมบัติผู้สมัคร */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium">รายการคุณสมบัติผู้สมัครสามีใหม่</label>
            <button
              type="button"
              onClick={() =>
                setStory({
                  ...story,
                  qualifications: [...story.qualifications, 'คุณสมบัติข้อใหม่'],
                })
              }
              className="btn-ghost text-xs px-3 min-h-[34px]"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>เพิ่มข้อคุณสมบัติ</span>
            </button>
          </div>
          {story.qualifications.map((q, idx) => (
            <div key={idx} className="flex items-center gap-2">
              <span className="text-xs font-mono opacity-60 w-5 text-right">{idx + 1}.</span>
              <input
                type="text"
                value={q}
                onChange={(e) => {
                  const next = [...story.qualifications];
                  next[idx] = e.target.value;
                  setStory({ ...story, qualifications: next });
                }}
                className="xevie-input text-sm flex-1"
              />
              <button
                type="button"
                onClick={() =>
                  setStory({
                    ...story,
                    qualifications: story.qualifications.filter((_, i) => i !== idx),
                  })
                }
                className="btn-icon !w-9 !h-9 text-rose-300"
                title="ลบข้อนี้"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>

        {/* รูปใบทะเบียนสมรส + ปุ่มดาวน์โหลด */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          <div className="p-4 rounded-2xl border border-[var(--line)] bg-[#0f0619] space-y-3">
            <div className="text-sm font-medium" style={{ color: 'var(--gold)' }}>
              รูปตัวอย่างใบทะเบียนสมรส (โชว์ในการ์ดด้านขวา)
            </div>
            <div className="flex items-center gap-4">
              <img
                src={story.certPreviewImageUrl}
                alt="ตัวอย่างใบสมัคร"
                className="w-24 h-28 object-contain rounded-xl border border-white/15 bg-black p-1 shrink-0"
              />
              <label className="btn-secondary text-xs px-3.5 min-h-[38px] cursor-pointer">
                {uploadingSlot === 'cert-preview' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Upload className="w-3.5 h-3.5" />
                )}
                <span>อัปโหลดรูปตัวอย่างใบสมัคร</span>
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={(e) =>
                    handleUploadSlot(
                      'cert-preview',
                      e,
                      (cur, url) => ({ ...cur, certPreviewImageUrl: url }),
                      'รูปตัวอย่างใบทะเบียนสมรส'
                    )
                  }
                />
              </label>
            </div>
          </div>

          <div className="p-4 rounded-2xl border border-[var(--line)] bg-[#0f0619] space-y-3">
            <div className="text-sm font-medium" style={{ color: 'var(--gold)' }}>
              ไฟล์ภาพใบทะเบียนสมรสขนาดเต็ม (สำหรับขยายดู & ดาวน์โหลด)
            </div>
            <div className="flex items-center gap-4">
              <img
                src={story.certFullImageUrl}
                alt="ใบสมัครขนาดเต็ม"
                className="w-24 h-28 object-contain rounded-xl border border-white/15 bg-black p-1 shrink-0"
              />
              <div className="space-y-2">
                <label className="btn-secondary text-xs px-3.5 min-h-[38px] cursor-pointer inline-flex">
                  {uploadingSlot === 'cert-full' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Upload className="w-3.5 h-3.5" />
                  )}
                  <span>อัปโหลดไฟล์ใบสมัครขนาดเต็ม</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={(e) =>
                      handleUploadSlot(
                        'cert-full',
                        e,
                        (cur, url) => ({
                          ...cur,
                          certFullImageUrl: url,
                          certPreviewImageUrl: url,
                        }),
                        'ไฟล์ใบทะเบียนสมรสขนาดเต็ม'
                      )
                    }
                  />
                </label>
                <label className="flex items-center gap-2 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={story.allowCertDownload !== false}
                    onChange={(e) =>
                      setStory({ ...story, allowCertDownload: e.target.checked })
                    }
                  />
                  <span>เปิดให้ผู้ชมกดดาวน์โหลดใบทะเบียนสมรสได้</span>
                </label>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 pt-2">
          <div>
            <label className="block text-xs font-medium mb-1">ข้อความปุ่มดาวน์โหลดใบสมัคร</label>
            <input
              type="text"
              value={story.certDownloadLabel}
              onChange={(e) => setStory({ ...story, certDownloadLabel: e.target.value })}
              className="xevie-input text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">ข้อความปุ่มขยายดูใบสมัคร</label>
            <input
              type="text"
              value={story.certZoomLabel}
              onChange={(e) => setStory({ ...story, certZoomLabel: e.target.value })}
              className="xevie-input text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">ข้อความปุ่มส่งใบสมัคร Discord</label>
            <input
              type="text"
              value={story.discordCtaLabel}
              onChange={(e) => setStory({ ...story, discordCtaLabel: e.target.value })}
              className="xevie-input text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">ข้อความปุ่มไปหน้าร้านค้า</label>
            <input
              type="text"
              value={story.shopCtaLabel}
              onChange={(e) => setStory({ ...story, shopCtaLabel: e.target.value })}
              className="xevie-input text-sm"
            />
          </div>
        </div>
      </section>

      {/* 4. กรอบเกริ่นประวัติเจ้าสาวบนหน้าแรก (/) */}
      <section className="xevie-card p-6 sm:p-7 space-y-4">
        <h3 className="text-lg font-medium m-0">
          4. กรอบเกริ่นประวัติเจ้าสาวบนหน้าแรกของเว็บไซต์ (/)
        </h3>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-4 flex items-center gap-3.5 p-3.5 rounded-2xl border border-[var(--line)] bg-[#0f0619]">
            <img
              src={story.teaserImageUrl}
              alt="รูปเกริ่นหน้าแรก"
              className="w-20 h-20 rounded-xl object-cover border border-[var(--gold)] bg-white shrink-0"
            />
            <label className="btn-secondary text-xs px-3 min-h-[38px] cursor-pointer">
              {uploadingSlot === 'teaser' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Upload className="w-3.5 h-3.5" />
              )}
              <span>เปลี่ยนรูปเกริ่นหน้าแรก</span>
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(e) =>
                  handleUploadSlot(
                    'teaser',
                    e,
                    (cur, url) => ({ ...cur, teaserImageUrl: url }),
                    'รูปกรอบเกริ่นประวัติเจ้าสาวบนหน้าแรก'
                  )
                }
              />
            </label>
          </div>

          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium mb-1">Eyebrow กรอบหน้าแรก</label>
              <input
                type="text"
                value={story.teaserEyebrow}
                onChange={(e) => setStory({ ...story, teaserEyebrow: e.target.value })}
                className="xevie-input text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">ข้อความปุ่มคลิกอ่าน</label>
              <input
                type="text"
                value={story.teaserCtaLabel}
                onChange={(e) => setStory({ ...story, teaserCtaLabel: e.target.value })}
                className="xevie-input text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium mb-1">ประโยคคำพูดเด่นในกรอบทองหน้าแรก</label>
              <textarea
                rows={2}
                value={story.teaserQuote}
                onChange={(e) => setStory({ ...story, teaserQuote: e.target.value })}
                className="xevie-input text-sm py-2"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium mb-1">คำอธิบายรองใต้คำพูดเด่น</label>
              <input
                type="text"
                value={story.teaserSubtitle}
                onChange={(e) => setStory({ ...story, teaserSubtitle: e.target.value })}
                className="xevie-input text-sm"
              />
            </div>
          </div>
        </div>
      </section>

      <div className="sticky bottom-4 z-20 flex justify-end">
        <button type="submit" disabled={saving} className="btn-primary shadow-xl">
          <Save className="w-4 h-4" />
          <span>{saving ? 'กำลังบันทึก...' : 'บันทึกข้อมูลหน้าประวัติเจ้าสาวทั้งหมด'}</span>
        </button>
      </div>
    </form>
  );
}
