import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Heart,
  Pin,
  Plus,
  RefreshCw,
  Send,
  Sparkles,
  StickyNote,
  X,
} from 'lucide-react';
import type { FanNote, FanNoteColor, FanNoteSticker } from '@/types';
import { SectionFloralDivider, SpiritFlame } from '@/components/GhostBrideOrnaments';

interface NoteTheme {
  id: FanNoteColor;
  label: string;
  paperBg: string;
  paperGradient: string;
  foldColor: string;
  ink: string;
  mutedInk: string;
  border: string;
  pinBg: string;
  swatch: string;
  replyBg: string;
  replyBorder: string;
}

export const NOTE_THEMES: Record<FanNoteColor, NoteTheme> = {
  pink: {
    id: 'pink',
    label: 'ชมพูกุหลาบ',
    paperBg: '#ffe3f1',
    paperGradient: 'linear-gradient(155deg, #fff0f8 0%, #ffe0f0 60%, #ffd2ea 100%)',
    foldColor: '#f3b4d5',
    ink: '#2b0f26',
    mutedInk: '#78416c',
    border: 'rgba(232, 107, 175, 0.42)',
    pinBg: '#ff5eb5',
    swatch: '#ffb3de',
    replyBg: 'rgba(255, 111, 192, 0.14)',
    replyBorder: 'rgba(220, 68, 152, 0.35)',
  },
  cream: {
    id: 'cream',
    label: 'งาช้างห้องหอ',
    paperBg: '#fff6e5',
    paperGradient: 'linear-gradient(155deg, #fffbf2 0%, #fff4df 60%, #fae8c8 100%)',
    foldColor: '#e7cfa2',
    ink: '#2b1b14',
    mutedInk: '#7c5d49',
    border: 'rgba(214, 172, 104, 0.45)',
    pinBg: '#e4a94b',
    swatch: '#fff1d4',
    replyBg: 'rgba(214, 160, 74, 0.14)',
    replyBorder: 'rgba(196, 138, 48, 0.36)',
  },
  blue: {
    id: 'blue',
    label: 'ฟ้าวิญญาณ',
    paperBg: '#e2f3ff',
    paperGradient: 'linear-gradient(155deg, #f2f9ff 0%, #e1f2ff 60%, #cde7ff 100%)',
    foldColor: '#a8d3f7',
    ink: '#10243a',
    mutedInk: '#47688a',
    border: 'rgba(110, 178, 238, 0.45)',
    pinBg: '#5eb3ff',
    swatch: '#a8d8ff',
    replyBg: 'rgba(94, 179, 255, 0.15)',
    replyBorder: 'rgba(72, 148, 224, 0.36)',
  },
  lavender: {
    id: 'lavender',
    label: 'ม่วงราตรี',
    paperBg: '#f0e4ff',
    paperGradient: 'linear-gradient(155deg, #f7f0ff 0%, #eee0ff 60%, #e1ccff 100%)',
    foldColor: '#cbb0f5',
    ink: '#231338',
    mutedInk: '#634785',
    border: 'rgba(167, 126, 232, 0.45)',
    pinBg: '#a46bff',
    swatch: '#d6bcff',
    replyBg: 'rgba(154, 102, 240, 0.14)',
    replyBorder: 'rgba(134, 82, 224, 0.36)',
  },
  gold: {
    id: 'gold',
    label: 'ทองคำสาบาน',
    paperBg: '#fcebc4',
    paperGradient: 'linear-gradient(155deg, #fff5dc 0%, #fce8bc 60%, #f5da9d 100%)',
    foldColor: '#dfc07c',
    ink: '#2e1e08',
    mutedInk: '#7b5b2a',
    border: 'rgba(216, 168, 72, 0.5)',
    pinBg: '#d99e2e',
    swatch: '#f0cf8a',
    replyBg: 'rgba(210, 152, 42, 0.14)',
    replyBorder: 'rgba(186, 128, 28, 0.38)',
  },
};

