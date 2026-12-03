import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Download,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Loader2,
  Lock,
  Plus,
  RotateCcw,
  Save,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { DEFAULT_SITE_CONFIG, type SiteConfig } from '@/config/site.config';
import { useConfirm } from '@/context/ConfirmDialogContext';
import type { ArtGalleryCategory, ArtGalleryEntry } from '@/types';

const CATEGORY_OPTIONS: Array<{ id: ArtGalleryCategory; label: string }> = [
  { id: 'promo', label: 'ภาพโปรโมท & ฉาก' },
  { id: 'character', label: 'ตัวละครเซวี่' },
  { id: 'chibi', label: 'จิบิ & พวงกุญแจ' },
  { id: 'community', label: 'คอมมูนิตี้ & มีม' },
];

export function AdminArtArchiveTab({
  csrfToken,
  onSettingsSaved,
}: {
  csrfToken: string;
  onSettingsSaved: () => Promise<void>;
}) {
  const confirm = useConfirm();
  const [items, setItems] = useState<ArtGalleryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterCat, setFilterCat] = useState<'all' | ArtGalleryCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // ฟอร์มแก้ไขหัวข้อหน้าคลังผลงานอาร์ต & ข้อตกลงการใช้ภาพ
  const [siteCfg, setSiteCfg] = useState<SiteConfig | null>(null);
  const [savingHeader, setSavingHeader] = useState(false);

  // ฟอร์มเพิ่มผลงานใหม่
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState<ArtGalleryCategory>('promo');
  const [newFit, setNewFit] = useState<'cover' | 'contain'>('cover');
  const [newImageUrl, setNewImageUrl] = useState('');
  const [newDownloadUrl, setNewDownloadUrl] = useState('');
  const [newAllowDownload, setNewAllowDownload] = useState(false);
  const [prependNew, setPrependNew] = useState(true);
  const [adding, setAdding] = useState(false);

  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<number | null>(null);
  const [restoring, setRestoring] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [artRes, cfgRes] = await Promise.all([
        fetch('/api/admin/art-gallery'),
        fetch('/api/admin/settings'),
      ]);
      if (artRes.ok) {
        const data = await artRes.json();
        setItems(Array.isArray(data.items) ? data.items : []);
      }
      if (cfgRes.ok) {
        const cfgData = await cfgRes.json();
        if (cfgData.config) {
          setSiteCfg({
            ...DEFAULT_SITE_CONFIG,
            ...cfgData.config,
            artArchive: {
              ...DEFAULT_SITE_CONFIG.artArchive,
              ...(cfgData.config.artArchive || {}),
            },
          });
        }
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const uploadMediaFile = async (
    targetKey: string,
    file: File | undefined,
    onUrl: (url: string) => void
  ) => {
    if (!file) return;
    setUploadingKey(targetKey);
    setStatusMsg(null);
    const fd = new FormData();
    fd.append('file', file);
    try {
      const res = await fetch('/api/admin/upload/image', {
        method: 'POST',
        headers: { 'X-CSRF-Token': csrfToken },
        body: fd,
      });
      const data = await res.json();
      if (res.ok && data.url) {
        onUrl(data.url);
        setStatusMsg({ type: 'ok', text: 'อัปโหลดรูปภาพสำเร็จ' });
      } else {
        setStatusMsg({ type: 'err', text: data.error || 'อัปโหลดรูปภาพไม่สำเร็จ' });
      }
    } catch {
      setStatusMsg({ type: 'err', text: 'เกิดข้อผิดพลาดระหว่างอัปโหลดไฟล์' });
    } finally {
      setUploadingKey(null);
    }
  };

  const handleSaveHeaderTexts = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!siteCfg) return;
    setSavingHeader(true);
    setStatusMsg(null);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-Token': csrfToken,
        },
        body: JSON.stringify({ config: siteCfg }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusMsg({ type: 'err', text: data.error || 'บันทึกข้อความหัวข้อไม่สำเร็จ' });
        return;
      }
      await onSettingsSaved();
      setStatusMsg({ type: 'ok', text: 'บันทึกหัวข้อและคำอธิบายคลังผลงานอาร์ตเรียบร้อยแล้ว' });
    } finally {
      setSavingHeader(false);
    }
  };

  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);
    if (!newTitle.trim() || !newImageUrl.trim()) {
      setStatusMsg({ type: 'err', text: 'กรุณากรอกชื่อผลงานและอัปโหลดหรือระบุลิงก์รูปภาพ' });
      return;
    }
    setAdding(true);
    try {
      const res = await fetch('/api/admin/art-gallery', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-Token': csrfToken,
        },
        body: JSON.stringify({
          title: newTitle.trim(),
          category: newCategory,
          fit: newFit,
          image_url: newImageUrl.trim(),
          download_url: newDownloadUrl.trim() || null,
          allow_download: newAllowDownload,
          is_active: true,
          prepend: prependNew,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusMsg({ type: 'err', text: data.error || 'เพิ่มผลงานไม่สำเร็จ' });
        return;
      }
      setNewTitle('');
      setNewImageUrl('');
      setNewDownloadUrl('');
      setNewAllowDownload(false);
      setStatusMsg({ type: 'ok', text: 'เพิ่มผลงานเข้าคลังอาร์ตเรียบร้อยแล้ว' });
      await loadData();
    } finally {
      setAdding(false);
    }
  };

  const updateLocal = (id: number, patch: Partial<ArtGalleryEntry>) => {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  };

  const handleSaveItem = async (entry: ArtGalleryEntry, overridePatch?: Partial<ArtGalleryEntry>) => {
    const payload = overridePatch ? { ...entry, ...overridePatch } : entry;
    setSavingId(entry.id);
    setStatusMsg(null);
    try {
      const res = await fetch(`/api/admin/art-gallery/${entry.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-Token': csrfToken,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusMsg({ type: 'err', text: data.error || 'บันทึกรายการไม่สำเร็จ' });
        return;
      }
      if (overridePatch) {
        updateLocal(entry.id, overridePatch);
      }
      setStatusMsg({ type: 'ok', text: `บันทึก "${payload.title}" เรียบร้อยแล้ว` });
    } finally {
      setSavingId(null);
    }
  };

  const handleDeleteItem = async (entry: ArtGalleryEntry) => {
    const ok = await confirm({
      title: 'ยืนยันการลบภาพผลงาน',
      message: `ต้องการลบภาพ "${entry.title}" ออกจากคลังผลงานอาร์ตใช่หรือไม่?`,
      confirmText: 'ลบภาพ',
    });
    if (!ok) return;
    setStatusMsg(null);
    const res = await fetch(`/api/admin/art-gallery/${entry.id}`, {
      method: 'DELETE',
      headers: { 'X-CSRF-Token': csrfToken },
    });
    if (res.ok) {
      setItems((prev) => prev.filter((it) => it.id !== entry.id));
      setStatusMsg({ type: 'ok', text: `ลบ "${entry.title}" เรียบร้อยแล้ว` });
    } else {
      setStatusMsg({ type: 'err', text: 'ลบรายการไม่สำเร็จ' });
    }
  };

  const handleMoveItem = async (id: number, direction: -1 | 1) => {
    const currentList = filteredItems;
    const idx = currentList.findIndex((it) => it.id === id);
    const swapIdx = idx + direction;
    if (idx < 0 || swapIdx < 0 || swapIdx >= currentList.length) return;

    const targetA = currentList[idx];
    const targetB = currentList[swapIdx];

    const fullNext = [...items];
    const fullIdxA = fullNext.findIndex((it) => it.id === targetA.id);
    const fullIdxB = fullNext.findIndex((it) => it.id === targetB.id);
    if (fullIdxA < 0 || fullIdxB < 0) return;

    const temp = fullNext[fullIdxA];
    fullNext[fullIdxA] = fullNext[fullIdxB];
    fullNext[fullIdxB] = temp;

    const renumbered = fullNext.map((it, i) => ({ ...it, sort_order: i + 1 }));
    setItems(renumbered);

    await fetch('/api/admin/art-gallery/reorder', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRF-Token': csrfToken,
      },
      body: JSON.stringify({ ids: renumbered.map((it) => it.id) }),
    });
  };

  const handleRestoreDefaults = async () => {
    setRestoring(true);
    setStatusMsg(null);
    try {
      const res = await fetch('/api/admin/art-gallery/restore-defaults', {
        method: 'POST',
        headers: { 'X-CSRF-Token': csrfToken },
      });
      const data = await res.json();
      if (res.ok) {
        setStatusMsg({
          type: 'ok',
          text:
            data.added > 0
              ? `นำเข้าภาพเริ่มต้นที่ขาดหายกลับมา ${data.added} รายการแล้ว`
              : 'ภาพเริ่มต้นทั้งหมดอยู่ในคลังครบถ้วนแล้ว',
        });
        await loadData();
      } else {
        setStatusMsg({ type: 'err', text: data.error || 'นำเข้าภาพเริ่มต้นไม่สำเร็จ' });
      }
    } finally {
      setRestoring(false);
    }
  };

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {
      all: items.length,
      promo: 0,
      character: 0,
      chibi: 0,
      community: 0,
    };
    for (const it of items) {
      counts[it.category] = (counts[it.category] || 0) + 1;
    }
    return counts;
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((it) => {
      if (filterCat !== 'all' && it.category !== filterCat) return false;
      if (q && !it.title.toLowerCase().includes(q) && !it.image_url.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [items, filterCat, searchQuery]);

  return (
    <div className="space-y-6">
      {statusMsg && (
        <div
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
        </div>
      )}

      {/* 1. แก้ไขข้อความหัวข้อ "คลังผลงานอาร์ตของเซวี่" และข้อตกลงการใช้ภาพ */}
      {siteCfg && (
        <form onSubmit={handleSaveHeaderTexts} className="xevie-card p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-medium">หัวข้อและคำอธิบายหน้าคลังผลงานอาร์ต</h2>
              <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                แก้ไขข้อความส่วนหัวของหน้าผลงานอาร์ต (/gallery)
              </p>
            </div>
            <a
              href="/gallery"
              target="_blank"
              rel="noopener noreferrer"
              className="btn-ghost text-xs px-3.5 min-h-[38px]"
            >
              ดูหน้าจริง ↗
            </a>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5">
            <div className="md:col-span-4">
              <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-muted)' }}>
                ข้อความรองภาษาอังกฤษ (Eyebrow)
              </label>
              <input
                type="text"
                value={siteCfg.artArchive.eyebrow}
                onChange={(e) =>
                  setSiteCfg({
                    ...siteCfg,
                    artArchive: { ...siteCfg.artArchive, eyebrow: e.target.value },
                  })
                }
                className="xevie-input text-sm"
              />
            </div>

            <div className="md:col-span-8">
              <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-muted)' }}>
                หัวข้อหลัก
              </label>
              <input
                type="text"
                value={siteCfg.artArchive.heading}
                onChange={(e) =>
                  setSiteCfg({
                    ...siteCfg,
                    artArchive: { ...siteCfg.artArchive, heading: e.target.value },
                  })
                }
                className="xevie-input text-sm"
              />
            </div>

            <div className="md:col-span-12">
              <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-muted)' }}>
                คำอธิบายใต้หัวข้อ
              </label>
              <input
                type="text"
                value={siteCfg.artArchive.description}
                onChange={(e) =>
                  setSiteCfg({
                    ...siteCfg,
                    artArchive: { ...siteCfg.artArchive, description: e.target.value },
                  })
                }
                className="xevie-input text-sm"
              />
            </div>

            <div className="md:col-span-4">
              <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-muted)' }}>
                หัวข้อกล่องข้อตกลงด้านล่าง
              </label>
              <input
                type="text"
                value={siteCfg.artArchive.termsTitle}
                onChange={(e) =>
                  setSiteCfg({
                    ...siteCfg,
                    artArchive: { ...siteCfg.artArchive, termsTitle: e.target.value },
                  })
                }
                className="xevie-input text-sm"
              />
            </div>

            <div className="md:col-span-8">
              <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-muted)' }}>
                เนื้อหาข้อตกลงการใช้ภาพ
              </label>
              <input
                type="text"
                value={siteCfg.artArchive.termsBody}
                onChange={(e) =>
                  setSiteCfg({
                    ...siteCfg,
                    artArchive: { ...siteCfg.artArchive, termsBody: e.target.value },
                  })
                }
                className="xevie-input text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button type="submit" disabled={savingHeader} className="btn-secondary text-xs px-4 min-h-[40px]">
              <Save className="w-3.5 h-3.5" />
              <span>{savingHeader ? 'กำลังบันทึก...' : 'บันทึกข้อความหัวข้อ'}</span>
            </button>
          </div>
        </form>
      )}

      {/* 2. ฟอร์มเพิ่มรูปเข้าคลังผลงานอาร์ต */}
      <form onSubmit={handleAddItem} className="xevie-card p-5 sm:p-6 space-y-4">
        <h2 className="text-lg font-medium">เพิ่มรูปเข้าคลังผลงานอาร์ต</h2>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* ตัวอย่างการ์ดจำลองสัดส่วนจริง 4:5 */}
          <div className="lg:col-span-3 max-w-[190px]">
            <div
              className="aspect-[4/5] w-full rounded-[18px] overflow-hidden flex items-center justify-center border"
              style={{
                background:
                  newFit === 'contain'
                    ? 'radial-gradient(150px 150px at 50% 55%, rgba(255, 111, 192, 0.22), transparent 72%), #12081c'
                    : '#12081c',
                borderColor: 'var(--line)',
              }}
            >
              {newImageUrl ? (
                <img
                  src={newImageUrl}
                  alt="ตัวอย่างภาพใหม่"
                  className={
                    newFit === 'cover'
                      ? 'w-full h-full object-cover object-top'
                      : 'w-full h-full object-contain p-3'
                  }
                />
              ) : (
                <div className="text-center p-3 space-y-1.5" style={{ color: 'var(--text-muted)' }}>
                  <ImageIcon className="w-7 h-7 mx-auto opacity-45 text-[var(--pink-soft)]" />
                  <p className="text-xs m-0">ตัวอย่างการ์ด 4:5</p>
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-9 grid grid-cols-1 sm:grid-cols-12 gap-3.5">
            <div className="sm:col-span-6">
              <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-muted)' }}>
                ชื่อผลงานที่แสดงใต้ภาพ *
              </label>
              <input
                type="text"
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="เช่น เซวี่ ณ วิหารสวนจันทรา"
                className="xevie-input text-sm"
              />
            </div>

            <div className="sm:col-span-3">
              <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-muted)' }}>
                หมวดหมู่ *
              </label>
              <select
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value as ArtGalleryCategory)}
                className="xevie-input text-sm"
              >
                {CATEGORY_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-3">
              <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-muted)' }}>
                การจัดวางภาพ
              </label>
              <select
                value={newFit}
                onChange={(e) => setNewFit(e.target.value as 'cover' | 'contain')}
                className="xevie-input text-sm"
              >
                <option value="cover">เต็มกรอบ (Cover)</option>
                <option value="contain">เห็นครบทั้งภาพ (Contain)</option>
              </select>
            </div>

            <div className="sm:col-span-7">
              <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-muted)' }}>
                รูปภาพผลงาน (อัปโหลดจากเครื่อง หรือวาง URL) *
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  required
                  value={newImageUrl}
                  onChange={(e) => setNewImageUrl(e.target.value)}
                  placeholder="/media/images/... หรือ /art/..."
                  className="xevie-input text-sm flex-1 min-w-0"
                />
                <label className="btn-secondary text-xs shrink-0 cursor-pointer px-3.5 min-h-[44px] flex items-center gap-1.5">
                  {uploadingKey === 'new-img' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Upload className="w-3.5 h-3.5" />
                  )}
                  <span>{uploadingKey === 'new-img' ? 'กำลังส่ง...' : 'อัปโหลดรูป'}</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    disabled={Boolean(uploadingKey)}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      e.target.value = '';
                      uploadMediaFile('new-img', f, setNewImageUrl);
                    }}
                    className="sr-only"
                  />
                </label>
              </div>
            </div>

            <div className="sm:col-span-5">
              <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-muted)' }}>
                ไฟล์ดาวน์โหลดขนาดเต็ม (ไม่บังคับ)
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newDownloadUrl}
                  onChange={(e) => setNewDownloadUrl(e.target.value)}
                  placeholder="เว้นว่างได้"
                  className="xevie-input text-sm flex-1 min-w-0"
                />
                <label className="btn-ghost text-xs shrink-0 cursor-pointer px-3 min-h-[44px] flex items-center gap-1">
                  {uploadingKey === 'new-dl' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Upload className="w-3.5 h-3.5" />
                  )}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    disabled={Boolean(uploadingKey)}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      e.target.value = '';
                      uploadMediaFile('new-dl', f, setNewDownloadUrl);
                    }}
                    className="sr-only"
                  />
                </label>
              </div>
            </div>

            <div className="sm:col-span-12 flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap items-center gap-4">
                <label className="inline-flex items-center gap-2 text-xs cursor-pointer" style={{ color: 'var(--text-muted)' }}>
                  <input
                    type="checkbox"
                    checked={prependNew}
                    onChange={(e) => setPrependNew(e.target.checked)}
                    className="accent-[var(--pink)] w-4 h-4"
                  />
                  <span>วางผลงานใหม่อยู่ลำดับแรกสุด</span>
                </label>

                <label
                  className="inline-flex items-center gap-2 text-xs cursor-pointer px-3 py-1.5 rounded-full border"
                  style={
                    newAllowDownload
                      ? {
                          borderColor: 'rgba(154, 208, 255, 0.6)',
                          backgroundColor: 'rgba(154, 208, 255, 0.12)',
                          color: 'var(--blue)',
                        }
                      : {
                          borderColor: 'var(--border)',
                          color: 'var(--text-muted)',
                        }
                  }
                >
                  <input
                    type="checkbox"
                    checked={newAllowDownload}
                    onChange={(e) => setNewAllowDownload(e.target.checked)}
                    className="accent-[var(--pink)] w-4 h-4"
                  />
                  <Download className="w-3.5 h-3.5" />
                  <span>อนุญาตให้บุคคลภายนอกดาวน์โหลดภาพนี้ได้</span>
                </label>
              </div>

              <button type="submit" disabled={adding} className="btn-primary text-sm">
                <Plus className="w-4 h-4" />
                <span>{adding ? 'กำลังเพิ่ม...' : 'เพิ่มเข้าคลังผลงานอาร์ต'}</span>
              </button>
            </div>
          </div>
        </div>
      </form>

      {/* 3. แถบกรองหมวดหมู่ + ค้นหา + ปุ่มคืนค่าภาพเริ่มต้น */}
      <div className="xevie-card p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setFilterCat('all')}
              className={`dc-chip text-xs px-3.5 min-h-[38px] ${filterCat === 'all' ? 'is-active' : ''}`}
            >
              ทั้งหมด ({categoryCounts.all || 0})
            </button>
            {CATEGORY_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setFilterCat(opt.id)}
                className={`dc-chip text-xs px-3.5 min-h-[38px] ${
                  filterCat === opt.id ? 'is-active' : ''
                }`}
              >
                {opt.label} ({categoryCounts[opt.id] || 0})
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={restoring}
            onClick={handleRestoreDefaults}
            className="btn-ghost text-xs px-3.5 min-h-[38px]"
            title="ดึงเฉพาะภาพเริ่มต้นที่ถูกลบไปแล้วกลับเข้ามา โดยไม่ทับรายการที่แก้ไขไว้"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{restoring ? 'กำลังตรวจสอบ...' : 'นำเข้าภาพเริ่มต้นที่ขาดหาย'}</span>
          </button>
        </div>

        <div className="relative max-w-md">
          <Search
            className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            style={{ color: 'var(--text-muted)' }}
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ค้นหาตามชื่อภาพ หรือพาธไฟล์..."
            className="xevie-input text-sm !pl-10"
          />
        </div>
      </div>

      {/* 4. รายการผลงานอาร์ตทั้งหมด */}
      {loading ? (
        <div className="xevie-card p-8 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
          กำลังโหลดรายการคลังผลงานอาร์ต...
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="xevie-card p-8 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
          ไม่พบผลงานอาร์ตในหมวดหรือคำค้นหานี้
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredItems.map((entry, idx) => (
            <div
              key={entry.id}
              className={`xevie-card p-4 sm:p-5 flex gap-4 items-start transition-opacity ${
                entry.is_active ? '' : 'opacity-60'
              }`}
            >
              {/* พรีวิวการ์ดสัดส่วน 4:5 */}
              <div className="w-[96px] sm:w-[112px] shrink-0 space-y-2">
                <div
                  className="aspect-[4/5] w-full rounded-2xl overflow-hidden flex items-center justify-center border"
                  style={{
                    background:
                      entry.fit === 'contain'
                        ? 'radial-gradient(110px 110px at 50% 55%, rgba(255, 111, 192, 0.22), transparent 72%), #12081c'
                        : '#12081c',
                    borderColor: 'var(--line)',
                  }}
                >
                  <img
                    src={entry.image_url}
                    alt={entry.title}
                    loading="lazy"
                    className={
                      entry.fit === 'cover'
                        ? 'w-full h-full object-cover object-top'
                        : 'w-full h-full object-contain p-2'
                    }
                  />
                </div>

                <div className="flex items-center justify-center gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => handleMoveItem(entry.id, -1)}
                    aria-label="เลื่อนขึ้น"
                    title="เลื่อนลำดับขึ้น"
                    className="btn-icon !w-8 !h-8 !min-w-0 !min-h-0 disabled:opacity-30"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === filteredItems.length - 1}
                    onClick={() => handleMoveItem(entry.id, 1)}
                    aria-label="เลื่อนลง"
                    title="เลื่อนลำดับลง"
                    className="btn-icon !w-8 !h-8 !min-w-0 !min-h-0 disabled:opacity-30"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleSaveItem(entry, { is_active: !entry.is_active })
                    }
                    aria-label={entry.is_active ? 'ซ่อนภาพนี้' : 'แสดงภาพนี้'}
                    title={entry.is_active ? 'กำลังแสดงหน้าเว็บ (คลิกเพื่อซ่อน)' : 'ซ่อนอยู่ (คลิกเพื่อแสดง)'}
                    className="btn-icon !w-8 !h-8 !min-w-0 !min-h-0"
                    style={{ color: entry.is_active ? 'var(--pink-soft)' : 'var(--text-muted)' }}
                  >
                    {entry.is_active ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleSaveItem(entry, { allow_download: !entry.allow_download })
                    }
                    aria-label={entry.allow_download ? 'ปิดไม่ให้คนนอกโหลดภาพ' : 'เปิดให้คนนอกโหลดภาพ'}
                    title={
                      entry.allow_download
                        ? 'เปิดให้คนนอกโหลดอยู่ (คลิกเพื่อปิด)'
                        : 'ปิดโหลดอยู่ (คลิกเพื่ออนุญาตให้คนนอกโหลด)'
                    }
                    className="btn-icon !w-8 !h-8 !min-w-0 !min-h-0"
                    style={{ color: entry.allow_download ? 'var(--blue)' : 'var(--text-muted)' }}
                  >
                    {entry.allow_download ? (
                      <Download className="w-3.5 h-3.5" />
                    ) : (
                      <Lock className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </div>

              {/* ฟิลด์แก้ไขแต่ละรายการ */}
              <div className="flex-1 min-w-0 space-y-2.5">
                <div>
                  <label className="block text-[11px] mb-0.5" style={{ color: 'var(--text-muted)' }}>
                    ชื่อผลงาน
                  </label>
                  <input
                    type="text"
                    value={entry.title}
                    onChange={(e) => updateLocal(entry.id, { title: e.target.value })}
                    className="xevie-input text-sm !min-h-[40px]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] mb-0.5" style={{ color: 'var(--text-muted)' }}>
                      หมวดหมู่
                    </label>
                    <select
                      value={entry.category}
                      onChange={(e) =>
                        updateLocal(entry.id, { category: e.target.value as ArtGalleryCategory })
                      }
                      className="xevie-input text-xs !min-h-[38px] !px-3"
                    >
                      {CATEGORY_OPTIONS.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] mb-0.5" style={{ color: 'var(--text-muted)' }}>
                      การจัดวาง
                    </label>
                    <select
                      value={entry.fit}
                      onChange={(e) =>
                        updateLocal(entry.id, { fit: e.target.value as 'cover' | 'contain' })
                      }
                      className="xevie-input text-xs !min-h-[38px] !px-3"
                    >
                      <option value="cover">เต็มกรอบ (Cover)</option>
                      <option value="contain">เห็นครบ (Contain)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] mb-0.5" style={{ color: 'var(--text-muted)' }}>
                    รูปภาพ (URL หรืออัปโหลดทับ)
                  </label>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={entry.image_url}
                      onChange={(e) => updateLocal(entry.id, { image_url: e.target.value })}
                      className="xevie-input text-xs !min-h-[38px] !px-3 flex-1 min-w-0 font-mono"
                    />
                    <label
                      className="btn-secondary text-xs shrink-0 cursor-pointer px-2.5 !min-h-[38px] flex items-center justify-center"
                      title="อัปโหลดรูปใหม่"
                    >
                      {uploadingKey === `img-${entry.id}` ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Upload className="w-3.5 h-3.5" />
                      )}
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/gif"
                        disabled={Boolean(uploadingKey)}
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          e.target.value = '';
                          uploadMediaFile(`img-${entry.id}`, f, (url) =>
                            updateLocal(entry.id, { image_url: url })
                          );
                        }}
                        className="sr-only"
                      />
                    </label>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] mb-0.5" style={{ color: 'var(--text-muted)' }}>
                    ไฟล์ดาวน์โหลดขนาดเต็ม (เว้นว่างได้)
                  </label>
                  <input
                    type="text"
                    value={entry.download_url || ''}
                    onChange={(e) =>
                      updateLocal(entry.id, { download_url: e.target.value || null })
                    }
                    placeholder="ไม่มีไฟล์ดาวน์โหลดแยก"
                    className="xevie-input text-xs !min-h-[36px] !px-3 font-mono"
                  />
                </div>

                <label
                  className="inline-flex items-center gap-2 text-xs cursor-pointer pt-0.5"
                  style={{ color: entry.allow_download ? 'var(--blue)' : 'var(--text-muted)' }}
                >
                  <input
                    type="checkbox"
                    checked={Boolean(entry.allow_download)}
                    onChange={(e) =>
                      handleSaveItem(entry, { allow_download: e.target.checked })
                    }
                    className="accent-[var(--pink)] w-4 h-4 cursor-pointer"
                  />
                  <span>
                    {entry.allow_download
                      ? 'เปิดให้บุคคลภายนอกดาวน์โหลดภาพนี้ได้'
                      : 'ไม่อนุญาตให้บุคคลภายนอกดาวน์โหลด'}
                  </span>
                </label>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    ลำดับ #{entry.sort_order} · {entry.is_active ? 'แสดงหน้าเว็บ' : 'ซ่อนอยู่'}
                  </span>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={savingId === entry.id}
                      onClick={() => handleSaveItem(entry)}
                      className="btn-secondary text-xs !min-h-[36px] !px-3.5 flex items-center gap-1.5"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>{savingId === entry.id ? 'กำลังบันทึก...' : 'บันทึก'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteItem(entry)}
                      aria-label="ลบผลงานนี้"
                      title="ลบออกจากคลังผลงานอาร์ต"
                      className="btn-icon !w-9 !h-9 !min-w-0 !min-h-0"
                      style={{ color: 'var(--danger-text)' }}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
