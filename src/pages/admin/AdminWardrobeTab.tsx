import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ExternalLink,
  Loader2,
  Lock,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
  Unlock,
  Upload,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  DEFAULT_SITE_CONFIG,
  type SiteConfig,
  type WardrobeOutfitSlot,
} from '@/config/site.config';
import { useConfirm } from '@/context/ConfirmDialogContext';

function isVideoUrl(url: string): boolean {
  return /\.(mp4|webm|mov)(\?.*)?$/i.test(url || '');
}

function syncOutfitBadgeNumbers(list: WardrobeOutfitSlot[]): WardrobeOutfitSlot[] {
  return list.map((slot, i) => {
    const num = String(i + 1).padStart(2, '0');
    const nextBadge = (slot.badge || '').replace(
      /^(LOCKED\s*·\s*OUTFIT\s*|OUTFIT\s*)\d+/i,
      `$1${num}`
    );
    return nextBadge !== slot.badge ? { ...slot, badge: nextBadge } : slot;
  });
}

export function AdminWardrobeTab({
  csrfToken,
  onSettingsSaved,
}: {
  csrfToken: string;
  onSettingsSaved: () => Promise<void> | void;
}) {
  const confirm = useConfirm();
  const [cfg, setCfg] = useState<SiteConfig | null>(null);
  const [selectedIdx, setSelectedIdx] = useState<number>(0);
  const [saving, setSaving] = useState(false);
  const [uploadingTarget, setUploadingTarget] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    fetch('/api/admin/settings')
      .then((r) => r.json())
      .then((d) => {
        if (d.config) {
          const mergedWardrobe = {
            ...DEFAULT_SITE_CONFIG.wardrobe,
            ...(d.config.wardrobe || {}),
            outfits:
              Array.isArray(d.config.wardrobe?.outfits) && d.config.wardrobe.outfits.length > 0
                ? d.config.wardrobe.outfits
                : structuredClone(DEFAULT_SITE_CONFIG.wardrobe.outfits),
          };
          setCfg({
            ...DEFAULT_SITE_CONFIG,
            ...d.config,
            wardrobe: mergedWardrobe,
          });
        }
      });
  }, []);

  if (!cfg) {
    return (
      <div className="xevie-card p-8 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
        กำลังโหลดข้อมูลห้องแต่งตัว...
      </div>
    );
  }

  const outfits = cfg.wardrobe.outfits;
  const safeIdx = Math.min(selectedIdx, Math.max(0, outfits.length - 1));
  const current = outfits[safeIdx];

  const updateOutfit = (idx: number, patch: Partial<WardrobeOutfitSlot>) => {
    setCfg((prev) => {
      if (!prev) return null;
      const nextOutfits = prev.wardrobe.outfits.map((o, i) =>
        i === idx ? { ...o, ...patch } : o
      );
      return {
        ...prev,
        wardrobe: { ...prev.wardrobe, outfits: nextOutfits },
      };
    });
  };

  const handleUploadFile = async (
    targetKey: string,
    e: React.ChangeEvent<HTMLInputElement>,
    onUrl: (url: string) => void
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 25 * 1024 * 1024) {
      setStatusMsg({ type: 'err', text: 'ไฟล์มีขนาดเกิน 25 MB กรุณาลดขนาดไฟล์' });
      return;
    }

    setUploadingTarget(targetKey);
    setStatusMsg(null);
    const fd = new FormData();
    fd.append('file', file);
    try {
      const res = await fetch('/api/admin/upload/image', {
        method: 'POST',
        headers: { 'X-CSRF-Token': csrfToken },
        body: fd,
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.url) {
        onUrl(data.url);
        setStatusMsg({
          type: 'ok',
          text: 'อัปโหลดไฟล์สำเร็จ อย่าลืมกดปุ่ม "บันทึกข้อมูลห้องแต่งตัว" เพื่อใช้งานจริง',
        });
      } else {
        setStatusMsg({ type: 'err', text: data.error || 'อัปโหลดไฟล์ไม่สำเร็จ' });
      }
    } catch {
      setStatusMsg({ type: 'err', text: 'เกิดข้อผิดพลาดในการเชื่อมต่อระหว่างอัปโหลด' });
    } finally {
      setUploadingTarget(null);
    }
  };

  const handleAddSlot = () => {
    const nextNum = outfits.length + 1;
    const newSlot: WardrobeOutfitSlot = {
      id: `outfit-${Date.now().toString(36)}`,
      unlocked: false,
      badge: `LOCKED · OUTFIT ${String(nextNum).padStart(2, '0')}`,
      title: `ชุดปริศนาลำดับที่ ${nextNum}`,
      subtitle: 'Coming Soon · รอเปิดตัวชุดใหม่',
      concept: '',
      highlights: [],
      mainImageUrl: '',
      galleryUrls: [],
      imageFit: 'contain',
      palette: ['#ff6fc0', '#f0cf8a'],
      designerCredit: '',
      lockedHint: 'ชุดใหม่กำลังอยู่ในขั้นตอนตัดเย็บในห้องลองชุด โปรดรอติดตามเร็วๆ นี้',
    };
    setCfg({
      ...cfg,
      wardrobe: {
        ...cfg.wardrobe,
        outfits: [...outfits, newSlot],
      },
    });
    setSelectedIdx(outfits.length);
  };

  const handleMoveSlot = (idx: number, dir: -1 | 1) => {
    const swapIdx = idx + dir;
    if (swapIdx < 0 || swapIdx >= outfits.length) return;
    const rawNext = [...outfits];
    const tmp = rawNext[idx];
    rawNext[idx] = rawNext[swapIdx];
    rawNext[swapIdx] = tmp;
    const next = syncOutfitBadgeNumbers(rawNext);
    setCfg({
      ...cfg,
      wardrobe: { ...cfg.wardrobe, outfits: next },
    });
    setSelectedIdx(swapIdx);
  };

  const handleDeleteSlot = async (idx: number) => {
    if (outfits.length <= 1) return;
    const target = outfits[idx];
    const ok = await confirm({
      title: 'ยืนยันการลบบานหน้าต่างชุด',
      message: `ต้องการลบ "${target.title}" ออกจากหน้าห้องแต่งตัวใช่หรือไม่?`,
      confirmText: 'ลบช่องชุดนี้',
    });
    if (!ok) return;
    const next = syncOutfitBadgeNumbers(outfits.filter((_, i) => i !== idx));
    setCfg({
      ...cfg,
      wardrobe: { ...cfg.wardrobe, outfits: next },
    });
    setSelectedIdx(Math.max(0, Math.min(safeIdx, next.length - 1)));
  };

  const handleResetDefaults = async () => {
    const ok = await confirm({
      title: 'คืนค่าเริ่มต้นห้องแต่งตัว',
      message:
        'ต้องการรีเซ็ตข้อมูลห้องแต่งตัวทั้งหมดกลับเป็นค่าเริ่มต้น (ปลดล็อก 4 ชุด + ล็อก 4 ชุด) ใช่หรือไม่?',
      confirmText: 'คืนค่าเริ่มต้น',
    });
    if (!ok) return;
    setCfg({
      ...cfg,
      wardrobe: structuredClone(DEFAULT_SITE_CONFIG.wardrobe),
    });
    setSelectedIdx(0);
    setStatusMsg({
      type: 'ok',
      text: 'คืนค่าเริ่มต้นเรียบร้อยแล้ว กด "บันทึกข้อมูลห้องแต่งตัว" เพื่อยืนยัน',
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setStatusMsg(null);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-Token': csrfToken,
        },
        body: JSON.stringify({ config: cfg }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.config) {
        setCfg(data.config);
        await onSettingsSaved();
        setStatusMsg({ type: 'ok', text: 'บันทึกข้อมูลหน้าห้องแต่งตัวเรียบร้อยแล้ว!' });
      } else {
        setStatusMsg({ type: 'err', text: data.error || 'บันทึกไม่สำเร็จ' });
      }
    } catch {
      setStatusMsg({ type: 'err', text: 'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้' });
    } finally {
      setSaving(false);
    }
  };

  const unlockedCount = outfits.filter((o) => o.unlocked).length;
  const lockedCount = outfits.length - unlockedCount;

  return (
    <form onSubmit={handleSave} className="space-y-6">
      {/* แถบสรุปด้านบน + ลิงก์เปิดหน้าห้องแต่งตัว */}
      <section className="xevie-card p-6 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-xl font-medium flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-[var(--gold)]" />
              <span>จัดการหน้าห้องแต่งตัว & ดีไซน์โมเดลแต่ละชุด</span>
            </h2>
            <p className="text-xs mt-1 leading-relaxed" style={{ color: 'var(--text-muted)' }}>
              ตั้งค่าบานหน้าต่างชุดโมเดลของเซวี่ เลือกเปิดปลดล็อกชุดปัจจุบัน หรือล็อกชุดอนาคตไว้เป็นปริศนาได้ตลอดเวลา
              (ปัจจุบัน: ปลดล็อก {unlockedCount} ชุด · ล็อกอยู่ {lockedCount} ชุด)
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/wardrobe"
              target="_blank"
              className="btn-secondary text-xs px-3.5 min-h-[38px] inline-flex items-center gap-1.5"
            >
              <span>ดูหน้าห้องแต่งตัวจริง</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
            <button
              type="button"
              onClick={handleResetDefaults}
              className="btn-ghost text-xs px-3.5 min-h-[38px] inline-flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>คืนค่าเริ่มต้น</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1.5">ข้อความรองด้านบน (Eyebrow)</label>
            <input
              type="text"
              value={cfg.wardrobe.eyebrow}
              onChange={(e) =>
                setCfg({
                  ...cfg,
                  wardrobe: { ...cfg.wardrobe, eyebrow: e.target.value },
                })
              }
              className="xevie-input text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1.5">หัวข้อหลักหน้าห้องแต่งตัว</label>
            <input
              type="text"
              value={cfg.wardrobe.heading}
              onChange={(e) =>
                setCfg({
                  ...cfg,
                  wardrobe: { ...cfg.wardrobe, heading: e.target.value },
                })
              }
              className="xevie-input text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium mb-1.5">คำอธิบายเกริ่นนำใต้หัวข้อ</label>
          <textarea
            rows={2}
            value={cfg.wardrobe.description}
            onChange={(e) =>
              setCfg({
                ...cfg,
                wardrobe: { ...cfg.wardrobe, description: e.target.value },
              })
            }
            className="xevie-input text-sm py-2"
          />
        </div>
      </section>

      {/* รายการบานหน้าต่างทั้งหมด + ฟอร์มแก้ไขชุดที่เลือก */}
      <section className="xevie-card p-6 sm:p-7 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-base sm:text-lg font-medium m-0">
            บานหน้าต่างชุดทั้งหมด ({outfits.length} บาน) — คลิกเลือกบานที่ต้องการแก้ไข
          </h3>
          <button
            type="button"
            onClick={handleAddSlot}
            className="btn-secondary text-xs px-4 min-h-[40px] inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>เพิ่มบานหน้าต่างชุดใหม่</span>
          </button>
        </div>

        {/* แถบการ์ดบานหน้าต่างแบบย่อให้คลิกเลือก */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
          {outfits.map((slot, idx) => {
            const active = idx === safeIdx;
            return (
              <button
                key={slot.id || idx}
                type="button"
                onClick={() => setSelectedIdx(idx)}
                className="p-2.5 rounded-2xl border text-left transition-all cursor-pointer flex flex-col gap-1.5"
                style={{
                  backgroundColor: active ? 'rgba(255, 111, 192, 0.16)' : 'rgba(12, 5, 20, 0.65)',
                  borderColor: active
                    ? 'var(--gold)'
                    : slot.unlocked
                      ? 'rgba(255, 143, 208, 0.35)'
                      : 'rgba(255, 255, 255, 0.12)',
                }}
              >
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-mono text-[var(--gold)]">
                    #{String(idx + 1).padStart(2, '0')}
                  </span>
                  {slot.unlocked ? (
                    <Unlock className="w-3.5 h-3.5 text-pink-300" />
                  ) : (
                    <Lock className="w-3.5 h-3.5 text-amber-200/70" />
                  )}
                </div>
                <div className="text-xs font-semibold line-clamp-1">{slot.title}</div>
                <div
                  className="text-[10.5px]"
                  style={{ color: slot.unlocked ? '#ffb3de' : 'var(--text-muted)' }}
                >
                  {slot.unlocked ? 'ปลดล็อกแล้ว' : 'ล็อกอยู่'}
                </div>
              </button>
            );
          })}
        </div>

        {/* ฟอร์มแก้ไขรายละเอียดของบานหน้าต่างที่เลือก */}
        {current && (
          <div
            className="rounded-2xl border p-5 sm:p-6 space-y-5"
            style={{
              backgroundColor: 'rgba(13, 6, 22, 0.78)',
              borderColor: current.unlocked
                ? 'rgba(255, 143, 208, 0.38)'
                : 'rgba(240, 207, 138, 0.28)',
            }}
          >
            {/* แถบควบคุมสถานะปลดล็อก / เลื่อนลำดับ / ลบ */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/10">
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-sm font-semibold text-[var(--gold)]">
                  กำลังแก้ไขบานหน้าต่างที่ #{String(safeIdx + 1).padStart(2, '0')}
                </span>

                <button
                  type="button"
                  onClick={() => {
                    const nextUnlocked = !current.unlocked;
                    const defaultBadge = nextUnlocked
                      ? `OUTFIT ${String(safeIdx + 1).padStart(2, '0')} · ชุดของเซวี่`
                      : `LOCKED · OUTFIT ${String(safeIdx + 1).padStart(2, '0')}`;
                    updateOutfit(safeIdx, {
                      unlocked: nextUnlocked,
                      badge:
                        current.badge.startsWith('LOCKED') && nextUnlocked
                          ? defaultBadge
                          : !current.unlocked === false && !nextUnlocked && current.badge.startsWith('OUTFIT')
                            ? defaultBadge
                            : current.badge,
                    });
                  }}
                  className="min-h-[40px] px-4 rounded-full text-xs font-semibold inline-flex items-center gap-2 border cursor-pointer transition-colors"
                  style={
                    current.unlocked
                      ? {
                          background: 'rgba(255, 111, 192, 0.2)',
                          borderColor: 'rgba(255, 143, 208, 0.6)',
                          color: '#ffd1eb',
                        }
                      : {
                          background: 'rgba(240, 207, 138, 0.14)',
                          borderColor: 'rgba(240, 207, 138, 0.48)',
                          color: 'var(--gold)',
                        }
                  }
                >
                  {current.unlocked ? (
                    <>
                      <Unlock className="w-3.5 h-3.5" />
                      <span>สถานะ: ปลดล็อกให้กดดูได้ (คลิกเพื่อสลับเป็นล็อก)</span>
                    </>
                  ) : (
                    <>
                      <Lock className="w-3.5 h-3.5" />
                      <span>สถานะ: ล็อกไว้เป็นชุดอนาคต (คลิกเพื่อปลดล็อก)</span>
                    </>
                  )}
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={safeIdx === 0}
                  onClick={() => handleMoveSlot(safeIdx, -1)}
                  title="ขยับไปก่อนหน้า"
                  className="btn-ghost !px-2.5 min-h-[38px] disabled:opacity-35"
                >
                  <ArrowUp className="w-4 h-4 -rotate-90" />
                </button>
                <button
                  type="button"
                  disabled={safeIdx === outfits.length - 1}
                  onClick={() => handleMoveSlot(safeIdx, 1)}
                  title="ขยับไปถัดไป"
                  className="btn-ghost !px-2.5 min-h-[38px] disabled:opacity-35"
                >
                  <ArrowDown className="w-4 h-4 -rotate-90" />
                </button>
                {outfits.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleDeleteSlot(safeIdx)}
                    title="ลบบานหน้าต่างนี้"
                    className="btn-ghost !px-3 min-h-[38px] text-rose-300"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            {/* ข้อมูลชื่อชุด & ป้ายกำกับ */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium mb-1.5">ป้ายกำกับด้านบน (Badge)</label>
                <input
                  type="text"
                  value={current.badge}
                  onChange={(e) => updateOutfit(safeIdx, { badge: e.target.value })}
                  placeholder="เช่น OUTFIT 01 · ชุดหลัก"
                  className="xevie-input text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1.5">ชื่อชุด</label>
                <input
                  type="text"
                  value={current.title}
                  onChange={(e) => updateOutfit(safeIdx, { title: e.target.value })}
                  placeholder="เช่น ชุดวิวาห์เจ้าสาวผีต้องคำสาป"
                  className="xevie-input text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1.5">สโลแกน / ธีมสั้นๆ ของชุด</label>
                <input
                  type="text"
                  value={current.subtitle}
                  onChange={(e) => updateOutfit(safeIdx, { subtitle: e.target.value })}
                  placeholder="เช่น Gothic Ghost Bride · ความงามยามราตรี"
                  className="xevie-input text-sm"
                />
              </div>
            </div>

            {current.unlocked ? (
              <>
                {/* ส่วนอัปโหลดรูปโมเดลหลัก + แผ่น Reference เสริม */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-1">
                  <div className="lg:col-span-5 space-y-3">
                    <label className="block text-xs font-medium">
                      ภาพโมเดลหลัก / คลิปโมเดลขยับ (แสดงในหน้าต่างและกระจกหลัก)
                    </label>
                    <div className="aspect-[3/4] max-w-[240px] rounded-2xl border border-white/15 bg-[#090312] overflow-hidden flex items-center justify-center">
                      {current.mainImageUrl ? (
                        isVideoUrl(current.mainImageUrl) ? (
                          <video
                            src={current.mainImageUrl}
                            autoPlay
                            loop
                            muted
                            playsInline
                            className={`w-full h-full ${
                              current.imageFit === 'cover'
                                ? 'object-cover object-top'
                                : 'object-contain p-2'
                            }`}
                          />
                        ) : (
                          <img
                            src={current.mainImageUrl}
                            alt={current.title}
                            className={`w-full h-full ${
                              current.imageFit === 'cover'
                                ? 'object-cover object-top'
                                : 'object-contain p-2'
                            }`}
                          />
                        )
                      ) : (
                        <span className="text-xs text-white/40">ยังไม่มีภาพหลัก</span>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <label className="btn-secondary text-xs px-3.5 min-h-[40px] cursor-pointer inline-flex items-center gap-1.5">
                        {uploadingTarget === 'main' ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Upload className="w-4 h-4" />
                        )}
                        <span>อัปโหลดภาพ/วิดีโอหลัก</span>
                        <input
                          type="file"
                          accept="image/*,video/mp4,video/webm,video/quicktime,.mov"
                          disabled={Boolean(uploadingTarget)}
                          onChange={(e) =>
                            handleUploadFile('main', e, (url) =>
                              updateOutfit(safeIdx, { mainImageUrl: url })
                            )
                          }
                          className="sr-only"
                        />
                      </label>

                      <select
                        value={current.imageFit}
                        onChange={(e) =>
                          updateOutfit(safeIdx, {
                            imageFit: e.target.value as 'contain' | 'cover',
                          })
                        }
                        className="xevie-input w-auto text-xs"
                      >
                        <option value="contain">แสดงเต็มตัว (Contain)</option>
                        <option value="cover">เต็มกรอบ (Cover)</option>
                      </select>
                    </div>

                    <input
                      type="text"
                      value={current.mainImageUrl}
                      onChange={(e) => updateOutfit(safeIdx, { mainImageUrl: e.target.value })}
                      placeholder="/media/images/... หรือวางลิงก์รูปภาพ"
                      className="xevie-input text-xs font-mono"
                    />
                  </div>

                  {/* คอลัมน์ขวา: คอนเซปต์ จุดเด่นดีไซน์ และภาพเสริม */}
                  <div className="lg:col-span-7 space-y-4">
                    <div>
                      <label className="block text-xs font-medium mb-1.5">
                        คำอธิบายคอนเซปต์และเรื่องราวของชุด
                      </label>
                      <textarea
                        rows={4}
                        value={current.concept}
                        onChange={(e) => updateOutfit(safeIdx, { concept: e.target.value })}
                        placeholder="เล่าคอนเซปต์ แรงบันดาลใจ หรืออารมณ์ของชุดนี้..."
                        className="xevie-input text-sm py-2.5"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium mb-1.5">
                        จุดเด่นดีไซน์ / ดีเทลบนชุด (พิมพ์บรรทัดละ 1 ข้อ)
                      </label>
                      <textarea
                        rows={4}
                        value={(current.highlights || []).join('\n')}
                        onChange={(e) =>
                          updateOutfit(safeIdx, {
                            highlights: e.target.value
                              .split('\n')
                              .map((s) => s.trim())
                              .filter(Boolean),
                          })
                        }
                        placeholder={
                          'ผ้าคลุมหน้าลูกไม้ประดับกุหลาบชมพู\nโครงกระดูกซี่โครงเรืองแสงกลางอก\nโซ่ตรวนวิญญาณสีชมพู'
                        }
                        className="xevie-input text-sm py-2.5"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block text-xs font-medium mb-1.5">
                          รหัสสีประจำชุด (คั่นด้วยลูกน้ำ เช่น #ff6fc0, #9ad0ff)
                        </label>
                        <input
                          type="text"
                          value={(current.palette || []).join(', ')}
                          onChange={(e) =>
                            updateOutfit(safeIdx, {
                              palette: e.target.value
                                .split(',')
                                .map((s) => s.trim())
                                .filter(Boolean),
                            })
                          }
                          placeholder="#ff6fc0, #9ad0ff, #f0cf8a"
                          className="xevie-input text-xs font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium mb-1.5">
                          เครดิตผู้ออกแบบชุด / ทำโมเดล (เว้นว่าง = ซ่อน)
                        </label>
                        <input
                          type="text"
                          value={current.designerCredit}
                          onChange={(e) =>
                            updateOutfit(safeIdx, { designerCredit: e.target.value })
                          }
                          placeholder="เช่น Illust: @... / Rig: @..."
                          className="xevie-input text-sm"
                        />
                      </div>
                    </div>

                    {/* ภาพประกอบเสริม / แผ่น Reference Sheet */}
                    <div className="space-y-2 pt-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label className="block text-xs font-medium">
                          ภาพเสริม / แผ่นดีไซน์ Reference Sheet เพิ่มเติม ({current.galleryUrls?.length || 0} ภาพ)
                        </label>
                        <label className="btn-secondary text-xs px-3 min-h-[36px] cursor-pointer inline-flex items-center gap-1.5">
                          {uploadingTarget === 'gallery' ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Plus className="w-3.5 h-3.5" />
                          )}
                          <span>อัปโหลดภาพเสริม</span>
                          <input
                            type="file"
                            accept="image/*,video/mp4,video/webm,video/quicktime,.mov"
                            disabled={Boolean(uploadingTarget)}
                            onChange={(e) =>
                              handleUploadFile('gallery', e, (url) =>
                                updateOutfit(safeIdx, {
                                  galleryUrls: [...(current.galleryUrls || []), url],
                                })
                              )
                            }
                            className="sr-only"
                          />
                        </label>
                      </div>

                      {current.galleryUrls && current.galleryUrls.length > 0 && (
                        <div className="flex flex-wrap gap-2.5">
                          {current.galleryUrls.map((gUrl, gIdx) => (
                            <div
                              key={`${gUrl}-${gIdx}`}
                              className="relative w-20 h-20 rounded-xl overflow-hidden border border-white/15 bg-[#090312]"
                            >
                              <img
                                src={gUrl}
                                alt=""
                                className="w-full h-full object-cover object-top"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  updateOutfit(safeIdx, {
                                    galleryUrls: current.galleryUrls.filter((_, i) => i !== gIdx),
                                  })
                                }
                                aria-label="ลบภาพเสริม"
                                className="absolute top-1 right-1 w-6 h-6 rounded-full bg-black/80 text-white inline-flex items-center justify-center hover:bg-rose-600 cursor-pointer"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </>
            ) : (
              /* ฟอร์มสำหรับบานหน้าต่างที่ล็อกอยู่ */
              <div>
                <label className="block text-xs font-medium mb-1.5">
                  ข้อความใบ้เมื่อผู้ชมคลิกดูช่องที่ยังล็อกอยู่
                </label>
                <textarea
                  rows={2}
                  value={current.lockedHint}
                  onChange={(e) => updateOutfit(safeIdx, { lockedHint: e.target.value })}
                  placeholder="เช่น ชุดใหม่กำลังอยู่ในขั้นตอนตัดเย็บในห้องลองชุด รอพบกันเร็วๆ นี้!"
                  className="xevie-input text-sm py-2"
                />
              </div>
            )}
          </div>
        )}
      </section>

      {statusMsg && (
        <p
          role="status"
          className="text-sm p-3.5 rounded-xl border"
          style={
            statusMsg.type === 'ok'
              ? {
                  backgroundColor: 'var(--success-bg)',
                  borderColor: 'var(--success-border)',
                  color: 'var(--success-text)',
                }
              : {
                  backgroundColor: 'var(--danger-bg)',
                  borderColor: 'var(--danger-border)',
                  color: 'var(--danger-text)',
                }
          }
        >
          {statusMsg.text}
        </p>
      )}

      <button
        type="submit"
        disabled={saving || Boolean(uploadingTarget)}
        className="btn-primary min-h-[48px] px-6"
      >
        <Save className="w-4 h-4" />
        <span>{saving ? 'กำลังบันทึก...' : 'บันทึกข้อมูลห้องแต่งตัวทั้งหมด'}</span>
      </button>
    </form>
  );
}
