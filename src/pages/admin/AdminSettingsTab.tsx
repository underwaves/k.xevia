import React, { useEffect, useState } from 'react';
import {
  KeyRound,
  Save,
  Upload,
  Image as ImageIcon,
  ExternalLink,
  RotateCcw,
  Sparkles,
  Loader2,
  CheckCircle2,
  Music,
  Volume2,
} from 'lucide-react';
import {
  DEFAULT_SITE_CONFIG,
  type HomeZoneCardConfig,
  type HomeZoneKey,
  type SiteConfig,
} from '@/config/site.config';
import { parseBgmSource } from '@/utils/bgm';
import { uploadAdminImage } from '@/utils/uploadImage';

export function AdminSettingsTab({
  csrfToken,
  onSettingsSaved,
  onCsrfTokenChange,
}: {
  csrfToken: string;
  onSettingsSaved: () => void;
  onCsrfTokenChange?: (nextToken: string) => void;
}) {
  const [cfg, setCfg] = useState<SiteConfig | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadingField, setUploadingField] = useState<
    'logoUrl' | 'heroCharacterImageUrl' | 'paymentQr' | null
  >(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [localHeroPreview, setLocalHeroPreview] = useState<string | null>(null);
  const [localHeroIsVideo, setLocalHeroIsVideo] = useState(false);
  const [localLogoPreview, setLocalLogoPreview] = useState<string | null>(null);
  const [localQrPreview, setLocalQrPreview] = useState<string | null>(null);
  const [heroImgError, setHeroImgError] = useState(false);
  const [logoImgError, setLogoImgError] = useState(false);
  const [qrImgError, setQrImgError] = useState(false);
  const [uploadingZoneSlot, setUploadingZoneSlot] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const [curPass, setCurPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [passMsg, setPassMsg] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (localHeroPreview) URL.revokeObjectURL(localHeroPreview);
    };
  }, [localHeroPreview]);

  useEffect(() => {
    return () => {
      if (localLogoPreview) URL.revokeObjectURL(localLogoPreview);
    };
  }, [localLogoPreview]);

  useEffect(() => {
    return () => {
      if (localQrPreview) URL.revokeObjectURL(localQrPreview);
    };
  }, [localQrPreview]);

  useEffect(() => {
    fetch('/api/admin/settings')
      .then((r) => r.json())
      .then((d) => {
        if (d.config) {
          setCfg({
            ...DEFAULT_SITE_CONFIG,
            ...d.config,
            bgm: {
              ...DEFAULT_SITE_CONFIG.bgm,
              ...(d.config.bgm || {}),
            },
            gacha: {
              ...DEFAULT_SITE_CONFIG.gacha,
              ...(d.config.gacha || {}),
            },
            homeZones: {
              ...DEFAULT_SITE_CONFIG.homeZones,
              ...(d.config.homeZones || {}),
              cards: DEFAULT_SITE_CONFIG.homeZones.cards.map((defCard) => {
                const found = Array.isArray(d.config.homeZones?.cards)
                  ? d.config.homeZones.cards.find((c: HomeZoneCardConfig) => c.key === defCard.key)
                  : null;
                return found ? { ...defCard, ...found } : defCard;
              }),
              trackBanner: {
                ...DEFAULT_SITE_CONFIG.homeZones.trackBanner,
                ...(d.config.homeZones?.trackBanner || {}),
              },
            },
          });
        }
      });
  }, []);

  const uploadBrandAsset = async (
    field: 'logoUrl' | 'heroCharacterImageUrl' | 'paymentQr',
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !cfg) return;

    // 1. ตรวจสอบขนาดไฟล์ล่วงหน้า (รองรับสูงสุด 300 MB แบบแบ่งชิ้นอัตโนมัติ)
    const maxBytes = 300 * 1024 * 1024;
    if (file.size > maxBytes) {
      setStatusMsg(
        `ไฟล์มีขนาด ${(file.size / (1024 * 1024)).toFixed(1)} MB ซึ่งเกินขีดจำกัด (สูงสุด 300 MB) กรุณาลดขนาดไฟล์`
      );
      return;
    }

    // 2. แสดงผลพรีวิวจากเครื่องทันที 0ms (ไม่ต้องรอส่งไฟล์ข้ามเน็ตเสร็จ)
    const blobUrl = URL.createObjectURL(file);
    if (field === 'heroCharacterImageUrl') {
      const isVid = file.type.startsWith('video/') || /\.(mp4|webm|mov)$/i.test(file.name);
      setLocalHeroIsVideo(isVid);
      setLocalHeroPreview(blobUrl);
      setHeroImgError(false);
    } else if (field === 'paymentQr') {
      setLocalQrPreview(blobUrl);
      setQrImgError(false);
    } else {
      setLocalLogoPreview(blobUrl);
      setLogoImgError(false);
    }

    setUploading(true);
    setUploadingField(field);
    setUploadProgress(0);
    setStatusMsg(`กำลังส่งไฟล์ ${(file.size / (1024 * 1024)).toFixed(1)} MB...`);

    const up = await uploadAdminImage(file, csrfToken, (pct) => {
      setUploadProgress(pct);
    });

    setUploading(false);
    setUploadingField(null);
    setUploadProgress(null);

    if (up.ok) {
      if (field === 'heroCharacterImageUrl') {
        setLocalHeroPreview(null);
        setLocalHeroIsVideo(false);
        setHeroImgError(false);
      } else if (field === 'paymentQr') {
        setLocalQrPreview(null);
        setQrImgError(false);
      } else {
        setLocalLogoPreview(null);
        setLogoImgError(false);
      }

      setCfg((prev) => {
        if (!prev) return null;
        if (field === 'paymentQr') {
          return {
            ...prev,
            payment: { ...prev.payment, qrImageUrl: up.url },
          };
        }
        return {
          ...prev,
          brand: { ...prev.brand, [field]: up.url },
        };
      });
      setStatusMsg(
        `✓ อัปโหลดสำเร็จ (${(file.size / (1024 * 1024)).toFixed(1)} MB) อย่าลืมกด "บันทึกการตั้งค่าร้านทั้งหมด"`
      );
    } else {
      setStatusMsg(up.error);
    }
  };

  const uploadZoneAsset = async (
    slotId: string,
    e: React.ChangeEvent<HTMLInputElement>,
    buildNextCfg: (cur: SiteConfig, url: string) => SiteConfig
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !cfg) return;
    setUploadingZoneSlot(slotId);
    setStatusMsg(null);
    const up = await uploadAdminImage(file, csrfToken);
    setUploadingZoneSlot(null);
    if (!up.ok) {
      setStatusMsg(up.error);
      return;
    }

    const nextCfg = buildNextCfg(cfg, up.url);
    setCfg(nextCfg);

    // บันทึกลงฐานข้อมูลทันทีหลังอัปโหลดรูปโซนเสร็จ ไม่ต้องเลื่อนหาปุ่มบันทึกด้านล่าง
    try {
      const saveRes = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-Token': csrfToken,
        },
        body: JSON.stringify({
          config: {
            homeZones: nextCfg.homeZones,
            features: nextCfg.features,
          },
        }),
      });
      const saved = await saveRes.json().catch(() => ({}));
      if (saveRes.ok && saved.config) {
        setCfg(saved.config);
        onSettingsSaved();
        setStatusMsg('✓ อัปโหลดและบันทึกภาพหน้าโซนขึ้นเว็บจริงเรียบร้อยแล้ว!');
      } else {
        setStatusMsg(saved.error || 'อัปโหลดสำเร็จแล้ว กดบันทึกด้านล่างเพื่อยืนยัน');
      }
    } catch {
      setStatusMsg('อัปโหลดสำเร็จแล้ว กดบันทึกด้านล่างเพื่อยืนยัน');
    }
  };

  const updateZoneCard = (key: HomeZoneKey, patch: Partial<HomeZoneCardConfig>) => {
    setCfg((prev) => {
      if (!prev) return null;
      const cards = prev.homeZones.cards.map((c) => (c.key === key ? { ...c, ...patch } : c));
      return {
        ...prev,
        homeZones: { ...prev.homeZones, cards },
      };
    });
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cfg) return;
    setSaving(true);
    setStatusMsg(null);
    const res = await fetch('/api/admin/settings', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRF-Token': csrfToken,
      },
      body: JSON.stringify({ config: cfg }),
    });
    const data = await res.json();
    setSaving(false);
    if (res.ok) {
      setCfg(data.config);
      setStatusMsg('บันทึกการตั้งค่าร้านเรียบร้อยแล้ว');
      onSettingsSaved();
    } else {
      setStatusMsg(data.error || 'บันทึกไม่สำเร็จ');
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPassMsg(null);
    const res = await fetch('/api/admin/change-password', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRF-Token': csrfToken,
      },
      body: JSON.stringify({ current_password: curPass, new_password: newPass }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      if (data.csrfToken && onCsrfTokenChange) {
        onCsrfTokenChange(data.csrfToken);
      }
      setPassMsg('เปลี่ยนรหัสผ่านผู้ดูแลเรียบร้อยแล้ว');
      setCurPass('');
      setNewPass('');
    } else {
      setPassMsg(data.error || 'ไม่สามารถเปลี่ยนรหัสผ่านได้');
    }
  };

  if (!cfg) {
    return (
      <div className="xevie-card p-8 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
        กำลังโหลดการตั้งค่าร้าน...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <form onSubmit={handleSaveSettings} className="space-y-6">
        {/* บัญชีรับโอน & ค่าจัดส่ง */}
        <section className="xevie-card p-6 sm:p-7 space-y-4">
          <h2 className="text-xl font-medium">บัญชีรับโอนและค่าจัดส่ง</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1.5">ชื่อธนาคาร</label>
              <input
                type="text"
                value={cfg.payment.bankName}
                onChange={(e) =>
                  setCfg({ ...cfg, payment: { ...cfg.payment, bankName: e.target.value } })
                }
                className="xevie-input"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1.5">เลขบัญชี</label>
              <input
                type="text"
                value={cfg.payment.accountNumber}
                onChange={(e) =>
                  setCfg({ ...cfg, payment: { ...cfg.payment, accountNumber: e.target.value } })
                }
                className="xevie-input"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1.5">ชื่อบัญชี</label>
              <input
                type="text"
                value={cfg.payment.accountHolder}
                onChange={(e) =>
                  setCfg({ ...cfg, payment: { ...cfg.payment, accountHolder: e.target.value } })
                }
                className="xevie-input"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1.5">ค่าจัดส่ง (บาท)</label>
              <input
                type="number"
                min={0}
                value={cfg.payment.shippingFee}
                onChange={(e) =>
                  setCfg({
                    ...cfg,
                    payment: { ...cfg.payment, shippingFee: Math.max(0, Number(e.target.value) || 0) },
                  })
                }
                className="xevie-input"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1.5">หมายเหตุค่าจัดส่ง</label>
              <input
                type="text"
                value={cfg.payment.shippingNote}
                onChange={(e) =>
                  setCfg({ ...cfg, payment: { ...cfg.payment, shippingNote: e.target.value } })
                }
                className="xevie-input"
              />
            </div>
          </div>

          {/* อัปโหลดรูป QR พร้อมเพย์ / รูปช่องทางชำระเงิน */}
          <div
            className="p-4 sm:p-5 rounded-2xl border space-y-3.5"
            style={{
              backgroundColor: 'rgba(15, 7, 24, 0.65)',
              borderColor: 'var(--line)',
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <label className="block text-sm font-medium">
                  รูป QR พร้อมเพย์ / รูปช่องทางชำระเงิน
                </label>
                <p className="m-0 mt-0.5 text-xs" style={{ color: 'var(--text-muted)' }}>
                  แสดงในหน้าตะกร้าและชำระเงิน เพื่อให้ลูกค้าสแกนหรือบันทึกรูปไปจ่ายในแอปธนาคารได้สะดวก
                </p>
              </div>
              {cfg.payment.qrImageUrl && (
                <button
                  type="button"
                  onClick={() => {
                    setLocalQrPreview(null);
                    setQrImgError(false);
                    setCfg({
                      ...cfg,
                      payment: { ...cfg.payment, qrImageUrl: null },
                    });
                  }}
                  className="text-xs text-rose-300 hover:underline cursor-pointer"
                >
                  ลบรูปช่องทางชำระเงิน
                </button>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="text"
                value={cfg.payment.qrImageUrl || ''}
                onChange={(e) => {
                  setQrImgError(false);
                  setCfg({
                    ...cfg,
                    payment: { ...cfg.payment, qrImageUrl: e.target.value || null },
                  });
                }}
                placeholder="/media/images/... หรืออัปโหลดรูป QR จากเครื่อง"
                className="xevie-input text-sm flex-1 min-w-0 font-mono"
              />
              <label className="btn-secondary text-xs shrink-0 cursor-pointer flex items-center justify-center gap-1.5 min-h-[44px] px-4">
                {uploadingField === 'paymentQr' ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-[var(--pink)]" />
                    <span>
                      {uploadProgress !== null ? `กำลังส่ง ${uploadProgress}%` : 'กำลังอัปโหลด...'}
                    </span>
                  </>
                ) : (
                  <>
                    <Upload className="w-4 h-4" />
                    <span>อัปโหลดรูปช่องทางชำระเงิน</span>
                  </>
                )}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  disabled={uploading}
                  onChange={(e) => uploadBrandAsset('paymentQr', e)}
                  className="sr-only"
                />
              </label>
            </div>

            {uploadingField === 'paymentQr' && uploadProgress !== null && (
              <div className="w-full bg-white/10 rounded-full h-1.5 overflow-hidden">
                <div
                  className="bg-gradient-to-r from-pink-500 to-purple-400 h-full transition-all duration-150"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            )}

            {(() => {
              const currentQr = localQrPreview || cfg.payment.qrImageUrl;
              return (
                <div
                  className="p-3.5 rounded-xl border flex flex-wrap items-center gap-4"
                  style={{
                    backgroundColor: '#0a0412',
                    borderColor: 'rgba(240, 207, 138, 0.25)',
                  }}
                >
                  <div className="w-28 h-28 rounded-xl border border-white/15 bg-white/95 flex items-center justify-center shrink-0 p-1.5 overflow-hidden">
                    {currentQr && !qrImgError ? (
                      <img
                        src={currentQr}
                        alt="ตัวอย่างรูปช่องทางชำระเงิน"
                        className="w-full h-full object-contain"
                        onError={() => setQrImgError(true)}
                      />
                    ) : (
                      <div className="text-center text-[11px] text-neutral-500 space-y-1">
                        <ImageIcon className="w-6 h-6 mx-auto opacity-50" />
                        <div>ยังไม่มีรูป QR</div>
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1 space-y-1 text-xs">
                    <div className="font-medium" style={{ color: 'var(--gold)' }}>
                      {currentQr
                        ? 'พร้อมแสดงในหน้าชำระเงินแล้ว'
                        : 'ยังไม่ได้ตั้งรูป QR พร้อมเพย์ / ช่องทางชำระเงิน'}
                    </div>
                    <p className="m-0 leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                      เมื่ออัปโหลดรูปแล้ว อย่าลืมกดปุ่ม &ldquo;บันทึกการตั้งค่าร้านทั้งหมด&rdquo; ด้านล่างสุด
                    </p>
                  </div>
                </div>
              );
            })()}
          </div>
        </section>

        {/* ภาพโลโก้ + ภาพตัวละครเซวี่ + โดเมน */}
        <section className="xevie-card p-6 sm:p-7 space-y-5">
          <div>
            <h2 className="text-xl font-medium">ภาพแบรนด์และหน้าแรก</h2>
            <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
              อัปโหลดรูปภาพใหม่จากเครื่อง หรือพิมพ์ URL ของภาพได้โดยตรง ระบบจะแสดงตัวอย่างภาพสดทันที
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* 1. โลโก้ร้าน */}
            <div className="space-y-2.5 p-4 rounded-2xl border" style={{ backgroundColor: 'rgba(15, 7, 24, 0.65)', borderColor: 'var(--line)' }}>
              <div className="flex items-center justify-between">
                <label className="block text-sm font-medium">โลโก้ร้าน (Header เว็บ)</label>
                <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  {cfg.brand.logoUrl ? 'มีรูปโลโก้' : 'ใช้ตัวอักษร Xevie'}
                </span>
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={cfg.brand.logoUrl || ''}
                  onChange={(e) => {
                    setLogoImgError(false);
                    setCfg({ ...cfg, brand: { ...cfg.brand, logoUrl: e.target.value || null } });
                  }}
                  placeholder="/art/xevie-logo.webp หรือว่างไว้"
                  className="xevie-input text-sm"
                />
                <label className="btn-secondary text-xs shrink-0 cursor-pointer flex items-center gap-1.5">
                  {uploadingField === 'logoUrl' ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-[var(--pink)]" />
                      <span>{uploadProgress !== null ? `กำลังส่ง ${uploadProgress}%` : 'กำลังอัปโหลด...'}</span>
                    </>
                  ) : (
                    <>
                      <Upload className="w-4 h-4" />
                      <span>อัปโหลด</span>
                    </>
                  )}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    disabled={uploading}
                    onChange={(e) => uploadBrandAsset('logoUrl', e)}
                    className="sr-only"
                  />
                </label>
              </div>

              {uploadingField === 'logoUrl' && uploadProgress !== null && (
                <div className="w-full bg-white/10 rounded-full h-1.5 overflow-hidden">
                  <div
                    className="bg-gradient-to-r from-pink-500 to-purple-400 h-full transition-all duration-150"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              )}

              {/* ตัวอย่างภาพโลโก้ */}
              {(() => {
                const currentLogo = localLogoPreview || cfg.brand.logoUrl;
                return (
                  <div className="p-3 rounded-xl border flex items-center gap-3" style={{ backgroundColor: '#0a0412', borderColor: 'rgba(255, 111, 192, 0.18)' }}>
                    <div className="w-20 h-14 rounded-lg border border-white/10 flex items-center justify-center shrink-0 p-1" style={{ backgroundColor: 'rgba(20, 10, 30, 0.85)' }}>
                      {currentLogo && !logoImgError ? (
                        <img
                          src={currentLogo}
                          alt="ตัวอย่างโลโก้ร้าน"
                          className="max-h-full max-w-full object-contain"
                          onError={() => setLogoImgError(true)}
                        />
                      ) : (
                        <div className="text-center">
                          <ImageIcon className="w-5 h-5 mx-auto opacity-40 text-[var(--pink-soft)]" />
                          <span className="text-[9px] opacity-60">
                            {logoImgError ? 'รูปโหลดไม่ได้' : 'ตัวอักษร'}
                          </span>
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1 text-xs">
                      <div className="flex items-center gap-1.5">
                        <span className="font-medium" style={{ color: 'var(--pink-soft)' }}>ตัวอย่างโลโก้:</span>
                        {localLogoPreview ? (
                          <span className="text-[10px] text-amber-300">⚡ แสดงตัวอย่างทันที (กำลังบันทึก...)</span>
                        ) : currentLogo && !logoImgError ? (
                          <span className="text-[10px] text-emerald-400">✓ ใช้งานรูปภาพ</span>
                        ) : (
                          <span className="text-[10px] opacity-75">ใช้ฟอนต์ตัวอักษร Xevie</span>
                        )}
                      </div>
                      <p className="truncate font-mono text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }} title={currentLogo || 'ตัวอักษรข้อความ'}>
                        {currentLogo || 'ค่าเริ่มต้น: ตัวอักษร Xevie (ไม่มีไฟล์ภาพ)'}
                      </p>
                      <div className="flex items-center gap-2 mt-1">
                        {currentLogo && (
                          <button
                            type="button"
                            onClick={() => {
                              setLogoImgError(false);
                              setLocalLogoPreview(null);
                              setCfg({ ...cfg, brand: { ...cfg.brand, logoUrl: null } });
                            }}
                            className="text-[10px] text-rose-300 hover:underline cursor-pointer"
                          >
                            ล้างโลโก้ (ใช้ตัวอักษร)
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setLogoImgError(false);
                            setLocalLogoPreview(null);
                            setCfg({ ...cfg, brand: { ...cfg.brand, logoUrl: '/art/xevie-logo.webp' } });
                          }}
                          className="text-[10px] text-[var(--gold-text)] hover:underline cursor-pointer ml-auto"
                        >
                          ใช้โลโก้ทางการ /art/xevie-logo.webp
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* 2. ภาพตัวละครเซวี่ในกรอบซุ้มหน้าแรก */}
            <div className="space-y-2.5 p-4 rounded-2xl border" style={{ backgroundColor: 'rgba(15, 7, 24, 0.65)', borderColor: 'var(--line)' }}>
              <div className="flex items-center justify-between">
                <label className="block text-sm font-medium">ภาพตัวละครเซวี่ในกรอบซุ้มหน้าแรก</label>
                <span className="text-xs" style={{ color: 'var(--gold-text)' }}>
                  Hero Character
                </span>
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={cfg.brand.heroCharacterImageUrl || ''}
                  onChange={(e) => {
                    setHeroImgError(false);
                    setLocalHeroPreview(null);
                    setLocalHeroIsVideo(false);
                    setCfg({
                      ...cfg,
                      brand: { ...cfg.brand, heroCharacterImageUrl: e.target.value || null },
                    });
                  }}
                  placeholder="/assets/xevie-idle-web.webp"
                  className="xevie-input text-sm"
                />
                <label className="btn-secondary text-xs shrink-0 cursor-pointer flex items-center gap-1.5">
                  {uploadingField === 'heroCharacterImageUrl' ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-[var(--pink)]" />
                      <span>{uploadProgress !== null ? `กำลังส่ง ${uploadProgress}%` : 'กำลังอัปโหลด...'}</span>
                    </>
                  ) : (
                    <>
                      <Upload className="w-4 h-4" />
                      <span>อัปโหลด</span>
                    </>
                  )}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif,video/mp4,video/webm,video/quicktime,.mov"
                    disabled={uploading}
                    onChange={(e) => uploadBrandAsset('heroCharacterImageUrl', e)}
                    className="sr-only"
                  />
                </label>
              </div>

              {uploadingField === 'heroCharacterImageUrl' && uploadProgress !== null && (
                <div className="w-full bg-white/10 rounded-full h-1.5 overflow-hidden">
                  <div
                    className="bg-gradient-to-r from-pink-500 to-purple-400 h-full transition-all duration-150"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              )}

              {/* ตัวอย่างภาพตัวละคร พร้อมกรอบจำลองหน้าแรก */}
              {(() => {
                const currentHero =
                  localHeroPreview ||
                  cfg.brand.heroCharacterImageUrl ||
                  '/art/xevie-hero-motion.mp4';
                const isVideo = localHeroPreview
                  ? localHeroIsVideo
                  : /\.(mp4|webm|mov)(\?.*)?$/i.test(currentHero);
                const isGif = currentHero.toLowerCase().includes('.gif');

                return (
                  <div className="p-3 rounded-xl border flex items-center gap-3.5" style={{ backgroundColor: '#0a0412', borderColor: 'rgba(255, 111, 192, 0.22)' }}>
                    {/* Thumbnail Box */}
                    <div
                      className="w-20 h-24 sm:w-24 sm:h-28 rounded-xl border border-pink-500/25 shrink-0 flex items-center justify-center overflow-hidden relative shadow-inner"
                      style={{
                        background: 'radial-gradient(ellipse at 50% 40%, rgba(55, 20, 80, 0.65) 0%, #07030b 95%)',
                      }}
                    >
                      {isVideo ? (
                        <video
                          key={currentHero}
                          src={currentHero}
                          autoPlay
                          loop
                          muted
                          playsInline
                          className="w-full h-full object-cover"
                          onError={() => setHeroImgError(true)}
                        />
                      ) : !heroImgError ? (
                        <img
                          key={currentHero}
                          src={currentHero}
                          alt="ตัวอย่างภาพตัวละครเซวี่"
                          className="w-full h-full object-contain p-1"
                          onError={() => setHeroImgError(true)}
                        />
                      ) : (
                        <div className="text-center p-1">
                          <ImageIcon className="w-6 h-6 mx-auto text-rose-400 mb-0.5" />
                          <span className="text-[9px] text-rose-300">ไม่พบไฟล์สื่อ</span>
                        </div>
                      )}
                    </div>

                    {/* Metadata & Actions */}
                    <div className="min-w-0 flex-1 text-xs space-y-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-semibold text-[13px]" style={{ color: 'var(--pink-soft)' }}>
                          ตัวอย่างภาพแสดงผลปัจจุบัน
                        </span>
                        {localHeroPreview ? (
                          <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
                            ⚡ ตัวอย่างชั่วคราว (กำลังอัปโหลด)
                          </span>
                        ) : isVideo ? (
                          <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-blue-500/15 text-blue-300 border border-blue-500/20">
                            ▶ วิดีโอคลิปสั้น (วนซ้ำ)
                          </span>
                        ) : isGif ? (
                          <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-purple-500/15 text-purple-300 border border-purple-500/20">
                            แอนิเมชัน GIF
                          </span>
                        ) : !heroImgError ? (
                          <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/20">
                            พร้อมแสดงผล
                          </span>
                        ) : (
                          <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-rose-500/15 text-rose-300 border border-rose-500/20">
                            ลิงก์สื่อขัดข้อง
                          </span>
                        )}
                      </div>

                      <p className="font-mono text-[11px] truncate" style={{ color: 'var(--text-muted)' }} title={cfg.brand.heroCharacterImageUrl || currentHero}>
                        {cfg.brand.heroCharacterImageUrl || currentHero}
                      </p>

                      <p className="text-[11px]" style={{ color: 'var(--text-subtle)' }}>
                        รองรับรูปภาพ (PNG, JPG), ภาพเคลื่อนไหว (GIF, WebP) และคลิปวิดีโอสั้น (MP4, WebM, MOV)
                      </p>

                      <div className="flex items-center gap-2 pt-1 flex-wrap">
                        <a
                          href={currentHero}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] text-[var(--gold-text)] hover:underline"
                        >
                          <ExternalLink className="w-3 h-3" /> ดูรูปเต็ม
                        </a>

                        <button
                          type="button"
                          onClick={() => {
                            setHeroImgError(false);
                            setLocalHeroPreview(null);
                            setLocalHeroIsVideo(false);
                            setCfg({
                              ...cfg,
                              brand: { ...cfg.brand, heroCharacterImageUrl: '/art/xevie-hero-motion.mp4' },
                            });
                          }}
                          className="inline-flex items-center gap-1 text-[11px] text-rose-300 hover:underline cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" /> ค่าเริ่มต้น (เซวี่ดุ๊กดิ๊ก)
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Quick Presets */}
              <div className="flex items-center gap-1.5 flex-wrap pt-1 text-[11px]">
                <span className="text-[var(--text-muted)] flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-[var(--gold-text)]" /> ภาพแนะนำ:
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setHeroImgError(false);
                    setLocalHeroPreview(null);
                    setCfg({
                      ...cfg,
                      brand: { ...cfg.brand, heroCharacterImageUrl: '/art/xevie-hero-motion.mp4' },
                    });
                  }}
                  className="px-2 py-0.5 rounded-lg border border-white/10 hover:border-pink-500/40 bg-white/5 hover:bg-pink-500/10 cursor-pointer text-[10.5px]"
                >
                  ห้องหอเจ้าสาวผี (MP4 ค่าเริ่มต้น)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setHeroImgError(false);
                    setLocalHeroPreview(null);
                    setCfg({
                      ...cfg,
                      brand: { ...cfg.brand, heroCharacterImageUrl: '/assets/xevie-idle-web.webp' },
                    });
                  }}
                  className="px-2 py-0.5 rounded-lg border border-white/10 hover:border-pink-500/40 bg-white/5 hover:bg-pink-500/10 cursor-pointer text-[10.5px]"
                >
                  แอนิเมชันเซวี่ (WebP)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setHeroImgError(false);
                    setLocalHeroPreview(null);
                    setLocalHeroIsVideo(false);
                    setCfg({
                      ...cfg,
                      brand: { ...cfg.brand, heroCharacterImageUrl: '/art/char-wedding-couple-full.webp' },
                    });
                  }}
                  className="px-2 py-0.5 rounded-lg border border-white/10 hover:border-pink-500/40 bg-white/5 hover:bg-pink-500/10 cursor-pointer text-[10.5px]"
                >
                  ภาพคู่บ่าวสาว (เต็มกรอบ 1:1)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setHeroImgError(false);
                    setLocalHeroPreview(null);
                    setLocalHeroIsVideo(false);
                    setCfg({
                      ...cfg,
                      brand: { ...cfg.brand, heroCharacterImageUrl: '/art/char-wedding-couple.webp' },
                    });
                  }}
                  className="px-2 py-0.5 rounded-lg border border-white/10 hover:border-pink-500/40 bg-white/5 hover:bg-pink-500/10 cursor-pointer text-[10.5px]"
                >
                  ภาพคู่บ่าวสาว (นั่งเก้าอี้)
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1.5">โดเมนเว็บไซต์จริง (ห้ามใส่ localhost)</label>
              <input
                type="url"
                value={cfg.siteUrl}
                onChange={(e) => setCfg({ ...cfg, siteUrl: e.target.value })}
                className="xevie-input text-sm"
              />
            </div>

            <div className="flex flex-col justify-end gap-2">
              <label className="inline-flex items-center gap-2 min-h-[38px] text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={cfg.features.enableProductImageDownload ?? true}
                  onChange={(e) =>
                    setCfg({
                      ...cfg,
                      features: { ...cfg.features, enableProductImageDownload: e.target.checked },
                    })
                  }
                />
                <span className="font-semibold" style={{ color: 'var(--gold-text)' }}>
                  เปิดปุ่มดาวน์โหลดภาพในหน้าสินค้า (อนุญาตให้ผู้เข้าชมกดดาวน์โหลดรูปสินค้า/อาร์ตเวิร์ก)
                </span>
              </label>

              <label className="inline-flex items-center gap-2 min-h-[38px] text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(cfg.features.enableFreeWallpapers)}
                  onChange={(e) =>
                    setCfg({
                      ...cfg,
                      features: { ...cfg.features, enableFreeWallpapers: e.target.checked },
                    })
                  }
                />
                <span className="font-semibold" style={{ color: 'var(--pink-light)' }}>
                  เปิดใช้งานโซนโหลดฟรี / วอลเปเปอร์ฟรี (/wallpapers และปุ่มโหลดฟรีหน้าเว็บ)
                </span>
              </label>

              <label className="inline-flex items-center gap-2 min-h-[38px] text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(cfg.features.enableGacha)}
                  onChange={(e) =>
                    setCfg({
                      ...cfg,
                      features: { ...cfg.features, enableGacha: e.target.checked },
                    })
                  }
                />
                <span className="font-semibold" style={{ color: 'var(--blue)' }}>
                  เปิดใช้งานหน้าสุ่มกาชาวิญญาณเจ้าสาว (/gacha และลิงก์บนเมนูหลัก)
                </span>
              </label>

              <label className="inline-flex items-center gap-2 min-h-[38px] text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={cfg.features.enableCustomerAccounts}
                  onChange={(e) =>
                    setCfg({
                      ...cfg,
                      features: { ...cfg.features, enableCustomerAccounts: e.target.checked },
                    })
                  }
                />
                <span>เปิดใช้งานระบบบัญชีลูกค้า (/login, /account)</span>
              </label>
            </div>
          </div>
        </section>

        {/* โซนห้องหอหน้าแรก (พรีออเดอร์ / พร้อมส่ง / วอลเปเปอร์ฟรี) และแถบเช็กพัสดุ */}
        <section className="xevie-card p-6 sm:p-7 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-xl font-medium">
                โซนห้องหอหน้าแรก (การ์ดโซนสินค้า & แถบเช็กพัสดุ)
              </h2>
              <p className="text-xs mt-1 leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                แก้ไขหัวข้อ รูปปกการ์ด ไอคอนมุมซ้ายบน คำอธิบาย ปุ่มลิงก์ และแถบเช็กเลขพัสดุในส่วน
                &ldquo;ห้องหอของเซวี่&rdquo; บนหน้าแรกได้ทั้งหมด
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                setCfg({
                  ...cfg,
                  homeZones: structuredClone(DEFAULT_SITE_CONFIG.homeZones),
                })
              }
              className="btn-ghost text-xs px-3.5 min-h-[38px] inline-flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>รีเซ็ตส่วนนี้เป็นค่าเริ่มต้น</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1.5">
                ข้อความรองภาษาอังกฤษด้านบน (Eyebrow)
              </label>
              <input
                type="text"
                value={cfg.homeZones.eyebrow}
                onChange={(e) =>
                  setCfg({
                    ...cfg,
                    homeZones: { ...cfg.homeZones, eyebrow: e.target.value },
                  })
                }
                placeholder="the bridal chamber"
                className="xevie-input text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1.5">
                หัวข้อหลักของส่วนโซน (เว้นว่าง = แสดงอัตโนมัติตามจำนวนโซนที่เปิด)
              </label>
              <input
                type="text"
                value={cfg.homeZones.heading}
                onChange={(e) =>
                  setCfg({
                    ...cfg,
                    homeZones: { ...cfg.homeZones, heading: e.target.value },
                  })
                }
                placeholder="เว้นว่าง = ห้องหอของเซวี่ มี 2 โซน"
                className="xevie-input text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {cfg.homeZones.cards.map((card) => {
              const isWallpaperZone = card.key === 'wallpapers';
              const isCardVisible = isWallpaperZone
                ? Boolean(cfg.features.enableFreeWallpapers) && card.enabled
                : card.enabled;
              const accentBorder =
                card.key === 'preorder'
                  ? 'rgba(255, 111, 192, 0.5)'
                  : card.key === 'ready'
                    ? 'rgba(240, 207, 138, 0.5)'
                    : 'rgba(154, 208, 255, 0.5)';
              const defCard =
                DEFAULT_SITE_CONFIG.homeZones.cards.find((d) => d.key === card.key) ||
                DEFAULT_SITE_CONFIG.homeZones.cards[0];

              return (
                <div
                  key={card.key}
                  className="rounded-2xl border p-4 space-y-3.5 flex flex-col"
                  style={{
                    backgroundColor: 'rgba(14, 7, 23, 0.72)',
                    borderColor: isCardVisible ? accentBorder : 'rgba(255, 255, 255, 0.1)',
                    opacity: isCardVisible ? 1 : 0.68,
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-[var(--gold)]">
                      {card.key === 'preorder'
                        ? 'โซนที่ 1 · พรีออเดอร์'
                        : card.key === 'wallpapers'
                          ? 'โซนเสริม · วอลเปเปอร์ฟรี'
                          : 'โซนที่ 2 · พร้อมส่ง'}
                    </span>
                    <label className="inline-flex items-center gap-1.5 text-xs cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isCardVisible}
                        onChange={(e) => {
                          const nextChecked = e.target.checked;
                          if (isWallpaperZone) {
                            setCfg({
                              ...cfg,
                              features: {
                                ...cfg.features,
                                enableFreeWallpapers: nextChecked,
                              },
                              homeZones: {
                                ...cfg.homeZones,
                                cards: cfg.homeZones.cards.map((c) =>
                                  c.key === 'wallpapers' ? { ...c, enabled: nextChecked } : c
                                ),
                              },
                            });
                          } else {
                            updateZoneCard(card.key, { enabled: nextChecked });
                          }
                        }}
                      />
                      <span>{isCardVisible ? 'แสดงบนหน้าแรก' : 'ซ่อนอยู่'}</span>
                    </label>
                  </div>

                  {/* ตัวอย่างการ์ดจำลอง */}
                  <div
                    className="relative aspect-[16/10] w-full rounded-xl overflow-hidden border"
                    style={{
                      backgroundColor: '#0a0412',
                      borderColor: 'rgba(255, 255, 255, 0.12)',
                    }}
                  >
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

                  {/* ปุ่มอัปโหลดรูปปก & ไอคอน + โหมดจัดวางภาพ */}
                  <div className="flex flex-wrap gap-2">
                    <label className="btn-secondary text-xs px-3 min-h-[38px] cursor-pointer inline-flex items-center gap-1.5 flex-1 justify-center">
                      {uploadingZoneSlot === `preview-${card.key}` ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Upload className="w-3.5 h-3.5" />
                      )}
                      <span>อัปโหลดรูปปก</span>
                      <input
                        type="file"
                        accept="image/*,video/mp4,video/webm,video/quicktime,.mov"
                        disabled={Boolean(uploadingZoneSlot)}
                        onChange={(e) =>
                          uploadZoneAsset(`preview-${card.key}`, e, (cur, url) => ({
                            ...cur,
                            homeZones: {
                              ...cur.homeZones,
                              cards: cur.homeZones.cards.map((c) =>
                                c.key === card.key ? { ...c, previewImageUrl: url } : c
                              ),
                            },
                          }))
                        }
                        className="sr-only"
                      />
                    </label>

                    <label className="btn-ghost text-xs px-3 min-h-[38px] cursor-pointer inline-flex items-center gap-1.5 justify-center">
                      {uploadingZoneSlot === `icon-${card.key}` ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <ImageIcon className="w-3.5 h-3.5" />
                      )}
                      <span>ไอคอนมุม</span>
                      <input
                        type="file"
                        accept="image/*"
                        disabled={Boolean(uploadingZoneSlot)}
                        onChange={(e) =>
                          uploadZoneAsset(`icon-${card.key}`, e, (cur, url) => ({
                            ...cur,
                            homeZones: {
                              ...cur.homeZones,
                              cards: cur.homeZones.cards.map((c) =>
                                c.key === card.key ? { ...c, iconUrl: url } : c
                              ),
                            },
                          }))
                        }
                        className="sr-only"
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11.5px] mb-1" style={{ color: 'var(--text-muted)' }}>
                        การจัดวางรูปปก
                      </label>
                      <select
                        value={card.previewFit}
                        onChange={(e) =>
                          updateZoneCard(card.key, {
                            previewFit: e.target.value as 'cover' | 'contain',
                          })
                        }
                        className="xevie-input text-xs py-1.5"
                      >
                        <option value="cover">เต็มกรอบ (Cover)</option>
                        <option value="contain">เต็มตัว (Contain)</option>
                      </select>
                    </div>
                    <div className="flex items-end justify-end">
                      <button
                        type="button"
                        onClick={() =>
                          updateZoneCard(card.key, {
                            previewImageUrl: defCard.previewImageUrl,
                            previewFit: defCard.previewFit,
                            iconUrl: defCard.iconUrl,
                          })
                        }
                        className="text-[11px] text-rose-300 hover:underline py-2 cursor-pointer"
                      >
                        คืนค่ารูปเดิม
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium mb-1">ชื่อโซน</label>
                    <input
                      type="text"
                      value={card.title}
                      onChange={(e) => updateZoneCard(card.key, { title: e.target.value })}
                      className="xevie-input text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium mb-1">คำอธิบายใต้ชื่อโซน</label>
                    <textarea
                      rows={2}
                      value={card.description}
                      onChange={(e) =>
                        updateZoneCard(card.key, {
                          description: e.target.value,
                          descriptionMobile: e.target.value,
                        })
                      }
                      className="xevie-input text-xs py-2"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium mb-1">ข้อความปุ่มลิงก์ด้านล่าง</label>
                    <input
                      type="text"
                      value={card.ctaText}
                      onChange={(e) => updateZoneCard(card.key, { ctaText: e.target.value })}
                      className="xevie-input text-sm"
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* แถบเช็กเลขพัสดุใต้การ์ดโซน */}
          <div
            className="rounded-2xl border p-4 sm:p-5 space-y-4"
            style={{
              backgroundColor: 'rgba(14, 7, 23, 0.72)',
              borderColor: 'var(--line)',
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="m-0 text-sm font-semibold">แถบลิงก์เช็กเลขพัสดุด้านล่างการ์ดโซน</h3>
                <p className="m-0 mt-0.5 text-xs" style={{ color: 'var(--text-muted)' }}>
                  แถบแนวนอนพร้อมรูปจิบิเซวี่ที่พาลูกค้าไปยังหน้าเช็กเลขพัสดุ (/track)
                </p>
              </div>
              <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={cfg.homeZones.trackBanner.enabled !== false}
                  onChange={(e) =>
                    setCfg({
                      ...cfg,
                      homeZones: {
                        ...cfg.homeZones,
                        trackBanner: {
                          ...cfg.homeZones.trackBanner,
                          enabled: e.target.checked,
                        },
                      },
                    })
                  }
                />
                <span>แสดงแถบเช็กพัสดุ</span>
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-end">
              <div className="md:col-span-3 flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl border border-white/15 bg-[#0a0412] p-1 flex items-center justify-center shrink-0">
                  <img
                    src={cfg.homeZones.trackBanner.chibiImageUrl}
                    alt=""
                    className="w-full h-full object-contain"
                  />
                </div>
                <label className="btn-secondary text-xs px-3 min-h-[40px] cursor-pointer inline-flex items-center gap-1.5">
                  {uploadingZoneSlot === 'track-chibi' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Upload className="w-3.5 h-3.5" />
                  )}
                  <span>เปลี่ยนรูปจิบิ</span>
                  <input
                    type="file"
                    accept="image/*"
                    disabled={Boolean(uploadingZoneSlot)}
                    onChange={(e) =>
                      uploadZoneAsset('track-chibi', e, (cur, url) => ({
                        ...cur,
                        homeZones: {
                          ...cur.homeZones,
                          trackBanner: {
                            ...cur.homeZones.trackBanner,
                            chibiImageUrl: url,
                          },
                        },
                      }))
                    }
                    className="sr-only"
                  />
                </label>
              </div>

              <div className="md:col-span-6">
                <label className="block text-xs font-medium mb-1">ข้อความเชิญชวนเช็กพัสดุ</label>
                <input
                  type="text"
                  value={cfg.homeZones.trackBanner.textDesktop}
                  onChange={(e) =>
                    setCfg({
                      ...cfg,
                      homeZones: {
                        ...cfg.homeZones,
                        trackBanner: {
                          ...cfg.homeZones.trackBanner,
                          textDesktop: e.target.value,
                        },
                      },
                    })
                  }
                  className="xevie-input text-sm"
                />
              </div>

              <div className="md:col-span-3">
                <label className="block text-xs font-medium mb-1">ข้อความปุ่มด้านขวา</label>
                <input
                  type="text"
                  value={cfg.homeZones.trackBanner.ctaText}
                  onChange={(e) =>
                    setCfg({
                      ...cfg,
                      homeZones: {
                        ...cfg.homeZones,
                        trackBanner: {
                          ...cfg.homeZones.trackBanner,
                          ctaText: e.target.value,
                        },
                      },
                    })
                  }
                  className="xevie-input text-sm"
                />
              </div>
            </div>
          </div>
        </section>

        {/* ลิงก์โซเชียล */}
        <section className="xevie-card p-6 sm:p-7 space-y-4">
          <div>
            <h2 className="text-xl font-medium">ลิงก์โซเชียลทั้งหมด</h2>
            <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
              เว้นช่อง URL ว่างไว้เพื่อแสดงเป็นป้าย "รอลิงก์" หรือติ๊กออกเพื่อซ่อนช่องทางนั้น
            </p>
          </div>
          <div className="space-y-3">
            {cfg.socials.map((soc, idx) => (
              <div key={soc.id} className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center">
                <div className="md:col-span-3 flex items-center gap-2 min-h-[44px]">
                  <input
                    type="checkbox"
                    checked={soc.enabled}
                    onChange={(e) => {
                      const next = [...cfg.socials];
                      next[idx] = { ...soc, enabled: e.target.checked };
                      setCfg({ ...cfg, socials: next });
                    }}
                  />
                  <span className="text-sm font-medium">{soc.label}</span>
                </div>
                <div className="md:col-span-6">
                  <input
                    type="url"
                    value={soc.url}
                    onChange={(e) => {
                      const next = [...cfg.socials];
                      next[idx] = { ...soc, url: e.target.value };
                      setCfg({ ...cfg, socials: next });
                    }}
                    placeholder="https://... (ว่าง = รอลิงก์)"
                    className="xevie-input text-sm"
                  />
                </div>
                <div className="md:col-span-3">
                  <input
                    type="text"
                    value={soc.badge || ''}
                    onChange={(e) => {
                      const next = [...cfg.socials];
                      next[idx] = { ...soc, badge: e.target.value || undefined };
                      setCfg({ ...cfg, socials: next });
                    }}
                    placeholder="ป้าย เช่น 18+"
                    className="xevie-input text-sm"
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* เพลงพื้นหลังเว็บไซต์ (BGM — รองรับลิงก์ YouTube) */}
        <section className="xevie-card p-6 sm:p-7 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-xl font-medium flex items-center gap-2">
                <Music className="w-5 h-5 text-[var(--pink-soft)]" aria-hidden="true" />
                <span>เพลงพื้นหลังเว็บไซต์ (BGM จาก YouTube)</span>
              </h2>
              <p className="text-xs mt-1 leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                เล่นเพลงบรรยากาศอัตโนมัติทันทีที่ผู้ชมเข้าสู่เว็บไซต์ รองรับการวางลิงก์จาก YouTube ทุกรูปแบบ
                (เช่น <code className="text-[var(--pink-soft)]">youtube.com/watch?v=...</code>,{' '}
                <code className="text-[var(--pink-soft)]">youtu.be/...</code>,{' '}
                <code className="text-[var(--pink-soft)]">music.youtube.com</code> หรือลิงก์ไฟล์เสียง .mp3)
              </p>
            </div>

            <label className="inline-flex items-center gap-2.5 px-3.5 py-2 rounded-full border border-[var(--line)] bg-[#10061a] cursor-pointer text-sm font-medium">
              <input
                type="checkbox"
                checked={Boolean(cfg.bgm?.enabled)}
                onChange={(e) =>
                  setCfg({
                    ...cfg,
                    bgm: { ...cfg.bgm, enabled: e.target.checked },
                  })
                }
                className="accent-[var(--pink)] w-4 h-4"
              />
              <span>{cfg.bgm?.enabled ? 'เปิดเล่นเพลงอัตโนมัติ' : 'ปิดเพลงพื้นหลัง'}</span>
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            <div className="md:col-span-8">
              <label className="block text-sm font-medium mb-1.5">
                ลิงก์เพลงจาก YouTube (หรือ URL ไฟล์เสียง .mp3)
              </label>
              <input
                type="text"
                value={cfg.bgm?.youtubeUrl || ''}
                onChange={(e) =>
                  setCfg({
                    ...cfg,
                    bgm: { ...cfg.bgm, youtubeUrl: e.target.value },
                  })
                }
                placeholder="https://www.youtube.com/watch?v=..."
                className="xevie-input text-sm font-mono"
              />
            </div>

            <div className="md:col-span-4">
              <label className="block text-sm font-medium mb-1.5">
                ชื่อเพลงที่แสดงบนกล่องเพลงมุมจอ
              </label>
              <input
                type="text"
                value={cfg.bgm?.title || ''}
                onChange={(e) =>
                  setCfg({
                    ...cfg,
                    bgm: { ...cfg.bgm, title: e.target.value },
                  })
                }
                placeholder="เช่น กล่องเพลงห้องหอของเซวี่"
                className="xevie-input text-sm"
              />
            </div>

            <div className="md:col-span-8">
              <label className="block text-sm font-medium mb-1.5 flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5">
                  <Volume2 className="w-4 h-4 text-[var(--gold)]" />
                  <span>ระดับเสียงเริ่มต้นเมื่อเข้าเว็บ</span>
                </span>
                <span className="font-mono text-[var(--gold)]">{cfg.bgm?.volume ?? 35}%</span>
              </label>
              <input
                type="range"
                min={0}
                max={100}
                value={cfg.bgm?.volume ?? 35}
                onChange={(e) =>
                  setCfg({
                    ...cfg,
                    bgm: { ...cfg.bgm, volume: Number(e.target.value) },
                  })
                }
                className="w-full accent-[var(--pink)] cursor-pointer mt-2"
              />
            </div>

            <div className="md:col-span-4">
              <label className="block text-sm font-medium mb-1.5">
                เริ่มเล่นตั้งแต่วินาทีที่ (ไม่บังคับ)
              </label>
              <input
                type="number"
                min={0}
                max={86400}
                value={cfg.bgm?.startSeconds ?? 0}
                onChange={(e) =>
                  setCfg({
                    ...cfg,
                    bgm: {
                      ...cfg.bgm,
                      startSeconds: Math.max(0, Math.floor(Number(e.target.value) || 0)),
                    },
                  })
                }
                className="xevie-input text-sm"
              />
            </div>
          </div>

          {(() => {
            const parsedPreview = parseBgmSource(cfg.bgm?.youtubeUrl || '');
            if (parsedPreview.kind === 'youtube' && parsedPreview.videoId) {
              return (
                <div className="p-3.5 rounded-2xl border border-[var(--line)] bg-[#0f0518] flex flex-col sm:flex-row sm:items-center gap-4">
                  <img
                    src={`https://i.ytimg.com/vi/${parsedPreview.videoId}/mqdefault.jpg`}
                    alt="ตัวอย่างปก YouTube"
                    className="w-36 aspect-video rounded-xl object-cover border border-white/10 shrink-0"
                  />
                  <div className="space-y-1 min-w-0 flex-1">
                    <p className="m-0 text-xs font-medium text-emerald-300 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>ตรวจพบรหัสวิดีโอ YouTube พร้อมเล่น: {parsedPreview.videoId}</span>
                    </p>
                    <p className="m-0 text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                      หมายเหตุ: แนะนำให้ใช้คลิป YouTube ที่เจ้าของช่องเปิดอนุญาตให้ฝังบนเว็บภายนอกได้
                      (Allow Embedding) เพื่อให้เพลงเล่นได้ครบทุกอุปกรณ์
                    </p>
                  </div>
                  <a
                    href={parsedPreview.normalizedUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-ghost text-xs px-3.5 min-h-[38px] shrink-0"
                  >
                    <span>เปิดดูบน YouTube</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              );
            }
            if (parsedPreview.kind === 'audio') {
              return (
                <div className="p-3.5 rounded-2xl border border-[var(--line)] bg-[#0f0518] space-y-2">
                  <p className="m-0 text-xs font-medium text-emerald-300 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>ตรวจพบลิงก์ไฟล์เสียงตรง พร้อมใช้งาน</span>
                  </p>
                  <audio controls src={parsedPreview.audioUrl} className="w-full h-9" />
                </div>
              );
            }
            if ((cfg.bgm?.youtubeUrl || '').trim().length > 0) {
              return (
                <p
                  className="m-0 text-xs p-3 rounded-xl border"
                  style={{
                    backgroundColor: 'var(--danger-bg)',
                    borderColor: 'var(--danger-border)',
                    color: 'var(--danger-text)',
                  }}
                >
                  รูปแบบลิงก์ไม่ถูกต้อง กรุณาวางลิงก์จาก YouTube (เช่น https://www.youtube.com/watch?v=...)
                </p>
              );
            }
            return null;
          })()}
        </section>

        {/* ข้อความ Pop-up 18+ และหน้าติดต่อ */}
        <section className="xevie-card p-6 sm:p-7 space-y-4">
          <h2 className="text-xl font-medium">ข้อความ Pop-up 18+ และหน้าติดต่อ</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1.5">หัวข้อ Pop-up 18+</label>
              <input
                type="text"
                value={cfg.ageGate.title}
                onChange={(e) =>
                  setCfg({ ...cfg, ageGate: { ...cfg.ageGate, title: e.target.value } })
                }
                className="xevie-input"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1.5">การจดจำการยืนยันอายุ</label>
              <select
                value={cfg.ageGate.persistence}
                onChange={(e) =>
                  setCfg({
                    ...cfg,
                    ageGate: {
                      ...cfg.ageGate,
                      persistence: e.target.value as 'session' | '30days',
                    },
                  })
                }
                className="xevie-input"
              >
                <option value="session">จำไว้ตลอดช่วงเปิดเบราว์เซอร์ (ค่าเริ่มต้น)</option>
                <option value="30days">จำไว้ 30 วัน</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1.5">คำอธิบายใน Pop-up 18+</label>
            <textarea
              rows={2}
              value={cfg.ageGate.description}
              onChange={(e) =>
                setCfg({ ...cfg, ageGate: { ...cfg.ageGate, description: e.target.value } })
              }
              className="xevie-input py-2.5"
            />
          </div>

          <div
            className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <div>
              <label className="block text-sm font-medium mb-1.5">ช่องทางติดต่อหลัก (เว้นว่าง = ซ่อน)</label>
              <input
                type="text"
                value={cfg.contact.primaryChannel}
                onChange={(e) =>
                  setCfg({ ...cfg, contact: { ...cfg.contact, primaryChannel: e.target.value } })
                }
                placeholder="เช่น X DM หรือ LINE OA"
                className="xevie-input text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1.5">ลิงก์ช่องทางติดต่อหลัก</label>
              <input
                type="url"
                value={cfg.contact.primaryChannelUrl}
                onChange={(e) =>
                  setCfg({
                    ...cfg,
                    contact: { ...cfg.contact, primaryChannelUrl: e.target.value },
                  })
                }
                placeholder="https://..."
                className="xevie-input text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1.5">เวลาตอบแชท (เว้นว่าง = ซ่อน)</label>
              <input
                type="text"
                value={cfg.contact.replyHours}
                onChange={(e) =>
                  setCfg({ ...cfg, contact: { ...cfg.contact, replyHours: e.target.value } })
                }
                placeholder="เช่น ทุกวัน 10:00 – 22:00 น."
                className="xevie-input text-sm"
              />
            </div>
          </div>
        </section>

        {statusMsg && (
          <p
            role="status"
            className="text-sm p-3.5 rounded-xl border"
            style={{
              backgroundColor: 'var(--success-bg)',
              borderColor: 'var(--success-border)',
              color: 'var(--success-text)',
            }}
          >
            {statusMsg}
          </p>
        )}

        <button type="submit" disabled={saving || uploading} className="btn-primary">
          <Save className="w-4 h-4" />
          <span>{saving ? 'กำลังบันทึก...' : 'บันทึกการตั้งค่าร้านทั้งหมด'}</span>
        </button>
      </form>

      {/* เปลี่ยนรหัสผ่านผู้ดูแล */}
      <form onSubmit={handleChangePassword} className="xevie-card p-6 sm:p-7 space-y-4">
        <h2 className="text-lg font-medium flex items-center gap-2">
          <KeyRound className="w-5 h-5" style={{ color: 'var(--gold-text)' }} aria-hidden="true" />
          <span>เปลี่ยนรหัสผ่านผู้ดูแลร้าน</span>
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <input
            type="password"
            required
            value={curPass}
            onChange={(e) => setCurPass(e.target.value)}
            placeholder="รหัสผ่านปัจจุบัน"
            className="xevie-input"
          />
          <input
            type="password"
            required
            minLength={8}
            value={newPass}
            onChange={(e) => setNewPass(e.target.value)}
            placeholder="รหัสผ่านใหม่ (อย่างน้อย 8 ตัวอักษร)"
            className="xevie-input"
          />
        </div>
        {passMsg && <p className="text-sm" style={{ color: 'var(--text-muted)' }}>{passMsg}</p>}
        <button type="submit" className="btn-secondary text-sm">
          อัปเดตรหัสผ่าน
        </button>
      </form>
    </div>
  );
}
