import React, { useEffect, useState } from 'react';
import {
  Calendar,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  Loader2,
  Pin,
  PinOff,
  Plus,
  RefreshCw,
  Save,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useConfirm } from '@/context/ConfirmDialogContext';
import { uploadAdminImage } from '@/utils/uploadImage';
import {
  EVENT_CATEGORY_LABELS,
  EVENT_STATUS_LABELS,
  type EventCategory,
  type EventEntry,
  type EventStatus,
} from '@/types';

interface EventFormState {
  id: number | null;
  title: string;
  category: EventCategory;
  status: EventStatus;
  description: string;
  media_url: string;
  video_embed_url: string;
  external_url: string;
  external_label: string;
  event_date_label: string;
  is_pinned: boolean;
  is_active: boolean;
  sort_order: number;
}

const EMPTY_FORM: EventFormState = {
  id: null,
  title: '',
  category: 'giveaway',
  status: 'active',
  description: '',
  media_url: '',
  video_embed_url: '',
  external_url: '',
  external_label: 'เข้าร่วมกิจกรรม',
  event_date_label: '',
  is_pinned: false,
  is_active: true,
  sort_order: 0,
};

export function AdminEventsTab({ csrfToken }: { csrfToken: string }) {
  const confirm = useConfirm();
  const [events, setEvents] = useState<EventEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState<EventFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [uploadingField, setUploadingField] = useState<'media' | 'video' | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const loadEvents = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/events');
      if (res.ok) {
        const data = await res.json();
        setEvents(Array.isArray(data.events) ? data.events : []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEvents();
  }, []);

  const handleUploadMedia = async (
    target: 'media' | 'video',
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploadingField(target);
    setMessage(null);
    const up = await uploadAdminImage(file, csrfToken);
    setUploadingField(null);
    if (up.ok) {
      if (target === 'media') {
        setForm((f) => ({ ...f, media_url: up.url }));
      } else {
        setForm((f) => ({ ...f, video_embed_url: up.url }));
      }
      setMessage('อัปโหลดไฟล์สื่อเรียบร้อยแล้ว อย่าลืมกดบันทึกอีเว้นท์นะคะ');
    } else {
      setMessage(up.error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) {
      setMessage('กรุณาระบุชื่ออีเว้นท์หรือกิจกรรม');
      return;
    }

    setSaving(true);
    setMessage(null);
    try {
      const isEdit = form.id !== null;
      const endpoint = isEdit ? `/api/admin/events/${form.id}` : '/api/admin/events';
      const method = isEdit ? 'PUT' : 'POST';

      const res = await fetch(endpoint, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-Token': csrfToken,
        },
        body: JSON.stringify({
          title: form.title.trim(),
          category: form.category,
          status: form.status,
          description: form.description.trim(),
          media_url: form.media_url.trim() || null,
          video_embed_url: form.video_embed_url.trim() || null,
          external_url: form.external_url.trim() || null,
          external_label: form.external_label.trim() || null,
          event_date_label: form.event_date_label.trim() || null,
          is_pinned: form.is_pinned,
          is_active: form.is_active,
          sort_order: Number(form.sort_order) || 0,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage(data.error || 'บันทึกอีเว้นท์ไม่สำเร็จ');
        return;
      }

      setForm(EMPTY_FORM);
      setMessage(isEdit ? 'บันทึกการแก้ไขอีเว้นท์เรียบร้อยแล้ว' : 'เพิ่มอีเว้นท์ใหม่ลงหน้าเว็บแล้ว');
      loadEvents();
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (ev: EventEntry) => {
    setForm({
      id: ev.id,
      title: ev.title,
      category: ev.category,
      status: ev.status,
      description: ev.description,
      media_url: ev.media_url || '',
      video_embed_url: ev.video_embed_url || '',
      external_url: ev.external_url || '',
      external_label: ev.external_label || '',
      event_date_label: ev.event_date_label || '',
      is_pinned: ev.is_pinned,
      is_active: ev.is_active,
      sort_order: ev.sort_order,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const quickToggle = async (ev: EventEntry, patch: { is_pinned?: boolean; is_active?: boolean }) => {
    setMessage(null);
    const res = await fetch(`/api/admin/events/${ev.id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRF-Token': csrfToken,
      },
      body: JSON.stringify({
        ...ev,
        ...patch,
      }),
    });
    if (res.ok) {
      setMessage('อัปเดตสถานะอีเว้นท์แล้ว');
      loadEvents();
    }
  };

  const handleDelete = async (ev: EventEntry) => {
    const ok = await confirm({
      title: 'ลบอีเว้นท์นี้ถาวร?',
      message: `ต้องการลบ "${ev.title}" ออกจากโซนอีเว้นท์ใช่หรือไม่?`,
      confirmText: 'ลบอีเว้นท์',
      cancelText: 'ยกเลิก',
      tone: 'danger',
    });
    if (!ok) return;

    const res = await fetch(`/api/admin/events/${ev.id}`, {
      method: 'DELETE',
      headers: { 'X-CSRF-Token': csrfToken },
    });
    if (res.ok) {
      if (form.id === ev.id) setForm(EMPTY_FORM);
      setMessage('ลบอีเว้นท์เรียบร้อยแล้ว');
      loadEvents();
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-medium m-0">จัดการโซนอีเว้นท์ คลิป &amp; แจกของ (/events)</h2>
          <p className="text-xs mt-1 m-0" style={{ color: 'var(--text-muted)' }}>
            เพิ่มภาพโปสเตอร์กิจกรรมคืนยอดโดเนท แปะคลิป YouTube/MP4 หรือใส่ลิงก์ไปเว็บภายนอกได้อิสระ
          </p>
        </div>
        <button
          type="button"
          onClick={loadEvents}
          disabled={loading}
          className="btn-ghost text-sm px-4"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          <span>รีเฟรช</span>
        </button>
      </div>

      {message && (
        <div
          className="p-3.5 rounded-xl text-sm border"
          style={{
            background: 'var(--surface-alt)',
            borderColor: 'var(--border)',
            color: 'var(--cream)',
          }}
        >
          {message}
        </div>
      )}

      {/* ฟอร์มเพิ่ม / แก้ไขอีเว้นท์ */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl p-5 sm:p-6 border space-y-4"
        style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
      >
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-base font-semibold m-0">
            {form.id ? `แก้ไขอีเว้นท์ #${form.id}` : 'เพิ่มอีเว้นท์ / คลิป / กิจกรรมแจกของใหม่'}
          </h3>
          {form.id && (
            <button
              type="button"
              onClick={() => setForm(EMPTY_FORM)}
              className="btn-ghost text-xs !min-h-[34px] px-3"
            >
              <X className="w-3.5 h-3.5" />
              <span>ยกเลิกการแก้ไข</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <label className="block text-xs font-medium mb-1">ชื่ออีเว้นท์ / หัวข้อกิจกรรม *</label>
            <input
              type="text"
              required
              maxLength={160}
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              placeholder="เช่น คืนยอดโดเนทเดือนนี้ — สุ่มแจกสแตนดี้และพวงกุญแจ!"
              className="xevie-input"
            />
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">หมวดหมู่</label>
            <select
              value={form.category}
              onChange={(e) =>
                setForm((f) => ({ ...f, category: e.target.value as EventCategory }))
              }
              className="xevie-input"
            >
              {(Object.keys(EVENT_CATEGORY_LABELS) as EventCategory[]).map((k) => (
                <option key={k} value={k}>
                  {EVENT_CATEGORY_LABELS[k]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">สถานะกิจกรรม</label>
            <select
              value={form.status}
              onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as EventStatus }))}
              className="xevie-input"
            >
              {(Object.keys(EVENT_STATUS_LABELS) as EventStatus[]).map((k) => (
                <option key={k} value={k}>
                  {EVENT_STATUS_LABELS[k]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">ช่วงเวลา / วันที่จัด (ไม่บังคับ)</label>
            <input
              type="text"
              maxLength={80}
              value={form.event_date_label}
              onChange={(e) => setForm((f) => ({ ...f, event_date_label: e.target.value }))}
              placeholder="เช่น วันนี้ – 30 พ.ย. 2569 หรือ ประกาศผลวันศุกร์ 20:00 น."
              className="xevie-input"
            />
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">ลำดับการแสดงผล (เลขน้อยขึ้นก่อน)</label>
            <input
              type="number"
              min={0}
              max={9999}
              value={form.sort_order}
              onChange={(e) =>
                setForm((f) => ({ ...f, sort_order: Number(e.target.value) || 0 }))
              }
              className="xevie-input"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-medium mb-1">รายละเอียด / กติกาการร่วมสนุก</label>
            <textarea
              rows={3}
              maxLength={2000}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="อธิบายของรางวัล กติกาการเข้าร่วม หรือรายละเอียดคลิป..."
              className="xevie-input resize-y"
            />
          </div>

          {/* อัปโหลดภาพโปสเตอร์ */}
          <div className="space-y-1.5">
            <label className="block text-xs font-medium">ภาพโปสเตอร์อีเว้นท์ / ภาพของรางวัล</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={form.media_url}
                onChange={(e) => setForm((f) => ({ ...f, media_url: e.target.value }))}
                placeholder="/media/images/... หรือวางลิงก์ https://"
                className="xevie-input flex-1"
              />
              <label className="btn-ghost !min-h-[44px] px-3.5 text-xs cursor-pointer shrink-0">
                {uploadingField === 'media' ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Upload className="w-4 h-4" />
                )}
                <span>อัปโหลดภาพ</span>
                <input
                  type="file"
                  accept="image/*,video/mp4,video/webm,video/quicktime,.mov"
                  className="hidden"
                  onChange={(e) => handleUploadMedia('media', e)}
                />
              </label>
            </div>
          </div>

          {/* ลิงก์คลิป YouTube หรืออัปโหลดคลิปสั้น */}
          <div className="space-y-1.5">
            <label className="block text-xs font-medium">
              ลิงก์คลิป (YouTube / Shorts / MP4 / TikTok)
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={form.video_embed_url}
                onChange={(e) => setForm((f) => ({ ...f, video_embed_url: e.target.value }))}
                placeholder="https://youtu.be/... หรืออัปโหลดคลิป MP4/WebM"
                className="xevie-input flex-1"
              />
              <label className="btn-ghost !min-h-[44px] px-3.5 text-xs cursor-pointer shrink-0">
                {uploadingField === 'video' ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Upload className="w-4 h-4" />
                )}
                <span>อัปโหลดคลิป</span>
                <input
                  type="file"
                  accept="video/mp4,video/webm,video/quicktime,.mov"
                  className="hidden"
                  onChange={(e) => handleUploadMedia('video', e)}
                />
              </label>
            </div>
          </div>

          {/* ลิงก์ไปเว็บภายนอก */}
          <div>
            <label className="block text-xs font-medium mb-1">
              ลิงก์ไปเว็บภายนอก (วงล้อสุ่ม / Google Form / Discord / X)
            </label>
            <input
              type="url"
              value={form.external_url}
              onChange={(e) => setForm((f) => ({ ...f, external_url: e.target.value }))}
              placeholder="https://..."
              className="xevie-input"
            />
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">ข้อความบนปุ่มลิงก์ภายนอก</label>
            <input
              type="text"
              maxLength={60}
              value={form.external_label}
              onChange={(e) => setForm((f) => ({ ...f, external_label: e.target.value }))}
              placeholder="เช่น เข้าร่วมสุ่มแจกของ, ไปหน้าฟอร์ม, ดูโพสต์ต้นทาง"
              className="xevie-input"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-5 pt-1 text-sm">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={form.is_pinned}
              onChange={(e) => setForm((f) => ({ ...f, is_pinned: e.target.checked }))}
              className="accent-[var(--pink)] w-4 h-4"
            />
            <span>ปักหมุดเป็นอีเว้นท์แนะนำด้านบน</span>
          </label>

          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={(e) => setForm((f) => ({ ...f, is_active: e.target.checked }))}
              className="accent-[var(--pink)] w-4 h-4"
            />
            <span>เปิดแสดงบนหน้าเว็บ</span>
          </label>
        </div>

        <div className="pt-2">
          <button type="submit" disabled={saving} className="btn-primary text-sm px-6">
            {form.id ? <Save className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            <span>{saving ? 'กำลังบันทึก...' : form.id ? 'บันทึกการแก้ไข' : 'เพิ่มอีเว้นท์ลงหน้าเว็บ'}</span>
          </button>
        </div>
      </form>

      {/* รายการอีเว้นท์ที่มีอยู่ */}
      <div className="space-y-3">
        <h3 className="text-base font-semibold m-0">รายการอีเว้นท์ทั้งหมด ({events.length})</h3>
        {loading ? (
          <div className="py-8 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
            กำลังโหลดรายการอีเว้นท์...
          </div>
        ) : events.length === 0 ? (
          <div
            className="p-8 rounded-2xl text-center border text-sm"
            style={{
              background: 'var(--surface)',
              borderColor: 'var(--border)',
              color: 'var(--text-muted)',
            }}
          >
            ยังไม่มีอีเว้นท์ในระบบ
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {events.map((ev) => (
              <div
                key={ev.id}
                className="rounded-2xl p-4 border flex flex-col justify-between gap-3"
                style={{
                  background: 'var(--surface)',
                  borderColor: ev.is_pinned ? 'var(--gold)' : 'var(--border)',
                  opacity: ev.is_active ? 1 : 0.62,
                }}
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5 text-xs">
                      <span
                        className="px-2 py-0.5 rounded-full font-medium"
                        style={{
                          background: 'rgba(255,111,192,0.16)',
                          color: 'var(--pink-soft)',
                        }}
                      >
                        {EVENT_CATEGORY_LABELS[ev.category]}
                      </span>
                      <span
                        className="px-2 py-0.5 rounded-full"
                        style={{
                          background: 'rgba(255,255,255,0.08)',
                          color: 'var(--cream)',
                        }}
                      >
                        {EVENT_STATUS_LABELS[ev.status]}
                      </span>
                      {ev.is_pinned && (
                        <span
                          className="px-2 py-0.5 rounded-full font-semibold"
                          style={{
                            background: 'rgba(240,207,138,0.2)',
                            color: 'var(--gold)',
                          }}
                        >
                          ปักหมุด
                        </span>
                      )}
                      {!ev.is_active && (
                        <span
                          className="px-2 py-0.5 rounded-full"
                          style={{
                            background: 'var(--danger-bg)',
                            color: 'var(--danger-text)',
                          }}
                        >
                          ซ่อนอยู่
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        title="แก้ไข"
                        onClick={() => startEdit(ev)}
                        className="p-1.5 rounded-lg border cursor-pointer hover:bg-white/10"
                        style={{ borderColor: 'var(--border)', color: 'var(--cream)' }}
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        title={ev.is_pinned ? 'เลิกปักหมุด' : 'ปักหมุด'}
                        onClick={() => quickToggle(ev, { is_pinned: !ev.is_pinned })}
                        className="p-1.5 rounded-lg border cursor-pointer hover:bg-white/10"
                        style={{
                          borderColor: ev.is_pinned ? 'var(--gold)' : 'var(--border)',
                          color: ev.is_pinned ? 'var(--gold)' : 'var(--text-muted)',
                        }}
                      >
                        {ev.is_pinned ? (
                          <PinOff className="w-3.5 h-3.5" />
                        ) : (
                          <Pin className="w-3.5 h-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        title={ev.is_active ? 'ซ่อนจากหน้าเว็บ' : 'เปิดแสดงบนหน้าเว็บ'}
                        onClick={() => quickToggle(ev, { is_active: !ev.is_active })}
                        className="p-1.5 rounded-lg border cursor-pointer hover:bg-white/10"
                        style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}
                      >
                        {ev.is_active ? (
                          <EyeOff className="w-3.5 h-3.5" />
                        ) : (
                          <Eye className="w-3.5 h-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        title="ลบ"
                        onClick={() => handleDelete(ev)}
                        className="p-1.5 rounded-lg border cursor-pointer hover:bg-red-500/20"
                        style={{
                          borderColor: 'var(--danger-border)',
                          color: 'var(--danger-text)',
                        }}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <h4 className="m-0 text-base font-semibold">{ev.title}</h4>
                  {ev.event_date_label && (
                    <div
                      className="text-xs flex items-center gap-1"
                      style={{ color: 'var(--gold)' }}
                    >
                      <Calendar className="w-3.5 h-3.5" />
                      <span>{ev.event_date_label}</span>
                    </div>
                  )}
                  {ev.description && (
                    <p
                      className="m-0 text-xs line-clamp-3 whitespace-pre-wrap"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {ev.description}
                    </p>
                  )}
                </div>

                <div
                  className="pt-2 border-t flex flex-wrap items-center gap-3 text-xs"
                  style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}
                >
                  {ev.media_url && <span>🖼️ มีภาพ</span>}
                  {ev.video_embed_url && <span>🎬 มีคลิป</span>}
                  {ev.external_url && (
                    <a
                      href={ev.external_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 hover:underline"
                    >
                      <ExternalLink className="w-3 h-3" />
                      <span>{ev.external_label || 'ลิงก์ภายนอก'}</span>
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
