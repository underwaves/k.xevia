import React, { useEffect, useState } from 'react';
import { Plus, Save, Trash2, Upload, Image as ImageIcon, Loader2 } from 'lucide-react';
import { useConfirm } from '@/context/ConfirmDialogContext';
import type { CreditEntry } from '@/types';

export function AdminCreditsTab({
  csrfToken,
  onOpenArtTab,
}: {
  csrfToken: string;
  onOpenArtTab?: () => void;
}) {
  const confirm = useConfirm();
  const [credits, setCredits] = useState<CreditEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [newRole, setNewRole] = useState('');
  const [newArtist, setNewArtist] = useState('');
  const [newUrl, setNewUrl] = useState('');
  const [newImageUrl, setNewImageUrl] = useState('');
  const [uploadingId, setUploadingId] = useState<number | 'new' | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const loadCredits = async () => {
    setLoading(true);
    const res = await fetch('/api/admin/credits');
    if (res.ok) {
      const data = await res.json();
      setCredits(data.credits || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadCredits();
  }, []);

  const handleUploadImage = async (
    target: number | 'new',
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingId(target);
    setMessage(null);
    const fd = new FormData();
    fd.append('file', file);
    try {
      const res = await fetch('/api/admin/upload/image', {
        method: 'POST',
        headers: { 'X-CSRF-Token': csrfToken },
        body: fd,
      });
      const data = await res.json();
      setUploadingId(null);
      if (res.ok && data.url) {
        if (target === 'new') {
          setNewImageUrl(data.url);
        } else {
          updateLocal(target, { image_url: data.url });
        }
        setMessage('อัปโหลดรูปภาพสำเร็จ อย่าลืมกดบันทึกรายการ');
      } else {
        setMessage(data.error || 'อัปโหลดรูปไม่สำเร็จ');
      }
    } catch (err: any) {
      setUploadingId(null);
      setMessage(err.message || 'เกิดข้อผิดพลาดในการเชื่อมต่อ');
    } finally {
      e.target.value = '';
    }
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    if (!newRole.trim()) return;
    const res = await fetch('/api/admin/credits', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRF-Token': csrfToken,
      },
      body: JSON.stringify({
        role: newRole.trim(),
        artist_name: newArtist.trim() || null,
        profile_url: newUrl.trim() || null,
        image_url: newImageUrl.trim() || null,
        sort_order: credits.length + 1,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setMessage(data.error || 'เพิ่มเครดิตไม่สำเร็จ');
      return;
    }
    setNewRole('');
    setNewArtist('');
    setNewUrl('');
    setNewImageUrl('');
    setMessage('เพิ่มรายการเครดิตเรียบร้อยแล้ว');
    loadCredits();
  };

  const handleSaveRow = async (entry: CreditEntry) => {
    setMessage(null);
    const res = await fetch(`/api/admin/credits/${entry.id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRF-Token': csrfToken,
      },
      body: JSON.stringify(entry),
    });
    const data = await res.json();
    if (!res.ok) {
      setMessage(data.error || 'บันทึกไม่สำเร็จ');
      return;
    }
    setMessage('บันทึกเครดิตเรียบร้อยแล้ว');
    loadCredits();
  };

  const handleDeleteRow = async (id: number) => {
    const ok = await confirm({
      title: 'ยืนยันการลบรายการเครดิต',
      message: 'ต้องการลบรายการเครดิตศิลปินนี้ออกจากหน้าเว็บใช่หรือไม่?',
      confirmText: 'ลบรายการ',
    });
    if (!ok) return;
    await fetch(`/api/admin/credits/${id}`, {
      method: 'DELETE',
      headers: { 'X-CSRF-Token': csrfToken },
    });
    loadCredits();
  };

  const updateLocal = (id: number, patch: Partial<CreditEntry>) => {
    setCredits((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  };

  return (
    <div className="space-y-6">
      {onOpenArtTab && (
        <div
          className="xevie-card p-4 sm:px-5 flex flex-wrap items-center justify-between gap-3"
          style={{ borderColor: 'rgba(240, 207, 138, 0.35)' }}
        >
          <p className="m-0 text-xs sm:text-sm" style={{ color: 'var(--text-muted)' }}>
            ต้องการเพิ่ม แก้ไข หรือจัดเรียงรูปภาพในส่วน{' '}
            <strong style={{ color: 'var(--cream)' }}>คลังผลงานอาร์ตของเซวี่ (Official Art Archive)</strong>{' '}
            สามารถจัดการได้ที่แท็บคลังผลงานอาร์ตโดยตรง
          </p>
          <button
            type="button"
            onClick={onOpenArtTab}
            className="btn-secondary text-xs px-4 min-h-[38px]"
          >
            จัดการคลังผลงานอาร์ต →
          </button>
        </div>
      )}

      <form onSubmit={handleAdd} className="xevie-card p-5 sm:p-6 space-y-4">
        <h2 className="text-lg font-medium">เพิ่มบทบาทเครดิตนักวาด</h2>
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
          <div className="md:col-span-3">
            <input
              type="text"
              required
              value={newRole}
              onChange={(e) => setNewRole(e.target.value)}
              placeholder="บทบาท เช่น ออกแบบตัวละคร"
              className="xevie-input text-sm"
            />
          </div>
          <div className="md:col-span-3">
            <input
              type="text"
              value={newArtist}
              onChange={(e) => setNewArtist(e.target.value)}
              placeholder="ชื่อนักวาด (เว้นว่างได้เพื่อแสดงรอข้อมูล)"
              className="xevie-input text-sm"
            />
          </div>
          <div className="md:col-span-3">
            <input
              type="url"
              value={newUrl}
              onChange={(e) => setNewUrl(e.target.value)}
              placeholder="https://... (ลิงก์โปรไฟล์ ไม่บังคับ)"
              className="xevie-input text-sm"
            />
          </div>
          <div className="md:col-span-3 flex items-center gap-2">
            <input
              type="text"
              value={newImageUrl}
              onChange={(e) => setNewImageUrl(e.target.value)}
              placeholder="URL รูปภาพ / ผลงาน"
              className="xevie-input text-sm flex-1 min-w-0"
            />
            <label className="btn-secondary text-xs shrink-0 cursor-pointer flex items-center gap-1.5 px-3 py-2">
              {uploadingId === 'new' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Upload className="w-3.5 h-3.5" />
              )}
              <span>{uploadingId === 'new' ? 'กำลังส่ง...' : 'อัปโหลด'}</span>
              <input
                type="file"
                accept="image/*"
                disabled={Boolean(uploadingId)}
                onChange={(e) => handleUploadImage('new', e)}
                className="sr-only"
              />
            </label>
          </div>
        </div>

        {newImageUrl && (
          <div className="flex items-center gap-3 p-2.5 rounded-xl border border-white/10 bg-[#0d0414] max-w-md">
            <img
              src={newImageUrl}
              alt="ตัวอย่างรูปภาพ"
              className="w-10 h-10 rounded-lg object-cover border border-white/10 shrink-0"
            />
            <span className="text-xs font-mono truncate text-[var(--pink-soft)] flex-1">
              {newImageUrl}
            </span>
            <button
              type="button"
              onClick={() => setNewImageUrl('')}
              className="text-xs text-rose-300 hover:underline cursor-pointer"
            >
              ล้าง
            </button>
          </div>
        )}

        <button type="submit" className="btn-primary text-sm">
          <Plus className="w-4 h-4" /> เพิ่มรายการเครดิต
        </button>
      </form>

      {message && (
        <p
          role="status"
          className="text-sm p-3.5 rounded-xl border"
          style={{
            backgroundColor: 'var(--success-bg)',
            borderColor: 'var(--success-border)',
            color: 'var(--success-text)',
          }}
        >
          {message}
        </p>
      )}

      {loading ? (
        <div className="xevie-card p-8 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
          กำลังโหลด...
        </div>
      ) : (
        <div className="space-y-3">
          {credits.map((entry) => (
            <div
              key={entry.id}
              className="xevie-card p-4 sm:p-5 grid grid-cols-1 md:grid-cols-12 gap-3 items-center"
            >
              {/* ภาพตัวอย่าง */}
              <div className="md:col-span-1 flex items-center justify-center">
                <div className="w-12 h-12 rounded-xl overflow-hidden border border-white/10 bg-[#0d0516] shrink-0 flex items-center justify-center">
                  {entry.image_url ? (
                    <img
                      src={entry.image_url}
                      alt={entry.artist_name || entry.role}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <ImageIcon className="w-5 h-5 opacity-40 text-[var(--pink-soft)]" />
                  )}
                </div>
              </div>

              {/* บทบาท */}
              <div className="md:col-span-3">
                <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-muted)' }}>
                  บทบาท
                </label>
                <input
                  type="text"
                  value={entry.role}
                  onChange={(e) => updateLocal(entry.id, { role: e.target.value })}
                  className="xevie-input text-sm"
                />
              </div>

              {/* ชื่อนักวาด */}
              <div className="md:col-span-2">
                <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-muted)' }}>
                  ชื่อนักวาด (ว่าง = รอข้อมูล)
                </label>
                <input
                  type="text"
                  value={entry.artist_name || ''}
                  onChange={(e) => updateLocal(entry.id, { artist_name: e.target.value || null })}
                  placeholder="รอข้อมูลจากลูกค้า"
                  className="xevie-input text-sm"
                />
              </div>

              {/* ลิงก์โปรไฟล์ */}
              <div className="md:col-span-2">
                <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-muted)' }}>
                  ลิงก์โปรไฟล์
                </label>
                <input
                  type="url"
                  value={entry.profile_url || ''}
                  onChange={(e) => updateLocal(entry.id, { profile_url: e.target.value || null })}
                  placeholder="https://..."
                  className="xevie-input text-sm"
                />
              </div>

              {/* รูปภาพประจำรายการ + ปุ่มอัปโหลด */}
              <div className="md:col-span-2">
                <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-muted)' }}>
                  รูปภาพ (URL หรืออัปโหลด)
                </label>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={entry.image_url || ''}
                    onChange={(e) => updateLocal(entry.id, { image_url: e.target.value || null })}
                    placeholder="/media/..."
                    className="xevie-input text-sm flex-1 min-w-0"
                  />
                  <label className="btn-secondary text-xs shrink-0 cursor-pointer px-2.5 py-1.5 flex items-center justify-center">
                    {uploadingId === entry.id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Upload className="w-3.5 h-3.5" />
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      disabled={Boolean(uploadingId)}
                      onChange={(e) => handleUploadImage(entry.id, e)}
                      className="sr-only"
                    />
                  </label>
                </div>
              </div>

              {/* ปุ่มบันทึก & ลบ */}
              <div className="md:col-span-2 flex gap-2 justify-end pt-2 md:pt-0">
                <button
                  type="button"
                  onClick={() => handleSaveRow(entry)}
                  className="btn-secondary text-xs px-3.5 py-2 flex items-center gap-1.5"
                >
                  <Save className="w-3.5 h-3.5" /> บันทึก
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteRow(entry.id)}
                  aria-label="ลบเครดิต"
                  className="btn-icon"
                  style={{ color: 'var(--danger-text)' }}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
