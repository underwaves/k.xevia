import React, { useMemo, useState } from 'react';
import { Download, Flame, Heart, Send, Sparkles, UserCheck } from 'lucide-react';
import { SectionFloralDivider } from './GhostBrideOrnaments';

const LORE_CHAPTERS = [
  {
    no: 'บทที่ 01',
    title: 'รักสุดหัวใจ',
    desc: 'เซวี่ทุ่มเทให้สามีเก่าหมดใจ ฝันถึงวันแต่งงานและชีวิตคู่ที่แสนหวานมาตลอด',
  },
  {
    no: 'บทที่ 02',
    title: 'ช้ำใจหนัก',
    desc: 'ความจริงเปิดเผยว่า “ของแบบนั้น” ทั้งเล็กทั้งสั้น แถมยังแอบไปมีคนอื่นก่อนวันแต่ง',
  },
  {
    no: 'บทที่ 03',
    title: 'วิ่งหนีสุดชีวิต',
    desc: 'น้อยใจจนวิ่งออกจากงานแต่ง แล้วสะดุดยอดหญ้าล้มตายคาที่ กลายเป็นผีเจ้าสาว',
  },
  {
    no: 'บทที่ 04',
    title: 'ปณิธานใหม่',
    desc: 'ตามหาผี หรือคนใหม่ ที่รักจริง ซื่อสัตย์ และต้องใหญ่กว่าคนเก่าให้ได้ ไม่มีต่อรอง',
  },
];

const SLIDER_FIELDS = [
  { key: 's1' as const, label: 'ความใหญ่ (ของน้ำใจ)', weight: 0.4 },
  { key: 's2' as const, label: 'ความซื่อสัตย์ ไม่แอบไปมีใคร', weight: 0.3 },
  { key: 's3' as const, label: 'ความอึดตอนโดนผีหลอก', weight: 0.1 },
  { key: 's4' as const, label: 'ความฮา ปั่นบรรยากาศได้', weight: 0.2 },
];