export const NOTE_STICKERS: Array<{ id: FanNoteSticker; emoji: string; label: string }> = [
  { id: 'rose', emoji: '🌹', label: 'กุหลาบ' },
  { id: 'butterfly', emoji: '🦋', label: 'ผีเสื้อ' },
  { id: 'heart', emoji: '💗', label: 'หัวใจ' },
  { id: 'ghost', emoji: '👻', label: 'วิญญาณ' },
  { id: 'ring', emoji: '💍', label: 'แหวน' },
  { id: 'sparkle', emoji: '✨', label: 'วิ้งวับ' },
  { id: 'flame', emoji: '🕯️', label: 'เทียน' },
  { id: 'skull', emoji: '💀', label: 'กะโหลก' },
];

const STICKER_MAP = new Map<FanNoteSticker, string>(NOTE_STICKERS.map((s) => [s.id, s.emoji]));
const LIKED_STORAGE_KEY = 'xevie_fan_notes_liked_v1';

function readLikedIds(): Set<number> {
  try {
    const raw = window.localStorage.getItem(LIKED_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return new Set(parsed.map((n) => Number(n)).filter((n) => Number.isInteger(n) && n > 0));
    }
  } catch {
    // ignore storage errors
  }
  return new Set();
}

function saveLikedIds(ids: Set<number>): void {
  try {
    window.localStorage.setItem(LIKED_STORAGE_KEY, JSON.stringify(Array.from(ids).slice(-500)));
  } catch {
    // ignore storage errors
  }
}

function formatNoteDate(raw: string): string {
  if (!raw) return '';
  const iso = raw.includes('T') ? raw : `${raw.replace(' ', 'T')}Z`;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return raw;
  return date.toLocaleDateString('th-TH', {
    day: 'numeric',
    month: 'short',
    year: '2-digit',
  });
}

