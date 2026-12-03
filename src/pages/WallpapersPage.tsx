import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Loader2,
  Plus,
  Settings,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useSite } from '@/context/SiteContext';
import { useConfirm } from '@/context/ConfirmDialogContext';
import type { DeviceTag, Product } from '@/types';
import { DcDownloadIcon } from '@/components/GhostBrideOrnaments';
import { uploadAdminImage } from '@/utils/uploadImage';

interface WallpaperSet {
  id: string;
  productId: number;
  name: string;
  img: string;
  alt: string;
  fit: 'cover' | 'contain';
  desktopUrl?: string;
  desktopFilename?: string;
  mobileUrl?: string;
  mobileFilename?: string;
}

export function WallpapersPage() {
  const { config } = useSite();
  const confirm = useConfirm();
  const allowFree = Boolean(config.features.enableFreeWallpapers);

  const [adminWallpapers, setAdminWallpapers] = useState<WallpaperSet[]>([]);
  const [loading, setLoading] = useState(true);
  const [previewItem, setPreviewItem] = useState<WallpaperSet | null>(null);

  // สิทธิ์ผู้ดูแลร้าน (ตรวจจาก session cookie หากล็อกอินแอดมินไว้จะเห็นปุ่ม เพิ่ม/ลบ บนหน้านี้ทันที)
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminCsrf, setAdminCsrf] = useState('');
  const [deletingId, setDeletingId] = useState<number | null>(null);

  // Modal เพิ่มวอลเปเปอร์ด่วนสำหรับแอดมิน
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDeviceTag, setNewDeviceTag] = useState<'both' | 'desktop' | 'mobile'>('both');
  const [newImageUrl, setNewImageUrl] = useState('');
  const [newFileKey, setNewFileKey] = useState('');
  const [newFilename, setNewFilename] = useState('');
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [savingNew, setSavingNew] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const loadWallpapers = useCallback(async () => {
    if (!allowFree) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/products?zone=giveaway');
      if (!res.ok) return;
      const data = await res.json();
      if (!Array.isArray(data.products)) return;
      const uploaded = (data.products as Product[])
        .filter(
          (p) =>
            Boolean(p.allow_download) &&
            (Boolean(p.download_file_key) ||
              Boolean(p.images[0] && !p.images[0].startsWith('placeholder:')))
        )
        .map<WallpaperSet>((p) => {
          const preview =
            p.images[0] && !p.images[0].startsWith('placeholder:')
              ? p.images[0]
              : '/art/promo-gothic-chains.webp';
          const dlUrl = p.download_file_key
            ? `/api/products/${encodeURIComponent(p.slug)}/download`
            : preview;
          return {
            id: `admin-${p.id}`,
            productId: p.id,
            name: p.name,
            img: preview,
            alt: p.name,
            fit: 'cover',
            desktopUrl: p.device_tag !== 'mobile' ? dlUrl : undefined,
            desktopFilename: p.download_filename || undefined,
            mobileUrl: p.device_tag !== 'desktop' ? dlUrl : undefined,
            mobileFilename: p.download_filename || undefined,
          };
        });
      setAdminWallpapers(uploaded);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [allowFree]);

  useEffect(() => {
    loadWallpapers();
  }, [loadWallpapers]);

  useEffect(() => {
    let mounted = true;
    fetch('/api/admin/me')
      .then((r) => (r.ok ? r.json() : { authenticated: false }))
      .then((d) => {
        if (mounted && d.authenticated) {
          setIsAdmin(true);
          setAdminCsrf(d.csrfToken || '');
        }
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  const handleDeleteWallpaper = async (w: WallpaperSet) => {
    if (!isAdmin) return;
    const ok = await confirm({
      title: 'ลบวอลเปเปอร์นี้?',
      message: `ต้องการลบ "${w.name}" ออกจากหน้าวอลเปเปอร์ฟรีใช่หรือไม่?`,
      confirmText: 'ลบวอลเปเปอร์',
      cancelText: 'ยกเลิก',
      tone: 'danger',
    });
    if (!ok) return;

    setDeletingId(w.productId);
    try {
      const res = await fetch(`/api/admin/products/${w.productId}`, {
        method: 'DELETE',
        headers: adminCsrf ? { 'X-CSRF-Token': adminCsrf } : {},
      });
      if (res.ok) {
        setAdminWallpapers((prev) => prev.filter((item) => item.productId !== w.productId));
        if (previewItem?.productId === w.productId) {
          setPreviewItem(null);
        }
      }
    } finally {
      setDeletingId(null);
    }
  };

  const handleUploadPreview = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingImage(true);
    setFormError(null);
    const up = await uploadAdminImage(file, adminCsrf);
    setUploadingImage(false);
    if (!up.ok) {
      setFormError(up.error);
      return;
    }
    setNewImageUrl(up.url);
  };

  const handleUploadDownloadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingFile(true);
    setFormError(null);
    const fd = new FormData();
    fd.append('file', file);
    try {
      const res = await fetch('/api/admin/upload/wallpaper', {
        method: 'POST',
        headers: adminCsrf ? { 'X-CSRF-Token': adminCsrf } : {},
        body: fd,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFormError(data.error || 'อัปโหลดไฟล์วอลเปเปอร์ไม่สำเร็จ');
        return;
      }
      setNewFileKey(data.fileKey || '');
      setNewFilename(data.filename || file.name);
    } catch {
      setFormError('ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ระหว่างอัปโหลดไฟล์ได้');
    } finally {
      setUploadingFile(false);
    }
  };

  const handleCreateWallpaper = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!newName.trim()) {
      setFormError('กรุณากรอกชื่อวอลเปเปอร์');
      return;
    }
    if (!newImageUrl.trim() && !newFileKey.trim()) {
      setFormError('กรุณาอัปโหลดภาพตัวอย่าง หรือไฟล์วอลเปเปอร์อย่างน้อย 1 อย่าง');
      return;
    }

    setSavingNew(true);
    try {
      const res = await fetch('/api/admin/products', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(adminCsrf ? { 'X-CSRF-Token': adminCsrf } : {}),
        },
        body: JSON.stringify({
          name: newName.trim(),
          slug: '',
          zone: 'giveaway',
          category_id: null,
          price: 0,
          images: newImageUrl.trim() ? [newImageUrl.trim()] : [],
          description: '',
          options: [],
          stock: null,
          preorder_close_at: null,
          estimated_ship_at: null,
          download_file_key: newFileKey.trim() || null,
          download_filename: newFilename.trim() || null,
          device_tag: newDeviceTag as DeviceTag,
          allow_download: true,
          is_featured: false,
          is_active: true,
          is_demo: false,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFormError(data.error || 'เพิ่มวอลเปเปอร์ไม่สำเร็จ');
        return;
      }

      setNewName('');
      setNewDeviceTag('both');
      setNewImageUrl('');
      setNewFileKey('');
      setNewFilename('');
      setAddModalOpen(false);
      await loadWallpapers();
    } catch {
      setFormError('เชื่อมต่อเซิร์ฟเวอร์ไม่สำเร็จ กรุณาลองใหม่');
    } finally {
      setSavingNew(false);
    }
  };

  if (!allowFree) {
    return (
      <div className="container-dc pt-12 pb-20">
        <div
          className="max-w-lg mx-auto p-8 sm:p-10 rounded-[26px] text-center space-y-5"
          style={{ background: 'var(--card)', border: '1px solid var(--line)' }}
        >
          <img
            src="/art/chibi-bride-profile.webp"
            alt=""
            loading="lazy"
            className="w-24 h-24 mx-auto object-contain select-none"
          />
          <h1 className="m-0 text-[24px] sm:text-[28px] font-semibold">
            โซนโหลดฟรียังไม่เปิดให้บริการ
          </h1>
          <p className="m-0 text-[15px] leading-[1.75]" style={{ color: 'var(--muted)' }}>
            ขณะนี้ห้องหอยังไม่ได้เปิดโซนแจกไฟล์ฟรี รอติดตามอัปเดตจากเซวี่เร็ว ๆ นี้นะคะ
          </p>
          <Link to="/shop" className="btn-p">
            ไปที่ร้านค้าห้องหอ
          </Link>
        </div>
      </div>
    );
  }

  const allSets = adminWallpapers;

  return (
    <div className="container-dc pt-6 pb-16 sm:pb-24">
      <div className="flex flex-wrap items-center justify-between gap-6 mb-7">
        <div>
          <div className="font-cormorant text-[20px] sm:text-[22px]" style={{ color: 'var(--gold)' }}>
            free wallpapers
          </div>
          <h1 className="mt-1.5 mb-2.5 text-[32px] sm:text-[48px] font-semibold leading-[1.25]">
            วอลเปเปอร์ฟรี
          </h1>
          <p
            className="m-0 mb-2.5 max-w-[640px] text-[16px] sm:text-[17px] leading-[1.75]"
            style={{ color: 'var(--muted)' }}
          >
            โหลดฟรีสำหรับสาวก ตกแต่งหน้าจอให้มีเจ้าสาวผีเฝ้าอยู่ เลือกขนาดคอมหรือมือถือได้
          </p>
          <p className="m-0 text-[14px]" style={{ color: 'var(--gold)' }}>
            ใช้เป็นวอลเปเปอร์ส่วนตัวเท่านั้น ห้ามนำไปแจกจ่ายต่อหรือใช้เพื่อการค้า
          </p>
        </div>

        <img
          src="/art/chibi-bride-profile.webp"
          alt="จิบิเซวี่แจกวอลเปเปอร์ฟรี"
          loading="lazy"
          className="hidden md:block w-24 h-24 object-contain select-none dc-glow"
        />
      </div>

      {/* แถบจัดการด่วนสำหรับผู้ดูแลร้าน (เห็นเฉพาะเมื่อล็อกอินแอดมิน) */}
      {isAdmin && (
        <div
          className="mb-7 p-4 rounded-2xl flex flex-wrap items-center justify-between gap-3"
          style={{
            background: 'rgba(26, 13, 39, 0.9)',
            border: '1px dashed rgba(240, 207, 138, 0.5)',
          }}
        >
          <div className="text-sm" style={{ color: 'var(--gold)' }}>
            โหมดผู้ดูแลร้าน: คุณสามารถกด <strong>เพิ่ม</strong> หรือ <strong>ลบ</strong> วอลเปเปอร์จากหน้านี้ได้ทันที
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                setFormError(null);
                setAddModalOpen(true);
              }}
              className="btn-p !min-h-[42px] px-4 text-sm"
            >
              <Plus className="w-4 h-4" />
              <span>เพิ่มวอลเปเปอร์</span>
            </button>
            <Link to="/admin" className="btn-s !min-h-[42px] px-4 text-sm">
              <Settings className="w-4 h-4" />
              <span>ไปหน้าหลังบ้าน</span>
            </Link>
          </div>
        </div>
      )}

      {/* กริดวอลเปเปอร์ที่ผู้ดูแลร้านเพิ่มไว้ */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="h-[300px] rounded-[22px] animate-pulse"
              style={{ background: 'var(--card)', border: '1px solid var(--line)' }}
            />
          ))}
        </div>
      ) : allSets.length === 0 ? (
        <div
          className="max-w-lg mx-auto p-8 sm:p-10 rounded-[26px] text-center space-y-4"
          style={{ background: 'var(--card)', border: '1px solid var(--line)' }}
        >
          <img
            src="/art/chibi-bride-profile.webp"
            alt=""
            loading="lazy"
            className="w-20 h-20 mx-auto object-contain select-none"
          />
          <h2 className="m-0 text-[22px] font-semibold">ยังไม่มีวอลเปเปอร์ฟรีในขณะนี้</h2>
          <p className="m-0 text-[15px] leading-[1.75]" style={{ color: 'var(--muted)' }}>
            รอติดตามวอลเปเปอร์ชุดใหม่ที่เซวี่จะนำมาแจกเร็ว ๆ นี้นะคะ
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-1">
            {isAdmin && (
              <button
                type="button"
                onClick={() => {
                  setFormError(null);
                  setAddModalOpen(true);
                }}
                className="btn-p"
              >
                <Plus className="w-4 h-4" />
                <span>เพิ่มวอลเปเปอร์ชิ้นแรก</span>
              </button>
            )}
            <Link to="/shop" className={isAdmin ? 'btn-s' : 'btn-p'}>
              ไปที่ร้านค้าห้องหอ
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
          {allSets.map((w) => (
            <article
              key={w.id}
              className="group flex flex-col min-w-0 rounded-[22px] overflow-hidden"
              style={{
                background: 'var(--card)',
                border: '1px solid var(--line)',
              }}
            >
              <div className="relative aspect-[16/10] overflow-hidden flex items-center justify-center">
                <button
                  type="button"
                  onClick={() => setPreviewItem(w)}
                  aria-label={`ดูภาพตัวอย่าง ${w.name}`}
                  className="absolute inset-0 w-full h-full border-0 p-0 cursor-pointer text-left"
                  style={{
                    background:
                      'radial-gradient(260px 200px at 50% 60%, rgba(255, 95, 183, 0.4), transparent 70%), #06020b',
                  }}
                >
                  <img
                    src={w.img}
                    alt={w.alt || w.name}
                    loading="lazy"
                    className={`absolute inset-0 w-full h-full transition-transform duration-500 group-hover:scale-[1.04] ${
                      w.fit === 'contain' ? 'object-contain' : 'object-cover'
                    }`}
                  />
                </button>

                <span
                  className="pointer-events-none absolute left-3.5 top-3.5 px-3.5 py-1 rounded-full text-[13px] font-semibold"
                  style={{ background: '#9ad0ff', color: '#07182b' }}
                >
                  ฟรี
                </span>

                {isAdmin && (
                  <button
                    type="button"
                    disabled={deletingId === w.productId}
                    onClick={() => handleDeleteWallpaper(w)}
                    aria-label={`ลบ ${w.name}`}
                    className="absolute right-3 top-3 inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition-transform hover:scale-105"
                    style={{
                      background: 'rgba(180, 36, 78, 0.92)',
                      border: '1px solid rgba(255, 160, 190, 0.6)',
                      color: '#fff',
                      boxShadow: '0 4px 12px rgba(0,0,0,0.45)',
                    }}
                  >
                    {deletingId === w.productId ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Trash2 className="w-3.5 h-3.5" />
                    )}
                    <span>ลบ</span>
                  </button>
                )}
              </div>

              <div className="p-[20px_22px_24px] flex flex-col flex-1">
                <h2 className="m-0 mb-3.5 text-[18.5px] sm:text-[19px] font-semibold leading-snug">
                  {w.name}
                </h2>

                <div className="mt-auto flex flex-wrap gap-2.5">
                  {w.desktopUrl && (
                    <a
                      href={w.desktopUrl}
                      download={w.desktopFilename}
                      className="btn-b flex-1 basis-[120px] min-h-[44px] px-4 text-[15px]"
                    >
                      <DcDownloadIcon className="w-[18px] h-[18px]" />
                      <span>คอม</span>
                    </a>
                  )}

                  {w.mobileUrl && (
                    <a
                      href={w.mobileUrl}
                      download={w.mobileFilename}
                      className="btn-s flex-1 basis-[120px] min-h-[44px] px-4 text-[15px]"
                    >
                      <DcDownloadIcon className="w-[18px] h-[18px]" />
                      <span>มือถือ</span>
                    </a>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Modal เพิ่มวอลเปเปอร์ใหม่ (เฉพาะแอดมิน) */}
      {isAdmin && addModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="เพิ่มวอลเปเปอร์ฟรี"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto"
          onClick={() => !savingNew && setAddModalOpen(false)}
        >
          <form
            onSubmit={handleCreateWallpaper}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg my-auto rounded-[24px] p-5 sm:p-6 space-y-4"
            style={{
              background: '#160a22',
              border: '1.5px solid rgba(240, 207, 138, 0.5)',
              boxShadow: '0 24px 60px rgba(0, 0, 0, 0.85)',
            }}
          >
            <div className="flex items-center justify-between gap-3">
              <h2 className="m-0 text-xl font-semibold">เพิ่มวอลเปเปอร์ฟรีใหม่</h2>
              <button
                type="button"
                onClick={() => !savingNew && setAddModalOpen(false)}
                aria-label="ปิด"
                className="icon-btn"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">ชื่อวอลเปเปอร์ *</label>
              <input
                type="text"
                required
                maxLength={140}
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="เช่น วอลเปเปอร์เซวี่ชุดเจ้าสาวผี"
                className="xevie-input"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">รองรับอุปกรณ์</label>
              <select
                value={newDeviceTag}
                onChange={(e) =>
                  setNewDeviceTag(e.target.value as 'both' | 'desktop' | 'mobile')
                }
                className="xevie-input"
              >
                <option value="both">ทั้งคอมและมือถือ</option>
                <option value="desktop">เฉพาะคอม (Desktop)</option>
                <option value="mobile">เฉพาะมือถือ (Mobile)</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-sm font-medium">ภาพวอลเปเปอร์ (แสดงบนหน้าเว็บ)</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newImageUrl}
                  onChange={(e) => setNewImageUrl(e.target.value)}
                  placeholder="กดอัปโหลดภาพ หรือวางลิงก์ภาพ"
                  className="xevie-input flex-1 text-sm"
                />
                <label className="btn-s !min-h-[44px] px-4 text-sm cursor-pointer shrink-0">
                  {uploadingImage ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Upload className="w-4 h-4" />
                  )}
                  <span>อัปโหลดภาพ</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleUploadPreview}
                  />
                </label>
              </div>
              {newImageUrl && (
                <img
                  src={newImageUrl}
                  alt="ตัวอย่าง"
                  className="mt-2 h-28 w-auto rounded-xl border border-white/15 object-cover"
                />
              )}
            </div>

            <div className="space-y-1.5">
              <label className="block text-sm font-medium">
                ไฟล์ต้นฉบับสำหรับดาวน์โหลด (ไม่บังคับ · PNG/JPG/WebP/ZIP)
              </label>
              <div className="flex items-center gap-2">
                <label className="btn-b !min-h-[44px] px-4 text-sm cursor-pointer">
                  {uploadingFile ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Upload className="w-4 h-4" />
                  )}
                  <span>{newFilename ? `อัปโหลดแล้ว: ${newFilename}` : 'แนบไฟล์ต้นฉบับ'}</span>
                  <input
                    type="file"
                    accept=".png,.jpg,.jpeg,.webp,.zip,.pdf"
                    className="hidden"
                    onChange={handleUploadDownloadFile}
                  />
                </label>
              </div>
              <p className="m-0 text-xs" style={{ color: 'var(--muted)' }}>
                หากไม่ได้แนบไฟล์แยก ระบบจะให้ดาวน์โหลดจากภาพที่อัปโหลดด้านบนโดยอัตโนมัติ
              </p>
            </div>

            {formError && (
              <div
                role="alert"
                className="flex items-center gap-2 p-3 rounded-xl text-xs sm:text-sm"
                style={{
                  background: 'var(--danger-bg)',
                  border: '1px solid var(--danger-border)',
                  color: 'var(--danger-text)',
                }}
              >
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <div className="flex flex-wrap gap-2.5 pt-2">
              <button
                type="submit"
                disabled={savingNew || uploadingImage || uploadingFile}
                className="btn-p flex-1"
              >
                <Plus className="w-4 h-4" />
                <span>{savingNew ? 'กำลังบันทึก...' : 'เพิ่มลงหน้าวอลเปเปอร์ฟรี'}</span>
              </button>
              <button
                type="button"
                disabled={savingNew}
                onClick={() => setAddModalOpen(false)}
                className="btn-s px-5"
              >
                ยกเลิก
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Lightbox ขยายดูภาพวอลเปเปอร์ */}
      {previewItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={previewItem.name}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
          onClick={() => setPreviewItem(null)}
        >
          <div
            className="double-gold-outer max-w-3xl w-full"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="double-gold-inner p-4 sm:p-6 space-y-4"
              style={{ background: '#14091f' }}
            >
              <div className="flex items-center justify-between gap-3">
                <h3 className="m-0 text-[18px] sm:text-[20px] font-semibold">
                  {previewItem.name}
                </h3>
                <button
                  type="button"
                  onClick={() => setPreviewItem(null)}
                  aria-label="ปิดตัวอย่าง"
                  className="icon-btn"
                >
                  ✕
                </button>
              </div>

              <div className="rounded-2xl overflow-hidden bg-[#06020b] border border-[var(--line)] flex items-center justify-center p-2">
                <img
                  src={previewItem.desktopUrl || previewItem.img}
                  alt={previewItem.alt || previewItem.name}
                  className="max-h-[65vh] w-auto object-contain rounded-xl"
                />
              </div>

              <div className="flex flex-wrap justify-end gap-2.5">
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => handleDeleteWallpaper(previewItem)}
                    className="btn-s min-h-[44px] px-4 text-[14px] mr-auto"
                    style={{
                      borderColor: 'var(--danger-border)',
                      color: 'var(--danger-text)',
                    }}
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>ลบวอลเปเปอร์นี้</span>
                  </button>
                )}
                {previewItem.desktopUrl && (
                  <a
                    href={previewItem.desktopUrl}
                    download={previewItem.desktopFilename}
                    className="btn-b min-h-[44px] px-5 text-[15px]"
                  >
                    <DcDownloadIcon className="w-[18px] h-[18px]" />
                    <span>โหลดขนาดคอม</span>
                  </a>
                )}
                {previewItem.mobileUrl && (
                  <a
                    href={previewItem.mobileUrl}
                    download={previewItem.mobileFilename}
                    className="btn-s min-h-[44px] px-5 text-[15px]"
                  >
                    <DcDownloadIcon className="w-[18px] h-[18px]" />
                    <span>โหลดขนาดมือถือ</span>
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