export function HusbandRecruitmentSection() {
  const [scores, setScores] = useState({ s1: 50, s2: 50, s3: 50, s4: 50 });
  const [applicantName, setApplicantName] = useState('');
  const [applicantKind, setApplicantKind] = useState('ผู้สมัครเป็นคน');
  const [applicantWhy, setApplicantWhy] = useState('');
  const [replyText, setReplyText] = useState<string | null>(null);

  const evaluation = useMemo(() => {
    const total = Math.round(
      scores.s1 * 0.4 + scores.s2 * 0.3 + scores.s3 * 0.1 + scores.s4 * 0.2
    );

    if (scores.s2 < 30) {
      return {
        total,
        verdict: 'ตกรอบทันที',
        note: 'ซื่อสัตย์น้อยขนาดนี้ เซวี่เจอมาแล้ว ไม่เอาอีก!',
        chibi: '/art/chibi-mad.webp',
        chibiAlt: 'เซวี่โกรธ',
      };
    }
    if (total >= 80) {
      return {
        total,
        verdict: 'ผ่านเข้ารอบสุดท้าย',
        note: 'เซวี่ตาเป็นประกายสีชมพู เตรียมชุดแต่งงานใหม่ได้เลย!',
        chibi: '/art/agegate-chibi.webp',
        chibiAlt: 'เซวี่ปลื้มมาก',
      };
    }
    if (total >= 60) {
      return {
        total,
        verdict: 'น่าสนใจ',
        note: 'ใกล้แล้ว แต่เซวี่ยังขอดูใจอีกนิดนะ',
        chibi: '/art/chibi-hamster.webp',
        chibiAlt: 'เซวี่กำลังพิจารณา',
      };
    }
    if (total >= 40) {
      return {
        total,
        verdict: 'ยังต้องพิสูจน์ตัวเอง',
        note: 'เซวี่กำลังพิจารณาอยู่ ลองแสดงความจริงใจเพิ่มอีกหน่อย',
        chibi: '/art/chibi-pink-glasses.webp',
        chibiAlt: 'เซวี่ส่องสเปก',
      };
    }
    return {
      total,
      verdict: 'ไปฝึกมาใหม่',
      note: 'เซวี่ถอนหายใจ แล้วหันไปมองผู้สมัครคนถัดไป',
      chibi: '/art/chibi-crying.webp',
      chibiAlt: 'เซวี่ถอนหายใจ',
    };
  }, [scores]);

  const handleApply = (e: React.FormEvent) => {
    e.preventDefault();
    const safeName = applicantName.trim() || 'ผู้ไม่ประสงค์ออกนาม';
    const replies = [
      `รับใบสมัครของ "${safeName}" (${applicantKind}) แล้ว เซวี่จะลอยไปดูให้ถึงที่ อย่าหนีนะ!`,
      `ขอบคุณที่ไม่วิ่งหนีนะ "${safeName}" เซวี่ตั้งใจอ่านใบสมัครทุกตัวอักษรแล้ว`,
      `เซวี่อ่านใบสมัครของ "${safeName}" แล้ว มีลุ้นอยู่นะ แต่คำสัญญาต้องเป็นจริงห้ามหนีงานแต่งล่ะ`,
    ];
    const picked = replies[Math.floor(Math.random() * replies.length)];
    setReplyText(picked);
    setApplicantName('');
    setApplicantWhy('');
  };

  return (
    <div className="space-y-20">
      {/* 1. ที่มาและความแค้น (The Lore) */}
      <section id="lore" aria-labelledby="lore-heading" className="space-y-6 scroll-mt-24">
        <div className="text-center space-y-1">
          <p
            className="font-display-en text-sm tracking-[0.25em] uppercase"
            style={{ color: 'var(--gold-text)' }}
          >
            THE LORE
          </p>
          <h2 id="lore-heading" className="font-heading-th text-2xl sm:text-3xl font-bold">
            ที่มาและความแค้นของผีเจ้าสาว
          </h2>
          <SectionFloralDivider />
          <p className="text-sm max-w-xl mx-auto" style={{ color: 'var(--text-muted)' }}>
            เรื่องราวของเจ้าสาวที่รักสุดหัวใจ แต่โชคชะตาไม่เป็นใจ ทั้งก่อนงานแต่งและหลังจากนั้น
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {LORE_CHAPTERS.map((ch) => (
            <article key={ch.no} className="xevie-card xevie-card-glow p-5 space-y-2.5">
              <span
                className="inline-block text-xs font-bold px-2.5 py-0.5 rounded-full border"
                style={{
                  backgroundColor: 'var(--blue-soft)',
                  borderColor: 'var(--border)',
                  color: 'var(--text)',
                }}
              >
                {ch.no}
              </span>
              <h3 className="font-heading-th text-lg font-bold">{ch.title}</h3>
              <p className="text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                {ch.desc}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* 2. คำสาปส่งตรงถึงสามีเก่า */}
      <section id="curse" aria-label="คำสาปของเซวี่" className="scroll-mt-24">
        <div className="xevie-curse-box px-6 py-10 sm:py-12 text-center space-y-3">
          <p
            className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wider uppercase"
            style={{ color: 'var(--gold-text)' }}
          >
            <Flame className="w-4 h-4" aria-hidden="true" />
            <span>คำสาปส่งตรงถึงสามีเก่า</span>
          </p>
          <blockquote className="font-heading-th text-2xl sm:text-4xl font-bold leading-snug">
            “นกเขาไม่ขัน ตลอดไป”
          </blockquote>
          <p className="text-xs sm:text-sm" style={{ color: 'var(--text-muted)' }}>
            สถานะคำสาป: กำลังทำงานอย่างมีประสิทธิภาพ
          </p>
        </div>
      </section>

      {/* 3. เช็กสเปกผู้สมัครสามี (Interactive Meter) */}
      <section id="spec-check" aria-labelledby="spec-heading" className="space-y-6 scroll-mt-24">
        <div className="text-center space-y-1">
          <p
            className="font-display-en text-sm tracking-[0.25em] uppercase"
            style={{ color: 'var(--gold-text)' }}
          >
            CANDIDATE CHECK
          </p>
          <h2 id="spec-heading" className="font-heading-th text-2xl sm:text-3xl font-bold">
            เช็กสเปกผู้สมัครสามีใหม่
          </h2>
          <SectionFloralDivider />
          <p className="text-sm max-w-lg mx-auto" style={{ color: 'var(--text-muted)' }}>
            ลองเลื่อนแต่ละช่อง แล้วดูว่าเซวี่จะให้ผ่านไหม (เล่นสนุก ๆ เพื่อความบันเทิง)
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-7 xevie-card xevie-card-glow p-6 space-y-5">
            {SLIDER_FIELDS.map((field) => (
              <div key={field.key} className="space-y-2">
                <label
                  htmlFor={`slider-${field.key}`}
                  className="flex items-center justify-between gap-2 text-sm sm:text-base font-medium"
                >
                  <span>{field.label}</span>
                  <span
                    className="font-heading-th font-bold px-2.5 py-0.5 rounded-full text-sm border"
                    style={{
                      backgroundColor: 'var(--pink-soft)',
                      borderColor: 'var(--border)',
                      color: 'var(--gold-text)',
                    }}
                  >
                    {scores[field.key]}
                  </span>
                </label>
                <input
                  id={`slider-${field.key}`}
                  type="range"
                  min={0}
                  max={100}
                  value={scores[field.key]}
                  onChange={(e) =>
                    setScores((prev) => ({
                      ...prev,
                      [field.key]: Number(e.target.value),
                    }))
                  }
                  className="w-full h-3 rounded-full cursor-pointer"
                  style={{ accentColor: 'var(--pink)' }}
                />
              </div>
            ))}
          </div>

          <div className="lg:col-span-5 xevie-card xevie-card-glow p-6 flex flex-col items-center justify-center text-center space-y-3">
            <img
              src={evaluation.chibi}
              alt={evaluation.chibiAlt}
              loading="lazy"
              className="w-24 h-24 object-contain drop-shadow-sm"
            />
            <p
              className="text-xs font-semibold uppercase tracking-widest"
              style={{ color: 'var(--gold-text)' }}
            >
              คะแนนรวมความเข้ากัน
            </p>
            <div
              className="font-heading-th text-5xl sm:text-6xl font-bold leading-none"
              style={{ color: 'var(--text)' }}
            >
              {evaluation.total}
            </div>
            <div
              className="w-full h-3 rounded-full overflow-hidden border"
              style={{ backgroundColor: 'var(--surface-alt)', borderColor: 'var(--border)' }}
            >
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${evaluation.total}%`,
                  background: 'linear-gradient(90deg, var(--blue) 0%, var(--pink) 70%, var(--gold) 100%)',
                }}
              />
            </div>
            <p className="font-heading-th text-xl font-bold" style={{ color: 'var(--gold-text)' }}>
              {evaluation.verdict}
            </p>
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
              {evaluation.note}
            </p>
          </div>
        </div>
      </section>

      {/* 4. ใบสมัครสามีใหม่ (Open Call) */}
      <section id="apply-husband" aria-labelledby="apply-heading" className="space-y-6 scroll-mt-24">
        <div className="text-center space-y-1">
          <p
            className="font-display-en text-sm tracking-[0.25em] uppercase"
            style={{ color: 'var(--gold-text)' }}
          >
            OPEN CALL
          </p>
          <h2 id="apply-heading" className="font-heading-th text-2xl sm:text-3xl font-bold">
            ใบสมัครสามีใหม่ของเซวี่
          </h2>
          <SectionFloralDivider />
          <p className="text-sm max-w-lg mx-auto" style={{ color: 'var(--text-muted)' }}>
            ผี คน หรือสิ่งมีชีวิตอื่น เซวี่รับหมด ขอแค่ใจต้องซื่อ (ลูกเล่นสนุก ๆ ไม่มีการเก็บข้อมูลส่วนตัว)
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form onSubmit={handleApply} className="lg:col-span-7 xevie-card xevie-card-glow p-6 space-y-4">
            <div>
              <label htmlFor="hus-name" className="block text-sm font-semibold mb-1.5">
                ชื่อ หรือฉายาของคุณ *
              </label>
              <input
                id="hus-name"
                type="text"
                required
                maxLength={40}
                value={applicantName}
                onChange={(e) => setApplicantName(e.target.value)}
                placeholder="เช่น คุณสามีหมายเลข 1"
                className="xevie-input"
              />
            </div>

            <div>
              <label htmlFor="hus-kind" className="block text-sm font-semibold mb-1.5">
                ประเภทผู้สมัคร
              </label>
              <select
                id="hus-kind"
                value={applicantKind}
                onChange={(e) => setApplicantKind(e.target.value)}
                className="xevie-input"
              >
                <option value="ผู้สมัครเป็นคน">ผู้สมัครเป็นคน</option>
                <option value="ผู้สมัครเป็นผี">ผู้สมัครเป็นผี</option>
                <option value="ผู้สมัครเป็นอย่างอื่น ขอไม่ระบุ">
                  ผู้สมัครเป็นอย่างอื่น ขอไม่ระบุ
                </option>
              </select>
            </div>

            <div>
              <label htmlFor="hus-why" className="block text-sm font-semibold mb-1.5">
                ทำไมเซวี่ต้องเลือกคุณ
              </label>
              <textarea
                id="hus-why"
                rows={3}
                maxLength={240}
                value={applicantWhy}
                onChange={(e) => setApplicantWhy(e.target.value)}
                placeholder="บอกคำมั่นสัญญาให้เจ้าสาวผีฟังหน่อย..."
                className="xevie-input py-2.5"
              />
            </div>

            <button type="submit" className="btn-primary w-full sm:w-auto">
              <Send className="w-4 h-4" aria-hidden="true" />
              <span>ส่งใบสมัครให้เซวี่</span>
            </button>

            {replyText && (
              <div
                role="status"
                className="p-4 rounded-2xl border flex items-center gap-3 text-sm font-medium"
                style={{
                  backgroundColor: 'var(--blue-soft)',
                  borderColor: 'var(--blue)',
                  color: 'var(--text)',
                }}
              >
                <Heart className="w-5 h-5 shrink-0" style={{ color: 'var(--gold-text)' }} aria-hidden="true" />
                <span>{replyText}</span>
              </div>
            )}
          </form>

          {/* การ์ดทะเบียนสมรสฉบับผีเจ้าสาวให้ดาวน์โหลดควบคู่กัน */}
          <div className="lg:col-span-5 xevie-card p-6 text-center space-y-4">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full border"
              style={{
                backgroundColor: 'var(--pink-soft)',
                borderColor: 'var(--border)',
                color: 'var(--gold-text)',
              }}
            >
              <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span>ของที่ระลึกผู้สมัคร</span>
            </div>
            <h3 className="font-heading-th text-lg font-bold">ทะเบียนสมรสฉบับผีเจ้าสาว</h3>
            <div
              className="rounded-2xl overflow-hidden border max-w-[220px] mx-auto"
              style={{ borderColor: 'var(--gold)' }}
            >
              <img
                src="/art/marriage-certificate-preview.webp"
                alt="ทะเบียนสมรสฉบับผีเจ้าสาว Xevie"
                loading="lazy"
                className="w-full h-auto object-cover"
              />
            </div>
            <a
              href="/art/xevie-ghost-marriage-certificate.png"
              download="xevie-ghost-marriage-certificate.png"
              className="btn-secondary w-full text-sm"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>ดาวน์โหลดทะเบียนสมรส (PNG)</span>
            </a>
            <p className="text-xs flex items-center justify-center gap-1" style={{ color: 'var(--text-muted)' }}>
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              <span>เรื่องราวทั้งหมดเป็นเรื่องแต่งเพื่อความบันเทิง</span>
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
