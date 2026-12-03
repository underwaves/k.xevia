import React, { useEffect, useState } from 'react';
import {
  Eye,
  EyeOff,
  Heart,
  MessageCircleHeart,
  Pin,
  PinOff,
  RefreshCw,
  Save,
  Trash2,
} from 'lucide-react';
import { useConfirm } from '@/context/ConfirmDialogContext';
import type { FanNote } from '@/types';
import { NOTE_STICKERS, NOTE_THEMES } from '@/pages/FanNotesPage';

const STICKER_EMOJI = new Map(NOTE_STICKERS.map((s) => [s.id, s.emoji]));

export function AdminFanNotesTab({ csrfToken }: { csrfToken: string }) {
  const confirm = useConfirm();
  const [notes, setNotes] = useState<FanNote[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);
  const [replyDrafts, setReplyDrafts] = useState<Record<number, string>>({});
  const [busyId, setBusyId] = useState<number | null>(null);

  const loadNotes = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/fan-notes');
      if (res.ok) {
        const data = await res.json();
        const list: FanNote[] = Array.isArray(data.notes) ? data.notes : [];
        setNotes(list);
        const drafts: Record<number, string> = {};
        for (const n of list) {
          drafts[n.id] = n.xevie_reply || '';
        }
        setReplyDrafts(drafts);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotes();
  }, []);

  const patchNote = async (
    id: number,
    payload: { is_pinned?: boolean; is_hidden?: boolean; xevie_reply?: string | null },
    successMsg: string
  ) => {
    setBusyId(id);
    setMessage(null);
    try {
      const res = await fetch(`/api/admin/fan-notes/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-Token': csrfToken,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage(data.error || 'อัปเดตโน้ตไม่สำเร็จ');
        return;
      }
      if (data.note) {
        setNotes((prev) =>
          prev
            .map((n) => (n.id === id ? data.note : n))
            .sort((a, b) => {
              if (a.is_pinned !== b.is_pinned) return a.is_pinned ? -1 : 1;
              return b.id - a.id;
            })
        );
      }
      setMessage(successMsg);
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (note: FanNote) => {
    const ok = await confirm({
      title: 'ลบโน้ตแฟนคลับนี้ถาวร?',
      message: `ต้องการลบโน้ตจาก "${note.author_name}" ออกจากระบบถาวรใช่หรือไม่? การกระทำนี้ไม่สามารถย้อนกลับได้`,
      confirmText: 'ลบถาวร',
      cancelText: 'ยกเลิก',
      tone: 'danger',
    });
    if (!ok) return;

    setBusyId(note.id);
    setMessage(null);
    try {
      const res = await fetch(`/api/admin/fan-notes/${note.id}`, {
        method: 'DELETE',
        headers: { 'X-CSRF-Token': csrfToken },
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setMessage(data.error || 'ลบโน้ตไม่สำเร็จ');
        return;
      }
      setNotes((prev) => prev.filter((n) => n.id !== note.id));
      setMessage('ลบโน้ตออกจากระบบแล้ว');
    } finally {
      setBusyId(null);
    }
  };

  const visibleCount = notes.filter((n) => !n.is_hidden).length;
  const pinnedCount = notes.filter((n) => n.is_pinned).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-medium m-0">จัดการบอร์ดโน้ตแฟนคลับ (/notes)</h2>
          <p className="text-xs mt-1 m-0" style={{ color: 'var(--text-muted)' }}>
            ทั้งหมด {notes.length} ใบ · แสดงสาธารณะ {visibleCount} ใบ · ปักหมุด {pinnedCount} ใบ
          </p>
        </div>
        <button
          type="button"
          onClick={loadNotes}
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

      {loading ? (
        <div className="py-12 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
          กำลังโหลดรายการโน้ตแฟนคลับ...
        </div>
      ) : notes.length === 0 ? (
        <div
          className="p-10 rounded-2xl text-center border text-sm"
          style={{
            background: 'var(--surface)',
            borderColor: 'var(--border)',
            color: 'var(--text-muted)',
          }}
        >
          ยังไม่มีข้อความจากแฟนคลับบนบอร์ด
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {notes.map((note) => {
            const theme = NOTE_THEMES[note.color] || NOTE_THEMES.pink;
            const emoji = STICKER_EMOJI.get(note.sticker) || '🌹';
            const isBusy = busyId === note.id;
            const draft = replyDrafts[note.id] ?? '';

            return (
              <div
                key={note.id}
                className="rounded-2xl p-4 sm:p-5 border space-y-3.5"
                style={{
                  background: 'var(--surface)',
                  borderColor: note.is_hidden
                    ? 'rgba(255, 128, 168, 0.35)'
                    : note.is_pinned
                      ? 'var(--gold)'
                      : 'var(--border)',
                  opacity: note.is_hidden ? 0.68 : 1,
                }}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-8 h-8 rounded-full inline-flex items-center justify-center shrink-0 text-sm border border-white/25"
                      style={{ background: theme.swatch }}
                    >
                      {emoji}
                    </span>
                    <div className="min-w-0">
                      <div className="font-semibold text-sm truncate flex items-center gap-2">
                        <span>{note.author_name}</span>
                        {note.is_pinned && (
                          <span
                            className="px-2 py-0.5 rounded-full text-[11px] font-semibold"
                            style={{
                              background: 'rgba(240, 207, 138, 0.16)',
                              color: 'var(--gold)',
                            }}
                          >
                            ปักหมุด
                          </span>
                        )}
                        {note.is_hidden && (
                          <span
                            className="px-2 py-0.5 rounded-full text-[11px] font-semibold"
                            style={{
                              background: 'var(--danger-bg)',
                              color: 'var(--danger-text)',
                            }}
                          >
                            ซ่อนอยู่
                          </span>
                        )}
                      </div>
                      <div
                        className="text-xs flex items-center gap-2.5 mt-0.5"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        <span>#{note.id}</span>
                        <span>·</span>
                        <span>{note.created_at}</span>
                        <span>·</span>
                        <span className="inline-flex items-center gap-1">
                          <Heart className="w-3 h-3 text-[var(--pink)]" />
                          {note.likes_count}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      disabled={isBusy}
                      title={note.is_pinned ? 'เลิกปักหมุด' : 'ปักหมุดไว้บนสุด'}
                      onClick={() =>
                        patchNote(
                          note.id,
                          { is_pinned: !note.is_pinned },
                          note.is_pinned ? 'เลิกปักหมุดโน้ตแล้ว' : 'ปักหมุดโน้ตไว้ด้านบนแล้ว'
                        )
                      }
                      className="p-2 rounded-lg border cursor-pointer hover:bg-white/10 transition-colors"
                      style={{
                        borderColor: note.is_pinned ? 'var(--gold)' : 'var(--border)',
                        color: note.is_pinned ? 'var(--gold)' : 'var(--text-muted)',
                      }}
                    >
                      {note.is_pinned ? <PinOff className="w-4 h-4" /> : <Pin className="w-4 h-4" />}
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      title={note.is_hidden ? 'แสดงโน้ตบนบอร์ด' : 'ซ่อนโน้ตจากสาธารณะ'}
                      onClick={() =>
                        patchNote(
                          note.id,
                          { is_hidden: !note.is_hidden },
                          note.is_hidden ? 'เปิดแสดงโน้ตบนบอร์ดแล้ว' : 'ซ่อนโน้ตจากสาธารณะแล้ว'
                        )
                      }
                      className="p-2 rounded-lg border cursor-pointer hover:bg-white/10 transition-colors"
                      style={{
                        borderColor: 'var(--border)',
                        color: note.is_hidden ? 'var(--pink-soft)' : 'var(--text-muted)',
                      }}
                    >
                      {note.is_hidden ? (
                        <Eye className="w-4 h-4" />
                      ) : (
                        <EyeOff className="w-4 h-4" />
                      )}
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      title="ลบโน้ตถาวร"
                      onClick={() => handleDelete(note)}
                      className="p-2 rounded-lg border cursor-pointer hover:bg-red-500/20 transition-colors"
                      style={{
                        borderColor: 'var(--danger-border)',
                        color: 'var(--danger-text)',
                      }}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* ข้อความโน้ต */}
                <div
                  className="p-3.5 rounded-xl text-sm leading-relaxed whitespace-pre-wrap break-words"
                  style={{
                    background: 'var(--surface-alt)',
                    border: '1px solid var(--border-subtle)',
                    color: 'var(--cream)',
                  }}
                >
                  {note.message}
                </div>

                {/* ช่องให้เซวี่ตอบกลับ */}
                <div className="space-y-2">
                  <label
                    htmlFor={`reply-${note.id}`}
                    className="text-xs font-medium flex items-center gap-1.5"
                    style={{ color: 'var(--pink-soft)' }}
                  >
                    <MessageCircleHeart className="w-3.5 h-3.5" />
                    <span>ข้อความตอบกลับจากเซวี่ (เว้นว่างเพื่อลบคำตอบ)</span>
                  </label>
                  <div className="flex gap-2">
                    <input
                      id={`reply-${note.id}`}
                      type="text"
                      maxLength={240}
                      value={draft}
                      onChange={(e) =>
                        setReplyDrafts((prev) => ({ ...prev, [note.id]: e.target.value }))
                      }
                      placeholder="พิมพ์คำตอบกลับให้แฟนคลับ..."
                      className="xevie-input !py-2 text-sm flex-1"
                    />
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        patchNote(
                          note.id,
                          { xevie_reply: draft.trim() || null },
                          draft.trim() ? 'บันทึกคำตอบกลับจากเซวี่แล้ว' : 'ลบคำตอบกลับแล้ว'
                        )
                      }
                      className="btn-primary !min-h-[42px] px-4 text-xs shrink-0"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>บันทึก</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
