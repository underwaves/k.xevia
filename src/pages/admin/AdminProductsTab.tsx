import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Eye,
  EyeOff,
  Gift,
  Image as ImageIcon,
  Images,
  Loader2,
  Lock,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  DEFAULT_SITE_CONFIG,
  type HomeZoneCardConfig,
  type HomeZoneKey,
  type HomeZonesSectionConfig,
} from '@/config/site.config';
import {
  ZONE_LABELS,
  type Category,
  type DeviceTag,
  type Product,
  type ProductOptionGroup,
  type ProductZone,
} from '@/types';
import { ProductImage } from '@/components/ProductCard';
import { useConfirm } from '@/context/ConfirmDialogContext';
import { ART_GALLERY_ITEMS } from '@/data/artGallery';
import { uploadAdminImage } from '@/utils/uploadImage';

interface ProductFormState {
  id?: number;
  name: string;
  slug: string;
  zone: ProductZone;
  category_id: string;
  price: string;
  images: string[];
  description: string;
  options: ProductOptionGroup[];
  stock: string;
  preorder_close_at: string;
  estimated_ship_at: string;
  download_file_key: string;
  download_filename: string;
  device_tag: string;
  allow_download: boolean;
  is_featured: boolean;
  is_active: boolean;
  is_demo: boolean;
}

const EMPTY_FORM: ProductFormState = {
  name: '',
  slug: '',
  zone: 'sale',
  category_id: '',
  price: '0',
  images: [],
  description: '',
  options: [],
  stock: '10',
  preorder_close_at: '',
  estimated_ship_at: '',
  download_file_key: '',
  download_filename: '',
  device_tag: '',
  allow_download: false,
  is_featured: false,
  is_active: true,
  is_demo: false,
};