function StickyNoteCard({
  note,
  liked,
  onLike,
  isNew = false,
  previewOnly = false,
}: {
  note: FanNote;
  liked: boolean;
  onLike?: (id: number) => void;
  isNew?: boolean;
  previewOnly?: boolean;
}) {
  const theme = NOTE_THEMES[note.color] || NOTE_THEMES.pink;
  const emoji = STICKER_MAP.get(note.sticker) || '🌹';

  return (
    <article
      className={`group relative rounded-[18px] p-5 pt-7 flex flex-col justify-between transition-all duration-300 ${
        previewOnly
          ? 'shadow-[0_18px_40px_rgba(0,0,0,0.55)]'
          : 'hover:!rotate-0 hover:-translate-y-1.5 hover:z-20 shadow-[0_14px_30px_rgba(0,0,0,0.55)] hover:shadow-[0_22px_45px_rgba(0,0,0,0.72),0_0_28px_rgba(255,111,192,0.22)]'
      } ${isNew ? 'ring-2 ring-[#ff6fc0] ring-offset-2 ring-offset-[#12071e]' : ''}`}
      style={{
        background: theme.paperGradient,
        color: theme.ink,
        border: `1px solid ${theme.border}`,
        transform: `rotate(${note.rotation}deg)`,
        minHeight: '215px',
      }}
    >
      {/* แถบเทปใส / หมุดปักด้านบน */}
      <div
        aria-hidden="true"
        className="absolute -top-2.5 left-1/2 -translate-x-1/2 w-16 h-5 rounded-sm opacity-75 pointer-events-none"
        style={{
          background:
            'linear-gradient(180deg, rgba(255,255,255,0.55), rgba(255,255,255,0.22))',
          boxShadow: '0 2px 6px rgba(0,0,0,0.16)',
          transform: 'translateX(-50%) rotate(-1.5deg)',
        }}
      />
      <div
        aria-hidden="true"
        className="absolute -top-3.5 left-1/2 -translate-x-1/2 w-8 h-8 rounded-full flex items-center justify-center text-[15px] shadow-[0_4px_10px_rgba(0,0,0,0.32)] border-2 border-white/85 select-none"
        style={{ background: theme.pinBg }}
      >
        <span>{emoji}</span>
      </div>

      {/* ป้ายปักหมุดโดยเซวี่ */}
      {note.is_pinned && (
        <div
          className="mb-2.5 inline-flex items-center gap-1 self-start px-2.5 py-0.5 rounded-full text-[11px] font-semibold tracking-wide"
          style={{
            background: '#2b0f26',
            color: '#f0cf8a',
            boxShadow: '0 2px 8px rgba(0,0,0,0.18)',
          }}
        >
          <Pin className="w-3 h-3" aria-hidden="true" />
          <span>เซวี่ปักหมุด</span>
        </div>
      )}

      {/* เนื้อหาข้อความ */}
      <p
        className="m-0 text-[15px] leading-[1.7] whitespace-pre-wrap break-words flex-1 font-medium"
        style={{ color: theme.ink }}
      >
        {note.message || 'ข้อความของคุณจะปรากฏบนกระดาษโน้ตใบนี้...'}
      </p>

      {/* ข้อความตอบกลับจากเซวี่ (ถ้ามี) */}
      {note.xevie_reply && (
        <div
          className="mt-3.5 p-2.5 rounded-xl text-[12.5px] leading-relaxed"
          style={{
            background: theme.replyBg,
            border: `1px dashed ${theme.replyBorder}`,
            color: theme.ink,
          }}
        >
          <div className="font-bold text-[11.5px] mb-0.5 flex items-center gap-1">
            <Sparkles className="w-3 h-3" aria-hidden="true" />
            <span>เซวี่ตอบกลับ:</span>
          </div>
          <p className="m-0 whitespace-pre-wrap break-words">{note.xevie_reply}</p>
        </div>
      )}

      {/* ส่วนท้ายโน้ต: ชื่อผู้ฝาก + วันที่ + ปุ่มถูกใจ */}
      <div
        className="mt-4 pt-2.5 flex items-end justify-between gap-2 border-t"
        style={{ borderColor: theme.border }}
      >
        <div className="min-w-0">
          <div
            className="text-[13.5px] font-bold truncate"
            style={{ color: theme.ink }}
            title={note.author_name}
          >
            — {note.author_name || 'ชื่อเล่นของคุณ'}
          </div>
          <div className="text-[11px] opacity-80" style={{ color: theme.mutedInk }}>
            {previewOnly ? 'ตัวอย่างก่อนแปะ' : formatNoteDate(note.created_at)}
          </div>
        </div>

        <button
          type="button"
          disabled={previewOnly}
          onClick={() => onLike && onLike(note.id)}
          aria-label={liked ? 'ถูกใจโน้ตนี้แล้ว' : 'กดถูกใจโน้ตนี้'}
          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[12px] font-semibold transition-transform ${
            previewOnly ? 'cursor-default opacity-80' : 'cursor-pointer active:scale-90 hover:scale-105'
          }`}
          style={{
            background: liked ? 'rgba(235, 64, 140, 0.18)' : 'rgba(43, 15, 38, 0.08)',
            color: liked ? '#c81e6c' : theme.mutedInk,
          }}
        >
          <Heart
            className="w-3.5 h-3.5"
            fill={liked ? '#e12d7c' : 'none'}
            stroke={liked ? '#e12d7c' : 'currentColor'}
            aria-hidden="true"
          />
          <span>{note.likes_count}</span>
        </button>
      </div>

      {/* มุมกระดาษพับด้านขวาล่าง */}
      <div
        aria-hidden="true"
        className="absolute bottom-0 right-0 w-5 h-5 pointer-events-none rounded-br-[18px]"
        style={{
          background: `linear-gradient(135deg, transparent 50%, ${theme.foldColor} 50%)`,
          opacity: 0.75,
        }}
      />
    </article>
  );
}

export function FanNotesPage() {
  const [notes, setNotes] = useState<FanNote[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [likedIds, setLikedIds] = useState<Set<number>>(() =>
    typeof window !== 'undefined' ? readLikedIds() : new Set()
  );

  // Filter & Sort
  const [filterMode, setFilterMode] = useState<'all' | 'pinned' | FanNoteColor>('all');
  const [sortMode, setSortMode] = useState<'newest' | 'likes'>('newest');

  // Composer Modal state
  const [composerOpen, setComposerOpen] = useState(false);
  const [authorName, setAuthorName] = useState('');
  const [message, setMessage] = useState('');
  const [color, setColor] = useState<FanNoteColor>('pink');
  const [sticker, setSticker] = useState<FanNoteSticker>('rose');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [justPostedId, setJustPostedId] = useState<number | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const loadNotes = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/fan-notes');
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'ไม่สามารถโหลดบอร์ดโน้ตได้ในขณะนี้');
        return;
      }
      setNotes(Array.isArray(data.notes) ? data.notes : []);
    } catch {
      setError('ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้ กรุณาลองใหม่อีกครั้ง');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotes();
  }, []);

  // ปิด modal เมื่อกด Escape
  useEffect(() => {
    if (!composerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setComposerOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [composerOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    const trimmedName = authorName.trim();
    const trimmedMessage = message.trim();
    if (!trimmedName) {
      setSubmitError('กรุณากรอกชื่อเล่นของคุณก่อนแปะโน้ตนะคะ');
      return;
    }
    if (!trimmedMessage) {
      setSubmitError('กรุณาเขียนข้อความที่อยากฝากถึงเซวี่ก่อนแปะโน้ตนะคะ');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/fan-notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          author_name: trimmedName,
          message: trimmedMessage,
          color,
          sticker,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSubmitError(data.error || 'ไม่สามารถแปะโน้ตได้ กรุณาลองใหม่อีกครั้ง');
        return;
      }

      if (data.note) {
        setNotes((prev) => {
          const pinned = prev.filter((n) => n.is_pinned);
          const normal = prev.filter((n) => !n.is_pinned);
          return [...pinned, data.note, ...normal];
        });
        setJustPostedId(data.note.id);
        window.setTimeout(() => setJustPostedId(null), 5000);
      } else {
        loadNotes();
      }

      setAuthorName('');
      setMessage('');
      setComposerOpen(false);
      setFilterMode('all');
      setSortMode('newest');
      setToast('แปะโน้ตของคุณลงบอร์ดห้องหอเรียบร้อยแล้ว! 💗');
      window.setTimeout(() => setToast(null), 4500);
    } catch {
      setSubmitError('ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้ กรุณาลองใหม่อีกครั้ง');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLike = async (noteId: number) => {
    if (likedIds.has(noteId)) return;

    const nextLiked = new Set(likedIds);
    nextLiked.add(noteId);
    setLikedIds(nextLiked);
    saveLikedIds(nextLiked);

    // Optimistic increment
    setNotes((prev) =>
      prev.map((n) => (n.id === noteId ? { ...n, likes_count: n.likes_count + 1 } : n))
    );

    try {
      const res = await fetch(`/api/fan-notes/${noteId}/like`, { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        if (typeof data.likes_count === 'number') {
          setNotes((prev) =>
            prev.map((n) => (n.id === noteId ? { ...n, likes_count: data.likes_count } : n))
          );
        }
      }
    } catch {
      // keep optimistic UI
    }
  };

  const displayedNotes = useMemo(() => {
    let list = [...notes];
    if (filterMode === 'pinned') {
      list = list.filter((n) => n.is_pinned);
    } else if (filterMode !== 'all') {
      list = list.filter((n) => n.color === filterMode);
    }

    if (sortMode === 'likes') {
      list.sort((a, b) => {
        if (a.is_pinned !== b.is_pinned) return a.is_pinned ? -1 : 1;
        if (b.likes_count !== a.likes_count) return b.likes_count - a.likes_count;
        return b.id - a.id;
      });
    } else {
      list.sort((a, b) => {
        if (a.is_pinned !== b.is_pinned) return a.is_pinned ? -1 : 1;
        return b.id - a.id;
      });
    }

    return list;
  }, [notes, filterMode, sortMode]);

  const previewNote: FanNote = {
    id: 0,
    author_name: authorName.trim() || 'ชื่อเล่นของคุณ',
    message:
      message.trim() ||
      'เขียนข้อความฝากกำลังใจ หรือบอกรักเจ้าสาวผีตรงนี้ได้เลยน้า~ 🕯️💗',
    color,
    sticker,
    rotation: -1.2,
    likes_count: 1,
    is_pinned: false,
    xevie_reply: null,
    created_at: '',
  };

  return (
    <div className="pb-20">
      {/* ส่วนหัวหน้าบอร์ดโน้ต */}
      <section className="container-dc pt-8 sm:pt-12 pb-6 text-center">
        <div className="xevie-eyebrow-italic justify-center">
          <SpiritFlame width={20} height={24} />
          <span>Ghost Bride&apos;s Sticky Board</span>
          <SpiritFlame width={20} height={24} />
        </div>

        <h1 className="mt-3 mb-0 text-[34px] sm:text-[48px] font-bold leading-tight">
          บอร์ดโน้ตห้องหอ
        </h1>

        <p
          className="mt-3 mx-auto max-w-[640px] text-[15px] sm:text-[16.5px] leading-[1.75]"
          style={{ color: 'var(--muted)' }}
        >
          ฝากข้อความ อวยพร หรือเขียนโน้ตบอกความในใจถึงเซวี่ แล้วแปะติดไว้บนผนังห้องหอให้ทุกคนได้แวะมาอ่านด้วยกัน
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => {
              setSubmitError(null);
              setComposerOpen(true);
            }}
            className="btn-p min-h-[50px] px-7 text-[16px]"
          >
            <Plus className="w-5 h-5" aria-hidden="true" />
            <span>เขียนโน้ตแปะบอร์ด</span>
          </button>

          <span
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-[14px] font-medium"
            style={{
              background: 'rgba(26, 13, 39, 0.85)',
              border: '1px solid var(--line)',
              color: 'var(--gold)',
            }}
          >
            <StickyNote className="w-4 h-4" aria-hidden="true" />
            <span>แปะแล้ว {notes.length.toLocaleString('th-TH')} ใบ</span>
          </span>
        </div>

        <div className="mt-7">
          <SectionFloralDivider />
        </div>
      </section>

      {/* แจ้งเตือนเมื่อแปะโน้ตสำเร็จ */}
      {toast && (
        <div className="container-dc mb-5">
          <div
            role="status"
            className="max-w-xl mx-auto flex items-center justify-center gap-2.5 px-5 py-3.5 rounded-2xl text-[14.5px] font-medium"
            style={{
              background: 'var(--success-bg)',
              border: '1px solid var(--success-border)',
              color: 'var(--success-text)',
            }}
          >
            <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>{toast}</span>
          </div>
        </div>
      )}

      {/* แถบตัวกรองและเรียงลำดับ */}
      <section className="container-dc mb-6">
        <div
          className="rounded-2xl p-3.5 sm:p-4 flex flex-col md:flex-row md:items-center justify-between gap-3"
          style={{
            background: 'rgba(22, 10, 34, 0.82)',
            border: '1px solid var(--line)',
          }}
        >
          {/* กรองตามหมวด / สีกระดาษ */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setFilterMode('all')}
              className="px-3.5 py-1.5 rounded-full text-[13.5px] font-medium transition-colors cursor-pointer"
              style={{
                background:
                  filterMode === 'all' ? 'rgba(255, 111, 192, 0.22)' : 'rgba(255,255,255,0.04)',
                border:
                  filterMode === 'all'
                    ? '1px solid var(--pink)'
                    : '1px solid rgba(255,255,255,0.1)',
                color: filterMode === 'all' ? 'var(--pink-soft)' : 'var(--muted)',
              }}
            >
              ทั้งหมด
            </button>

            <button
              type="button"
              onClick={() => setFilterMode('pinned')}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[13.5px] font-medium transition-colors cursor-pointer"
              style={{
                background:
                  filterMode === 'pinned' ? 'rgba(240, 207, 138, 0.2)' : 'rgba(255,255,255,0.04)',
                border:
                  filterMode === 'pinned'
                    ? '1px solid var(--gold)'
                    : '1px solid rgba(255,255,255,0.1)',
                color: filterMode === 'pinned' ? 'var(--gold)' : 'var(--muted)',
              }}
            >
              <Pin className="w-3.5 h-3.5" aria-hidden="true" />
              <span>เซวี่ปักหมุด</span>
            </button>

            <span className="hidden sm:inline-block w-px h-5 bg-white/15 mx-0.5" />

            {(Object.keys(NOTE_THEMES) as FanNoteColor[]).map((c) => {
              const t = NOTE_THEMES[c];
              const active = filterMode === c;
              return (
                <button
                  key={c}
                  type="button"
                  onClick={() => setFilterMode(active ? 'all' : c)}
                  title={`กรองสี${t.label}`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12.5px] font-medium transition-all cursor-pointer"
                  style={{
                    background: active ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.04)',
                    border: active ? `1px solid ${t.swatch}` : '1px solid rgba(255,255,255,0.1)',
                    color: active ? 'var(--cream)' : 'var(--muted)',
                  }}
                >
                  <span
                    className="w-3 h-3 rounded-full shrink-0 border border-black/20"
                    style={{ background: t.swatch }}
                  />
                  <span className="hidden sm:inline">{t.label}</span>
                </button>
              );
            })}
          </div>

          {/* เรียงลำดับ + รีเฟรช */}
          <div className="flex items-center gap-2 self-end md:self-auto">
            <div
              className="inline-flex rounded-full p-1"
              style={{
                background: 'rgba(10, 5, 16, 0.7)',
                border: '1px solid rgba(255,255,255,0.1)',
              }}
            >
              <button
                type="button"
                onClick={() => setSortMode('newest')}
                className="px-3 py-1 rounded-full text-[12.5px] font-medium cursor-pointer transition-colors"
                style={{
                  background: sortMode === 'newest' ? 'var(--pink)' : 'transparent',
                  color: sortMode === 'newest' ? '#1a0716' : 'var(--muted)',
                }}
              >
                ล่าสุด
              </button>
              <button
                type="button"
                onClick={() => setSortMode('likes')}
                className="px-3 py-1 rounded-full text-[12.5px] font-medium cursor-pointer transition-colors"
                style={{
                  background: sortMode === 'likes' ? 'var(--pink)' : 'transparent',
                  color: sortMode === 'likes' ? '#1a0716' : 'var(--muted)',
                }}
              >
                ถูกใจสูงสุด
              </button>
            </div>

            <button
              type="button"
              onClick={loadNotes}
              disabled={loading}
              title="รีเฟรชบอร์ด"
              aria-label="รีเฟรชบอร์ดโน้ต"
              className="w-9 h-9 rounded-full inline-flex items-center justify-center cursor-pointer transition-colors hover:bg-white/10"
              style={{
                border: '1px solid rgba(255,255,255,0.12)',
                color: 'var(--muted)',
              }}
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>
      </section>

      {/* ตัวบอร์ดผนังห้องหอสำหรับแปะโน้ต */}
      <section className="container-dc">
        <div
          className="relative rounded-[28px] p-5 sm:p-8 md:p-10 min-h-[380px]"
          style={{
            backgroundColor: '#13081f',
            backgroundImage:
              'radial-gradient(rgba(255, 179, 222, 0.11) 1.2px, transparent 1.2px), radial-gradient(640px 420px at 15% 10%, rgba(255, 111, 192, 0.1), transparent 70%), radial-gradient(600px 420px at 85% 90%, rgba(154, 208, 255, 0.08), transparent 70%)',
            backgroundSize: '24px 24px, 100% 100%, 100% 100%',
            border: '1.5px solid rgba(240, 207, 138, 0.34)',
            boxShadow:
              'inset 0 0 60px rgba(0, 0, 0, 0.65), 0 24px 60px rgba(0, 0, 0, 0.6)',
          }}
        >
          {/* หมุดทองตกแต่งมุมบอร์ดทั้ง 4 มุม */}
          <span
            aria-hidden="true"
            className="hidden sm:block absolute top-3.5 left-3.5 w-2.5 h-2.5 rounded-full"
            style={{ background: 'var(--gold)', boxShadow: '0 0 10px rgba(240,207,138,0.6)' }}
          />
          <span
            aria-hidden="true"
            className="hidden sm:block absolute top-3.5 right-3.5 w-2.5 h-2.5 rounded-full"
            style={{ background: 'var(--gold)', boxShadow: '0 0 10px rgba(240,207,138,0.6)' }}
          />
          <span
            aria-hidden="true"
            className="hidden sm:block absolute bottom-3.5 left-3.5 w-2.5 h-2.5 rounded-full"
            style={{ background: 'var(--gold)', boxShadow: '0 0 10px rgba(240,207,138,0.6)' }}
          />
          <span
            aria-hidden="true"
            className="hidden sm:block absolute bottom-3.5 right-3.5 w-2.5 h-2.5 rounded-full"
            style={{ background: 'var(--gold)', boxShadow: '0 0 10px rgba(240,207,138,0.6)' }}
          />

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 pt-3">
              {[0, 1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-[220px] rounded-[18px] animate-pulse"
                  style={{
                    background: 'rgba(255, 179, 222, 0.08)',
                    border: '1px solid rgba(255, 143, 208, 0.15)',
                  }}
                />
              ))}
            </div>
          ) : error ? (
            <div className="py-14 text-center space-y-4">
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
                <button type="button" onClick={loadNotes} className="btn-s text-sm">
                  ลองโหลดใหม่อีกครั้ง
                </button>
              </div>
            </div>
          ) : displayedNotes.length === 0 ? (
            <div className="py-16 text-center space-y-4">
              <div className="text-4xl">💌</div>
              <p className="text-[16px] font-medium" style={{ color: 'var(--cream)' }}>
                {notes.length === 0
                  ? 'ยังไม่มีโน้ตบนบอร์ดเลย มาเป็นคนแรกที่แปะโน้ตให้เซวี่กันเถอะ!'
                  : 'ไม่พบโน้ตในหมวดที่เลือก'}
              </p>
              <div className="flex flex-wrap justify-center gap-3">
                {notes.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setFilterMode('all')}
                    className="btn-s text-sm"
                  >
                    ดูโน้ตทั้งหมด
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setComposerOpen(true)}
                  className="btn-p text-sm"
                >
                  <Plus className="w-4 h-4" />
                  <span>เขียนโน้ตแปะบอร์ด</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 sm:gap-7 pt-3">
              {displayedNotes.map((note) => (
                <StickyNoteCard
                  key={note.id}
                  note={note}
                  liked={likedIds.has(note.id)}
                  onLike={handleLike}
                  isNew={justPostedId === note.id}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Modal เขียนโน้ตแปะบอร์ดพร้อมตัวอย่างสด */}
      {composerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="fan-note-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto"
          style={{ background: 'rgba(6, 3, 12, 0.82)', backdropFilter: 'blur(8px)' }}
          onClick={(e) => {
            if (e.target === e.currentTarget && !submitting) {
              setComposerOpen(false);
            }
          }}
        >
          <div
            className="relative w-full max-w-3xl my-auto rounded-[26px] p-5 sm:p-7"
            style={{
              background: 'linear-gradient(160deg, #211033 0%, #13081f 100%)',
              border: '1.5px solid rgba(240, 207, 138, 0.48)',
              boxShadow: '0 28px 80px rgba(0, 0, 0, 0.85), 0 0 40px rgba(255, 111, 192, 0.2)',
            }}
          >
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-white/10">
              <div>
                <p
                  className="m-0 text-[12px] uppercase tracking-widest font-semibold"
                  style={{ color: 'var(--gold)' }}
                >
                  Pin a Note for Xevie
                </p>
                <h2 id="fan-note-modal-title" className="m-0 mt-1 text-[22px] sm:text-[26px]">
                  เขียนโน้ตฝากข้อความถึงเซวี่
                </h2>
              </div>
              <button
                type="button"
                onClick={() => !submitting && setComposerOpen(false)}
                aria-label="ปิดหน้าต่าง"
                className="w-10 h-10 rounded-full inline-flex items-center justify-center cursor-pointer transition-colors hover:bg-white/10"
                style={{ color: 'var(--muted)' }}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={handleSubmit}
              className="mt-5 grid grid-cols-1 md:grid-cols-12 gap-6 items-start"
            >
              {/* ฝั่งฟอร์ม */}
              <div className="md:col-span-7 space-y-4">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="fan-note-author"
                      className="text-[14px] font-medium"
                      style={{ color: 'var(--cream)' }}
                    >
                      ชื่อเล่น / นามแฝง
                    </label>
                    <span className="text-[12px]" style={{ color: 'var(--muted)' }}>
                      {authorName.length}/40
                    </span>
                  </div>
                  <input
                    id="fan-note-author"
                    type="text"
                    required
                    maxLength={40}
                    value={authorName}
                    onChange={(e) => setAuthorName(e.target.value)}
                    placeholder="เช่น น้องผีน้อย, แฟนคลับเซวี่ #1"
                    className="xevie-input"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="fan-note-message"
                      className="text-[14px] font-medium"
                      style={{ color: 'var(--cream)' }}
                    >
                      ข้อความที่อยากฝากไว้
                    </label>
                    <span className="text-[12px]" style={{ color: 'var(--muted)' }}>
                      {message.length}/300
                    </span>
                  </div>
                  <textarea
                    id="fan-note-message"
                    required
                    rows={4}
                    maxLength={300}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="พิมพ์ข้อความอวยพร กำลังใจ หรือความในใจถึงเจ้าสาวผี..."
                    className="xevie-input resize-none"
                  />
                </div>

                {/* เลือกสีกระดาษโน้ต */}
                <div>
                  <span
                    className="block text-[13.5px] font-medium mb-2"
                    style={{ color: 'var(--cream)' }}
                  >
                    สีกระดาษโน้ต
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {(Object.keys(NOTE_THEMES) as FanNoteColor[]).map((c) => {
                      const t = NOTE_THEMES[c];
                      const selected = color === c;
                      return (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setColor(c)}
                          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-[13px] font-medium cursor-pointer transition-all"
                          style={{
                            background: selected
                              ? 'rgba(255, 111, 192, 0.2)'
                              : 'rgba(255,255,255,0.05)',
                            border: selected
                              ? `1.5px solid ${t.swatch}`
                              : '1px solid rgba(255,255,255,0.12)',
                            color: selected ? 'var(--cream)' : 'var(--muted)',
                          }}
                        >
                          <span
                            className="w-4 h-4 rounded-full border border-black/25"
                            style={{ background: t.swatch }}
                          />
                          <span>{t.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* เลือกหมุด/สติกเกอร์ */}
                <div>
                  <span
                    className="block text-[13.5px] font-medium mb-2"
                    style={{ color: 'var(--cream)' }}
                  >
                    หมุดปักโน้ต
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {NOTE_STICKERS.map((s) => {
                      const selected = sticker === s.id;
                      return (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => setSticker(s.id)}
                          title={s.label}
                          className="w-10 h-10 rounded-xl inline-flex items-center justify-center text-lg cursor-pointer transition-transform hover:scale-105"
                          style={{
                            background: selected
                              ? 'rgba(255, 111, 192, 0.25)'
                              : 'rgba(255,255,255,0.05)',
                            border: selected
                              ? '1.5px solid var(--pink)'
                              : '1px solid rgba(255,255,255,0.12)',
                          }}
                        >
                          <span>{s.emoji}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {submitError && (
                  <div
                    role="alert"
                    className="flex items-center gap-2 p-3 rounded-xl text-[13px]"
                    style={{
                      background: 'var(--danger-bg)',
                      border: '1px solid var(--danger-border)',
                      color: 'var(--danger-text)',
                    }}
                  >
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{submitError}</span>
                  </div>
                )}

                <div className="pt-1 flex flex-wrap items-center gap-3">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="btn-p flex-1 min-w-[180px]"
                  >
                    <Send className="w-4 h-4" aria-hidden="true" />
                    <span>{submitting ? 'กำลังแปะโน้ต...' : 'แปะโน้ตลงบอร์ด'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => setComposerOpen(false)}
                    className="btn-s px-5"
                  >
                    ยกเลิก
                  </button>
                </div>
              </div>

              {/* ฝั่งตัวอย่างโน้ตแบบสด */}
              <div className="md:col-span-5 flex flex-col items-center">
                <span
                  className="text-[12.5px] font-medium mb-4"
                  style={{ color: 'var(--gold)' }}
                >
                  ตัวอย่างโน้ตของคุณ
                </span>
                <div className="w-full max-w-[270px] pt-2">
                  <StickyNoteCard note={previewNote} liked={false} previewOnly />
                </div>
                <p
                  className="mt-4 text-center text-[12px] leading-relaxed"
                  style={{ color: 'var(--muted)' }}
                >
                  กรุณาใช้ถ้อยคำที่สุภาพและน่ารัก โน้ตจะแสดงบนบอร์ดสาธารณะทันทีค่ะ
                </p>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