export function AdminProductsTab({
  csrfToken,
  onStoreChanged,
}: {
  csrfToken: string;
  onStoreChanged: () => void;
}) {
  const confirm = useConfirm();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [zoneFilter, setZoneFilter] = useState<'all' | ProductZone>('all');
  const [homeZones, setHomeZones] = useState<HomeZonesSectionConfig>(
    structuredClone(DEFAULT_SITE_CONFIG.homeZones)
  );
  const [enableFreeWallpapers, setEnableFreeWallpapers] = useState<boolean>(true);
  const [uploadingZoneSlot, setUploadingZoneSlot] = useState<string | null>(null);
  const [zoneArtPickerKey, setZoneArtPickerKey] = useState<HomeZoneKey | null>(null);
  const [savingZones, setSavingZones] = useState(false);
  const [zoneStatus, setZoneStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<ProductFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [showArtPicker, setShowArtPicker] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadAll = async () => {
    setLoading(true);
    const [pRes, cRes, sRes] = await Promise.all([
      fetch('/api/admin/products'),
      fetch('/api/admin/categories'),
      fetch('/api/admin/settings'),
    ]);
    if (pRes.ok) {
      const d = await pRes.json();
      setProducts(d.products || []);
    }
    if (cRes.ok) {
      const d = await cRes.json();
      setCategories(d.categories || []);
    }
    if (sRes.ok) {
      const sd = await sRes.json().catch(() => ({}));
      if (sd.config) {
        setEnableFreeWallpapers(Boolean(sd.config.features?.enableFreeWallpapers ?? true));
        setHomeZones({
          ...DEFAULT_SITE_CONFIG.homeZones,
          ...(sd.config.homeZones || {}),
          cards: DEFAULT_SITE_CONFIG.homeZones.cards.map((defCard) => {
            const found = Array.isArray(sd.config.homeZones?.cards)
              ? sd.config.homeZones.cards.find((c: HomeZoneCardConfig) => c.key === defCard.key)
              : null;
            return found ? { ...defCard, ...found } : structuredClone(defCard);
          }),
          trackBanner: {
            ...DEFAULT_SITE_CONFIG.homeZones.trackBanner,
            ...(sd.config.homeZones?.trackBanner || {}),
          },
        });
      }
    }
    setLoading(false);
  };

  useEffect(() => {
    loadAll();
  }, []);

  const persistZonesToServer = async (
    nextZones: HomeZonesSectionConfig,
    nextEnableFree: boolean,
    customOkMsg?: string
  ) => {
    setSavingZones(true);
    setZoneStatus(null);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-Token': csrfToken,
        },
        body: JSON.stringify({
          config: {
            homeZones: nextZones,
            features: { enableFreeWallpapers: nextEnableFree },
          },
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.config) {
        if (data.config.homeZones) setHomeZones(data.config.homeZones);
        setEnableFreeWallpapers(Boolean(data.config.features?.enableFreeWallpapers));
        onStoreChanged();
        setZoneStatus({
          type: 'ok',
          text: customOkMsg || 'บันทึกการตั้งค่าและภาพแนะนำหน้าโซนเรียบร้อยแล้ว!',
        });
      } else {
        setZoneStatus({ type: 'err', text: data.error || 'บันทึกภาพหน้าโซนไม่สำเร็จ' });
      }
    } catch {
      setZoneStatus({ type: 'err', text: 'เชื่อมต่อเซิร์ฟเวอร์ไม่สำเร็จ' });
    } finally {
      setSavingZones(false);
    }
  };

  const handleZoneMediaUpload = async (
    slotId: string,
    e: React.ChangeEvent<HTMLInputElement>,
    applyPatch: (cur: HomeZonesSectionConfig, url: string) => HomeZonesSectionConfig,
    okText: string
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingZoneSlot(slotId);
    setZoneStatus(null);
    const up = await uploadAdminImage(file, csrfToken);
    setUploadingZoneSlot(null);
    if (!up.ok) {
      setZoneStatus({ type: 'err', text: up.error });
      return;
    }
    const nextZones = applyPatch(homeZones, up.url);
    setHomeZones(nextZones);
    await persistZonesToServer(nextZones, enableFreeWallpapers, okText);
  };

  const updateZoneCardLocal = (key: HomeZoneKey, patch: Partial<HomeZoneCardConfig>) => {
    setHomeZones((prev) => ({
      ...prev,
      cards: prev.cards.map((c) => (c.key === key ? { ...c, ...patch } : c)),
    }));
  };

  const openCreate = (presetZone: ProductZone = 'sale') => {
    setForm({
      ...EMPTY_FORM,
      zone: presetZone,
      allow_download: presetZone === 'giveaway',
      category_id: categories[0] ? String(categories[0].id) : '',
    });
    setError(null);
    setModalOpen(true);
  };

  const openEdit = (p: Product) => {
    setForm({
      id: p.id,
      name: p.name,
      slug: p.slug,
      zone: p.zone,
      category_id: p.category_id ? String(p.category_id) : '',
      price: String(p.price),
      images: p.images || [],
      description: p.description || '',
      options: p.options || [],
      stock: p.stock === null ? '' : String(p.stock),
      preorder_close_at: p.preorder_close_at ? p.preorder_close_at.slice(0, 16) : '',
      estimated_ship_at: p.estimated_ship_at || '',
      download_file_key: p.download_file_key || '',
      download_filename: p.download_filename || '',
      device_tag: p.device_tag || '',
      allow_download: Boolean(p.allow_download),
      is_featured: p.is_featured,
      is_active: p.is_active,
      is_demo: p.is_demo,
    });
    setError(null);
    setModalOpen(true);
  };

  const handleUploadImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploading(true);
    setError(null);
    const res = await uploadAdminImage(file, csrfToken);
    setUploading(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setForm((prev) => ({
      ...prev,
      images: [...prev.images.filter((i) => !i.startsWith('placeholder:')), res.url],
    }));
  };

  const handleUploadWallpaper = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    const fd = new FormData();
    fd.append('file', file);
    try {
      const res = await fetch('/api/admin/upload/wallpaper', {
        method: 'POST',
        headers: { 'X-CSRF-Token': csrfToken },
        body: fd,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'อัปโหลดไฟล์ Wallpaper ไม่สำเร็จ');
        return;
      }
      setForm((prev) => ({
        ...prev,
        download_file_key: data.fileKey,
        download_filename: data.filename,
      }));
    } catch {
      setError('เกิดข้อผิดพลาดในการเชื่อมต่อระหว่างอัปโหลดไฟล์');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);

    const payload = {
      name: form.name,
      slug: form.slug,
      zone: form.zone,
      category_id: form.category_id ? Number(form.category_id) : null,
      price: form.zone === 'giveaway' ? 0 : Number(form.price) || 0,
      images: form.images,
      description: form.description,
      options: form.options
        .filter((g) => g.name.trim() && g.choices.length > 0)
        .map((g) => ({
          name: g.name.trim(),
          required: g.required,
          choices: g.choices.map((c) => c.trim()).filter(Boolean),
        })),
      stock: form.zone === 'sale' ? Number(form.stock || 0) : null,
      preorder_close_at: form.preorder_close_at || null,
      estimated_ship_at: form.estimated_ship_at || null,
      download_file_key: form.download_file_key || null,
      download_filename: form.download_filename || null,
      device_tag: (form.device_tag || null) as DeviceTag,
      allow_download: form.allow_download,
      is_featured: form.is_featured,
      is_active: form.is_active,
      is_demo: form.is_demo,
    };

    const url = form.id ? `/api/admin/products/${form.id}` : '/api/admin/products';
    const method = form.id ? 'PUT' : 'POST';

    const res = await fetch(url, {
      method,
      headers: {
        'Content-Type': 'application/json',
        'X-CSRF-Token': csrfToken,
      },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    setSaving(false);

    if (!res.ok) {
      setError(data.error || 'บันทึกสินค้าไม่สำเร็จ');
      return;
    }
    setModalOpen(false);
    await loadAll();
    onStoreChanged();
  };

  const handleDelete = async (p: Product) => {
    const ok = await confirm({
      title: 'ยืนยันการลบสินค้า',
      message: `ต้องการลบสินค้า "${p.name}" ออกจากหน้าร้านใช่หรือไม่?`,
      confirmText: 'ลบสินค้า',
    });
    if (!ok) return;
    await fetch(`/api/admin/products/${p.id}`, {
      method: 'DELETE',
      headers: { 'X-CSRF-Token': csrfToken },
    });
    await loadAll();
    onStoreChanged();
  };

  const handleToggleDownloadPermission = async (p: Product) => {
    const nextVal = !p.allow_download;
    setProducts((prev) =>
      prev.map((it) => (it.id === p.id ? { ...it, allow_download: nextVal } : it))
    );
    await fetch(`/api/admin/products/${p.id}/download-permission`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRF-Token': csrfToken,
      },
      body: JSON.stringify({ allow_download: nextVal }),
    });
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategoryName.trim()) return;
    const res = await fetch('/api/admin/categories', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRF-Token': csrfToken,
      },
      body: JSON.stringify({ name: newCategoryName.trim() }),
    });
    if (res.ok) {
      setNewCategoryName('');
      await loadAll();
      onStoreChanged();
    }
  };

  const handleDeleteCategory = async (cat: Category) => {
    const ok = await confirm({
      title: 'ยืนยันการลบประเภทสินค้า',
      message: `ต้องการลบประเภทสินค้า "${cat.name}" ใช่หรือไม่?`,
      confirmText: 'ลบประเภท',
    });
    if (!ok) return;
    await fetch(`/api/admin/categories/${cat.id}`, {
      method: 'DELETE',
      headers: { 'X-CSRF-Token': csrfToken },
    });
    await loadAll();
    onStoreChanged();
  };

  const filteredProducts =
    zoneFilter === 'all' ? products : products.filter((p) => p.zone === zoneFilter);
  const countByZone = {
    preorder: products.filter((p) => p.zone === 'preorder').length,
    sale: products.filter((p) => p.zone === 'sale').length,
    giveaway: products.filter((p) => p.zone === 'giveaway').length,
  };

  return (
    <div className="space-y-6">
      {/* ==================== 1. ภาพแนะนำหน้าโซนบนหน้าแรก (พรีออเดอร์ / แจกฟรี / พร้อมส่ง) ==================== */}
      <section className="xevie-card p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg sm:text-xl font-medium m-0">
              ภาพแนะนำหน้าโซนบนหน้าแรก (พรีออเดอร์ · แจกฟรี · พร้อมส่ง)
            </h2>
            <p className="text-xs mt-1 m-0 leading-relaxed" style={{ color: 'var(--text-muted)' }}>
              อัปโหลดรูปปกใหม่หรือเลือกจากคลังภาพแล้วระบบจะ<strong>บันทึกขึ้นหน้าแรกทันทีอัตโนมัติ</strong>{' '}
              พร้อมสวิตช์เปิด-ปิดแต่ละโซน
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                const def = structuredClone(DEFAULT_SITE_CONFIG.homeZones);
                setHomeZones(def);
                setEnableFreeWallpapers(true);
                persistZonesToServer(def, true, 'คืนค่ารูปและข้อความหน้าโซนเริ่มต้นเรียบร้อยแล้ว');
              }}
              className="btn-ghost text-xs px-3 min-h-[38px]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>คืนค่าเริ่มต้น</span>
            </button>
            <button
              type="button"
              disabled={savingZones}
              onClick={() => persistZonesToServer(homeZones, enableFreeWallpapers)}
              className="btn-primary text-xs px-4 min-h-[38px]"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{savingZones ? 'กำลังบันทึก...' : 'บันทึกข้อความหน้าโซน'}</span>
            </button>
          </div>
        </div>

        {zoneStatus && (
          <div
            role="status"
            className="p-3 rounded-xl border text-xs sm:text-sm flex items-center justify-between gap-3"
            style={{
              backgroundColor:
                zoneStatus.type === 'ok' ? 'var(--success-bg)' : 'var(--danger-bg)',
              borderColor:
                zoneStatus.type === 'ok' ? 'var(--success-border)' : 'var(--danger-border)',
              color: zoneStatus.type === 'ok' ? 'var(--success-text)' : 'var(--danger-text)',
            }}
          >
            <span className="flex items-center gap-2">
              {zoneStatus.type === 'ok' && <CheckCircle2 className="w-4 h-4 shrink-0" />}
              <span>{zoneStatus.text}</span>
            </span>
            <button
              type="button"
              onClick={() => setZoneStatus(null)}
              className="opacity-75 hover:opacity-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {homeZones.cards.map((card) => {
            const isGiveawayCard = card.key === 'wallpapers';
            const isVisible = isGiveawayCard
              ? enableFreeWallpapers && card.enabled !== false
              : card.enabled !== false;
            const accentBorder =
              card.key === 'preorder'
                ? 'rgba(255, 111, 192, 0.6)'
                : card.key === 'ready'
                  ? 'rgba(240, 207, 138, 0.6)'
                  : 'rgba(154, 208, 255, 0.6)';

            return (
              <div
                key={card.key}
                className="rounded-2xl border p-4 space-y-3 flex flex-col"
                style={{
                  backgroundColor: 'rgba(14, 7, 23, 0.78)',
                  borderColor: isVisible ? accentBorder : 'rgba(255, 255, 255, 0.12)',
                  opacity: isVisible ? 1 : 0.65,
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[var(--gold)]">
                    {card.key === 'preorder'
                      ? 'โซนพรีออเดอร์'
                      : card.key === 'wallpapers'
                        ? 'โซนแจกฟรี / วอลเปเปอร์'
                        : 'โซนพร้อมส่ง'}
                  </span>
                  <label className="inline-flex items-center gap-1.5 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isVisible}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        const nextCards = homeZones.cards.map((c) =>
                          c.key === card.key ? { ...c, enabled: checked } : c
                        );
                        const nextZones = { ...homeZones, cards: nextCards };
                        const nextFree = isGiveawayCard ? checked : enableFreeWallpapers;
                        setHomeZones(nextZones);
                        setEnableFreeWallpapers(nextFree);
                        persistZonesToServer(
                          nextZones,
                          nextFree,
                          checked
                            ? `เปิดแสดงการ์ด "${card.title}" บนหน้าแรกแล้ว`
                            : `ซ่อนการ์ด "${card.title}" ชั่วคราวแล้ว`
                        );
                      }}
                    />
                    <span>{isVisible ? 'แสดงอยู่' : 'ซ่อนอยู่'}</span>
                  </label>
                </div>

                {/* พรีวิวภาพแนะนำหน้าโซน */}
                <div className="relative aspect-[16/10] w-full rounded-xl overflow-hidden border border-white/15 bg-[#0a0412]">
                  {/\.(mp4|webm|mov)(\?.*)?$/i.test(card.previewImageUrl) ? (
                    <video
                      src={card.previewImageUrl}
                      autoPlay
                      loop
                      muted
                      playsInline
                      className={`w-full h-full ${
                        card.previewFit === 'contain' ? 'object-contain p-2' : 'object-cover'
                      }`}
                    />
                  ) : (
                    <img
                      src={card.previewImageUrl}
                      alt={card.title}
                      className={`w-full h-full ${
                        card.previewFit === 'contain' ? 'object-contain p-2' : 'object-cover'
                      }`}
                    />
                  )}
                  {card.iconUrl && (
                    <span className="absolute left-2.5 top-2.5 w-9 h-9 rounded-full bg-black/80 border border-white/25 p-1.5 flex items-center justify-center">
                      <img src={card.iconUrl} alt="" className="w-full h-full object-contain" />
                    </span>
                  )}
                </div>

                {/* ปุ่มเปลี่ยนภาพแนะนำหน้าโซน */}
                <div className="flex flex-wrap gap-2">
                  <label className="btn-secondary text-xs px-3 min-h-[38px] cursor-pointer inline-flex items-center gap-1.5 flex-1 justify-center">
                    {uploadingZoneSlot === `preview-${card.key}` ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Upload className="w-3.5 h-3.5" />
                    )}
                    <span>เปลี่ยนภาพปกโซน</span>
                    <input
                      type="file"
                      accept="image/*,video/mp4,video/webm,video/quicktime,.mov"
                      disabled={Boolean(uploadingZoneSlot)}
                      onChange={(e) =>
                        handleZoneMediaUpload(
                          `preview-${card.key}`,
                          e,
                          (cur, url) => ({
                            ...cur,
                            cards: cur.cards.map((c) =>
                              c.key === card.key ? { ...c, previewImageUrl: url } : c
                            ),
                          }),
                          `เปลี่ยนภาพแนะนำโซน "${card.title}" เรียบร้อยแล้ว!`
                        )
                      }
                      className="sr-only"
                    />
                  </label>

                  <button
                    type="button"
                    onClick={() =>
                      setZoneArtPickerKey((cur) => (cur === card.key ? null : card.key))
                    }
                    className="btn-ghost text-xs px-2.5 min-h-[38px]"
                    title="เลือกจากคลัง Art เซวี่"
                  >
                    <Images className="w-3.5 h-3.5" />
                    <span>คลัง Art</span>
                  </button>

                  <label
                    className="btn-ghost text-xs px-2.5 min-h-[38px] cursor-pointer"
                    title="เปลี่ยนไอคอนกลมมุมซ้ายบน"
                  >
                    {uploadingZoneSlot === `icon-${card.key}` ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <ImageIcon className="w-3.5 h-3.5" />
                    )}
                    <span>ไอคอน</span>
                    <input
                      type="file"
                      accept="image/*"
                      disabled={Boolean(uploadingZoneSlot)}
                      onChange={(e) =>
                        handleZoneMediaUpload(
                          `icon-${card.key}`,
                          e,
                          (cur, url) => ({
                            ...cur,
                            cards: cur.cards.map((c) =>
                              c.key === card.key ? { ...c, iconUrl: url } : c
                            ),
                          }),
                          `เปลี่ยนไอคอนมุมของโซน "${card.title}" เรียบร้อยแล้ว!`
                        )
                      }
                      className="sr-only"
                    />
                  </label>
                </div>

                {zoneArtPickerKey === card.key && (
                  <div className="p-2 rounded-xl border border-white/15 bg-black/70 grid grid-cols-4 gap-1.5 max-h-40 overflow-y-auto">
                    {ART_GALLERY_ITEMS.map((art) => (
                      <button
                        key={art.id}
                        type="button"
                        title={art.title}
                        onClick={() => {
                          const nextZones: HomeZonesSectionConfig = {
                            ...homeZones,
                            cards: homeZones.cards.map((c) =>
                              c.key === card.key ? { ...c, previewImageUrl: art.src } : c
                            ),
                          };
                          setHomeZones(nextZones);
                          setZoneArtPickerKey(null);
                          persistZonesToServer(
                            nextZones,
                            enableFreeWallpapers,
                            `เปลี่ยนภาพแนะนำโซน "${card.title}" เรียบร้อยแล้ว!`
                          );
                        }}
                        className="aspect-square rounded-lg overflow-hidden border border-white/15 hover:border-[var(--pink)] cursor-pointer"
                      >
                        <img src={art.src} alt={art.title} className="w-full h-full object-cover" />
                      </button>
                    ))}
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] mb-1" style={{ color: 'var(--text-muted)' }}>
                      การจัดวางภาพปก
                    </label>
                    <select
                      value={card.previewFit}
                      onChange={(e) => {
                        const fit = e.target.value as 'cover' | 'contain';
                        const nextZones: HomeZonesSectionConfig = {
                          ...homeZones,
                          cards: homeZones.cards.map((c) =>
                            c.key === card.key ? { ...c, previewFit: fit } : c
                          ),
                        };
                        setHomeZones(nextZones);
                        persistZonesToServer(nextZones, enableFreeWallpapers);
                      }}
                      className="xevie-input text-xs py-1.5"
                    >
                      <option value="cover">เต็มกรอบ (Cover)</option>
                      <option value="contain">เต็มตัว (Contain)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] mb-1" style={{ color: 'var(--text-muted)' }}>
                      คลิกแล้วพาไปหน้า
                    </label>
                    <select
                      value={
                        card.targetUrl ||
                        (card.key === 'preorder'
                          ? '/shop?zone=preorder'
                          : card.key === 'ready'
                            ? '/shop?zone=sale'
                            : '/shop?zone=giveaway')
                      }
                      onChange={(e) =>
                        updateZoneCardLocal(card.key, { targetUrl: e.target.value })
                      }
                      className="xevie-input text-xs py-1.5"
                    >
                      <option value="/shop?zone=preorder">สินค้า: พรีออเดอร์</option>
                      <option value="/shop?zone=sale">สินค้า: พร้อมส่ง</option>
                      <option value="/shop?zone=giveaway">สินค้า: โซนแจกฟรี</option>
                      <option value="/wallpapers">หน้าคลังวอลเปเปอร์ฟรี</option>
                      <option value="/gacha">หน้าสุ่มกาชา</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium mb-1">ชื่อโซน</label>
                  <input
                    type="text"
                    value={card.title}
                    onChange={(e) => updateZoneCardLocal(card.key, { title: e.target.value })}
                    className="xevie-input text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">คำอธิบายสั้นใต้ชื่อโซน</label>
                  <input
                    type="text"
                    value={card.description}
                    onChange={(e) =>
                      updateZoneCardLocal(card.key, {
                        description: e.target.value,
                        descriptionMobile: e.target.value,
                      })
                    }
                    className="xevie-input text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">ข้อความปุ่มลิงก์ด้านล่าง</label>
                  <input
                    type="text"
                    value={card.ctaText}
                    onChange={(e) => updateZoneCardLocal(card.key, { ctaText: e.target.value })}
                    className="xevie-input text-xs"
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* จัดการประเภทสินค้า */}
      <div className="xevie-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-medium">ประเภทสินค้า</h2>
          <form onSubmit={handleAddCategory} className="flex flex-wrap gap-2 w-full sm:w-auto">
            <input
              type="text"
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              placeholder="เพิ่มประเภทใหม่ เช่น โปสการ์ด"
              className="xevie-input flex-1 sm:w-56 text-sm"
            />
            <button type="submit" className="btn-secondary text-sm shrink-0">
              <Plus className="w-4 h-4" /> เพิ่มประเภท
            </button>
          </form>
        </div>

        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => (
            <span
              key={cat.id}
              className="inline-flex items-center gap-2 pl-3.5 pr-2 py-1 rounded-full border text-sm min-h-[40px]"
              style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface-alt)' }}
            >
              <span>{cat.name}</span>
              <button
                type="button"
                onClick={() => handleDeleteCategory(cat)}
                aria-label={`ลบประเภท ${cat.name}`}
                className="w-7 h-7 rounded-full inline-flex items-center justify-center cursor-pointer opacity-70 hover:opacity-100"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </span>
          ))}
        </div>
      </div>

      {/* หัวรายการสินค้า + ตัวกรองโซน + ปุ่มเพิ่มของแจกฟรี */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-medium">รายการสินค้าทั้งหมด ({filteredProducts.length})</h2>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => openCreate('giveaway')}
              className="btn-blue text-sm"
            >
              <Gift className="w-4 h-4" /> เพิ่มของโซนแจกฟรี
            </button>
            <button type="button" onClick={() => openCreate('sale')} className="btn-primary text-sm">
              <Plus className="w-4 h-4" /> เพิ่มสินค้าใหม่
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {(
            [
              ['all', `ทั้งหมด (${products.length})`],
              ['preorder', `พรีออเดอร์ (${countByZone.preorder})`],
              ['sale', `พร้อมส่ง (${countByZone.sale})`],
              ['giveaway', `แจกฟรี (${countByZone.giveaway})`],
            ] as const
          ).map(([zKey, zLabel]) => (
            <button
              key={zKey}
              type="button"
              onClick={() => setZoneFilter(zKey)}
              className={`dc-chip text-sm px-4 min-h-[40px] ${
                zoneFilter === zKey ? 'is-active' : ''
              }`}
            >
              {zLabel}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="xevie-card p-10 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
          กำลังโหลด...
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="xevie-card p-8 text-center space-y-3">
          <p className="m-0 text-sm" style={{ color: 'var(--text-muted)' }}>
            ยังไม่มีรายการในโซนนี้ กดปุ่มด้านบนเพื่อเพิ่มรายการใหม่ได้ทันที
          </p>
          {zoneFilter === 'giveaway' && (
            <button
              type="button"
              onClick={() => openCreate('giveaway')}
              className="btn-blue text-sm mx-auto"
            >
              <Gift className="w-4 h-4" /> เพิ่มของแจกฟรีชิ้นแรก
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredProducts.map((p) => (
            <article key={p.id} className="xevie-card p-4 sm:p-5 flex gap-4">
              <div
                className="w-20 aspect-[4/5] rounded-xl overflow-hidden border shrink-0"
                style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface-alt)' }}
              >
                <ProductImage src={p.images[0]} alt={p.name} className="w-full h-full object-cover" />
              </div>

              <div className="flex-1 min-w-0 space-y-1.5">
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  <span className={`xevie-chip zone-chip-${p.zone}`}>{ZONE_LABELS[p.zone]}</span>
                  <span style={{ color: 'var(--text-muted)' }}>{p.category_name}</span>
                  {p.is_featured && (
                    <span className="inline-flex items-center gap-0.5 font-semibold" style={{ color: 'var(--gold-text)' }}>
                      <Star className="w-3 h-3" /> แนะนำ
                    </span>
                  )}
                  {!p.is_active && (
                    <span className="inline-flex items-center gap-0.5" style={{ color: 'var(--danger-text)' }}>
                      <EyeOff className="w-3 h-3" /> ซ่อนอยู่
                    </span>
                  )}
                  {p.is_demo && (
                    <span
                      className="xevie-chip"
                      style={{
                        backgroundColor: 'var(--gold-soft)',
                        borderColor: 'var(--hairline-gold)',
                        color: 'var(--gold-text)',
                      }}
                    >
                      ตัวอย่าง
                    </span>
                  )}
                  <span
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[11px] font-medium"
                    style={
                      p.allow_download
                        ? {
                            backgroundColor: 'rgba(154, 208, 255, 0.14)',
                            borderColor: 'rgba(154, 208, 255, 0.45)',
                            color: 'var(--blue)',
                          }
                        : {
                            backgroundColor: 'rgba(255, 255, 255, 0.04)',
                            borderColor: 'rgba(255, 255, 255, 0.12)',
                            color: 'var(--text-muted)',
                          }
                    }
                  >
                    {p.allow_download ? (
                      <>
                        <Download className="w-3 h-3" /> เปิดให้โหลดภาพ
                      </>
                    ) : (
                      <>
                        <Lock className="w-3 h-3" /> ปิดโหลดภาพ
                      </>
                    )}
                  </span>
                </div>

                <h3 className="font-medium text-base leading-snug">{p.name}</h3>

                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  {p.zone === 'giveaway'
                    ? p.download_file_key
                      ? `มีไฟล์แล้ว (${p.download_filename || 'Wallpaper'})`
                      : 'ยังไม่อัปโหลดไฟล์ Wallpaper'
                    : p.zone === 'sale'
                      ? `฿${p.price.toLocaleString('th-TH')} · คงเหลือ ${p.stock ?? 0} ชิ้น`
                      : `฿${p.price.toLocaleString('th-TH')} · ปิดรับ ${p.preorder_close_at || 'ยังไม่ระบุ'}`}
                </p>

                <div className="flex flex-wrap gap-2 pt-1">
                  <button type="button" onClick={() => openEdit(p)} className="btn-ghost text-xs px-3.5">
                    <Pencil className="w-3.5 h-3.5" /> แก้ไข
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleDownloadPermission(p)}
                    className="btn-ghost text-xs px-3.5"
                    style={{ color: p.allow_download ? 'var(--blue)' : 'var(--text-muted)' }}
                    title="สลับสิทธิ์ให้บุคคลภายนอกกดดาวน์โหลดภาพนี้ได้หรือไม่"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{p.allow_download ? 'ปิดโหลดภาพ' : 'เปิดให้โหลดภาพ'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(p)}
                    className="btn-ghost text-xs px-3.5"
                    style={{ color: 'var(--danger-text)' }}
                  >
                    <Trash2 className="w-3.5 h-3.5" /> ลบ
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Modal เพิ่ม/แก้ไขสินค้า */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-md"
          style={{ backgroundColor: 'color-mix(in srgb, var(--bg-deep) 82%, transparent)' }}
          onClick={() => setModalOpen(false)}
        >
          <form
            onSubmit={handleSave}
            className="xevie-card max-w-2xl w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-medium">{form.id ? 'แก้ไขสินค้า' : 'เพิ่มสินค้าใหม่'}</h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="ปิด"
                className="btn-icon shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-sm font-medium mb-1">ชื่อสินค้า *</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="xevie-input"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Slug (URL ว่างไว้สร้างอัตโนมัติ)</label>
                <input
                  type="text"
                  value={form.slug}
                  onChange={(e) => setForm({ ...form, slug: e.target.value })}
                  placeholder="xevie-standee-01"
                  className="xevie-input"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div>
                <label className="block text-sm font-medium mb-1">โซน *</label>
                <select
                  value={form.zone}
                  onChange={(e) => {
                    const nextZone = e.target.value as ProductZone;
                    setForm({
                      ...form,
                      zone: nextZone,
                      allow_download: nextZone === 'giveaway' ? true : form.allow_download,
                    });
                  }}
                  className="xevie-input"
                >
                  <option value="preorder">พรีออเดอร์</option>
                  <option value="giveaway">แจกฟรี</option>
                  <option value="sale">พร้อมส่ง</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">ประเภทสินค้า</label>
                <select
                  value={form.category_id}
                  onChange={(e) => setForm({ ...form, category_id: e.target.value })}
                  className="xevie-input"
                >
                  <option value="">ไม่ระบุ</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              {form.zone !== 'giveaway' && (
                <div>
                  <label className="block text-sm font-medium mb-1">ราคา (บาท)</label>
                  <input
                    type="number"
                    min={0}
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    className="xevie-input"
                  />
                </div>
              )}
            </div>

            {form.zone === 'sale' && (
              <div>
                <label className="block text-sm font-medium mb-1">จำนวนคงเหลือในสต็อก</label>
                <input
                  type="number"
                  min={0}
                  value={form.stock}
                  onChange={(e) => setForm({ ...form, stock: e.target.value })}
                  className="xevie-input w-40"
                />
              </div>
            )}

            {form.zone === 'preorder' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-sm font-medium mb-1">วันเวลาปิดรับพรีออเดอร์</label>
                  <input
                    type="datetime-local"
                    value={form.preorder_close_at}
                    onChange={(e) => setForm({ ...form, preorder_close_at: e.target.value })}
                    className="xevie-input"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">กำหนดจัดส่งโดยประมาณ</label>
                  <input
                    type="text"
                    value={form.estimated_ship_at}
                    onChange={(e) => setForm({ ...form, estimated_ship_at: e.target.value })}
                    placeholder="เช่น ปลายเดือนธันวาคม 2569"
                    className="xevie-input"
                  />
                </div>
              </div>
            )}

            {form.zone === 'giveaway' && (
              <div
                className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 p-4 rounded-2xl border"
                style={{ borderColor: 'var(--border)', backgroundColor: 'var(--blue-soft)' }}
              >
                <div>
                  <label className="block text-sm font-medium mb-1">ป้ายอุปกรณ์</label>
                  <select
                    value={form.device_tag}
                    onChange={(e) => setForm({ ...form, device_tag: e.target.value })}
                    className="xevie-input"
                  >
                    <option value="">ไม่ระบุ</option>
                    <option value="mobile">มือถือ</option>
                    <option value="desktop">คอมพิวเตอร์</option>
                    <option value="both">มือถือและคอมพิวเตอร์</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">อัปโหลดไฟล์ Wallpaper</label>
                  <label className="btn-secondary text-xs w-full cursor-pointer">
                    <Upload className="w-4 h-4" />
                    <span className="truncate">
                      {uploading ? 'กำลังอัปโหลด...' : form.download_filename || 'เลือกไฟล์ PNG/JPG/ZIP'}
                    </span>
                    <input type="file" onChange={handleUploadWallpaper} className="sr-only" />
                  </label>
                </div>
              </div>
            )}

            {/* รูปสินค้า */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-sm font-medium">รูปสินค้า (อัตราส่วนแนะนำ 4:5)</label>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setShowArtPicker((v) => !v)}
                    className="btn-ghost text-xs px-3.5"
                  >
                    <Images className="w-3.5 h-3.5" />
                    <span>{showArtPicker ? 'ซ่อนคลัง Art' : 'เลือกจากคลัง Art เซวี่'}</span>
                  </button>
                  <label className="btn-secondary text-xs px-3.5 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploading ? 'กำลังอัปโหลด...' : 'อัปโหลดรูปภาพ'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      onChange={handleUploadImage}
                      className="sr-only"
                    />
                  </label>
                </div>
              </div>

              {showArtPicker && (
                <div
                  className="p-3 rounded-2xl border grid grid-cols-4 sm:grid-cols-6 gap-2 max-h-48 overflow-y-auto"
                  style={{ backgroundColor: 'var(--surface-alt)', borderColor: 'var(--border)' }}
                >
                  {ART_GALLERY_ITEMS.map((art) => (
                    <button
                      key={art.id}
                      type="button"
                      title={art.title}
                      onClick={() => {
                        setForm((prev) => ({
                          ...prev,
                          images: [
                            ...prev.images.filter((i) => !i.startsWith('placeholder:')),
                            art.src,
                          ],
                        }));
                        setShowArtPicker(false);
                      }}
                      className="aspect-square rounded-xl overflow-hidden border cursor-pointer"
                      style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
                    >
                      <img src={art.src} alt={art.title} loading="lazy" className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              )}

              {form.images.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {form.images.map((img, idx) => (
                    <div
                      key={idx}
                      className="relative w-16 h-20 rounded-xl overflow-hidden border"
                      style={{ borderColor: 'var(--border)' }}
                    >
                      <ProductImage src={img} alt={`รูป ${idx + 1}`} className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            images: prev.images.filter((_, i) => i !== idx),
                          }))
                        }
                        aria-label="ลบรูป"
                        className="absolute top-0.5 right-0.5 w-6 h-6 rounded-full flex items-center justify-center cursor-pointer"
                        style={{ backgroundColor: 'var(--text)', color: 'var(--bg)' }}
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">คำอธิบายสินค้า</label>
              <textarea
                rows={3}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="xevie-input py-2.5"
              />
            </div>

            {/* ตัวเลือกสินค้า */}
            {form.zone !== 'giveaway' && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-sm font-medium">ตัวเลือกสินค้า (เช่น ลาย / ขนาด)</label>
                  <button
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        options: [...prev.options, { name: '', required: true, choices: [''] }],
                      }))
                    }
                    className="btn-ghost text-xs px-3.5"
                  >
                    <Plus className="w-3.5 h-3.5" /> เพิ่มกลุ่มตัวเลือก
                  </button>
                </div>

                {form.options.map((grp, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 rounded-2xl border space-y-2"
                    style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface-alt)' }}
                  >
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={grp.name}
                        onChange={(e) => {
                          const next = [...form.options];
                          next[idx] = { ...grp, name: e.target.value };
                          setForm({ ...form, options: next });
                        }}
                        placeholder="ชื่อตัวเลือก เช่น ขนาด"
                        className="xevie-input text-sm"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setForm({
                            ...form,
                            options: form.options.filter((_, i) => i !== idx),
                          })
                        }
                        className="btn-ghost px-3"
                        aria-label="ลบกลุ่มตัวเลือก"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    <input
                      type="text"
                      value={grp.choices.join(', ')}
                      onChange={(e) => {
                        const next = [...form.options];
                        next[idx] = {
                          ...grp,
                          choices: e.target.value.split(',').map((s) => s.trimStart()),
                        };
                        setForm({ ...form, options: next });
                      }}
                      placeholder="ใส่ค่าคั่นด้วยเครื่องหมายจุลภาค เช่น ลาย A, ลาย B"
                      className="xevie-input text-sm"
                    />
                  </div>
                ))}
              </div>
            )}

            {/* สวิตช์อนุญาตให้บุคคลภายนอกดาวน์โหลดภาพ (เปิดได้เฉพาะรูปที่อนุญาต) */}
            <label
              className="p-3.5 rounded-2xl border flex items-center justify-between gap-3 cursor-pointer transition-colors"
              style={
                form.allow_download
                  ? {
                      borderColor: 'rgba(154, 208, 255, 0.65)',
                      backgroundColor: 'rgba(154, 208, 255, 0.11)',
                    }
                  : {
                      borderColor: 'var(--border)',
                      backgroundColor: 'rgba(16, 6, 26, 0.65)',
                    }
              }
            >
              <span className="min-w-0 space-y-0.5">
                <span className="text-sm font-medium flex items-center gap-2">
                  <Download
                    className="w-4 h-4 shrink-0"
                    style={{ color: form.allow_download ? 'var(--blue)' : 'var(--text-muted)' }}
                  />
                  <span>อนุญาตให้บุคคลภายนอกกดดาวน์โหลดภาพนี้ได้</span>
                </span>
                <span className="block text-xs" style={{ color: 'var(--text-muted)' }}>
                  {form.allow_download
                    ? 'เปิดอยู่ — ผู้ชมหน้าเว็บจะเห็นปุ่มกดดาวน์โหลดรูปภาพ/ไฟล์ของรายการนี้'
                    : 'ปิดอยู่ — ซ่อนปุ่มดาวน์โหลดสำหรับบุคคลภายนอก (แสดงภาพให้ชมอย่างเดียว)'}
                </span>
              </span>
              <input
                type="checkbox"
                checked={form.allow_download}
                onChange={(e) => setForm({ ...form, allow_download: e.target.checked })}
                className="w-5 h-5 accent-[var(--pink)] shrink-0 cursor-pointer"
              />
            </label>

            {/* สวิตช์แสดงผล */}
            <div className="flex flex-wrap gap-4 pt-1 text-sm">
              <label className="inline-flex items-center gap-2 cursor-pointer min-h-[44px]">
                <input
                  type="checkbox"
                  checked={form.is_active}
                  onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                />
                <Eye className="w-4 h-4" /> เปิดขาย / แสดงบนหน้าร้าน
              </label>

              <label className="inline-flex items-center gap-2 cursor-pointer min-h-[44px]">
                <input
                  type="checkbox"
                  checked={form.is_featured}
                  onChange={(e) => setForm({ ...form, is_featured: e.target.checked })}
                />
                <Star className="w-4 h-4" /> แสดงในสินค้าแนะนำหน้าแรก
              </label>

              <label className="inline-flex items-center gap-2 cursor-pointer min-h-[44px]">
                <input
                  type="checkbox"
                  checked={form.is_demo}
                  onChange={(e) => setForm({ ...form, is_demo: e.target.checked })}
                />
                <span>ติดป้าย "ตัวอย่าง"</span>
              </label>
            </div>

            {error && (
              <p className="text-sm" style={{ color: 'var(--danger-text)' }}>
                {error}
              </p>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setModalOpen(false)} className="btn-ghost">
                ยกเลิก
              </button>
              <button type="submit" disabled={saving || uploading} className="btn-primary">
                {saving ? 'กำลังบันทึก...' : 'บันทึกสินค้า'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
