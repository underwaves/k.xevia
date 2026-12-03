import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  Calendar,
  Clock,
  Download,
  Heart,
  Mail,
  PackageSearch,
} from 'lucide-react';
import { useSite } from '@/context/SiteContext';
import { SocialButtons } from '@/components/SocialButtons';
import { PageHeader } from '@/components/GhostBrideOrnaments';

export function ContactPage() {
  const { config } = useSite();
  const discordUrl =
    config.socials.find((s) => s.id === 'discord')?.url || 'https://discord.gg/RVDd3bQtPQ';
  const gankUrl =
    config.socials.find((s) => s.id === 'gank')?.url || 'https://ganknow.com/xevie';
  const hasContactDetails = Boolean(
    config.contact.primaryChannel.trim() ||
      config.contact.replyHours.trim() ||
      config.contact.extraNote.trim()
  );

  return (
    <div className="container-x pb-20 space-y-10 max-w-5xl">
      <PageHeader
        eyebrow="Contact Xevie"
        title="ติดต่อเซวี่และทีมดูแลร้าน"
        subtitle="สอบถามเรื่องออเดอร์ สลิปโอนเงิน หรือแวะมาพูดคุยกับเซวี่ได้ผ่านช่องทางทางการด้านล่าง"
      />

      {hasContactDetails && (
        <section className="xevie-card p-6 sm:p-8 space-y-5">
          <h2 className="text-xl font-medium flex items-center gap-2.5">
            <Mail className="w-5 h-5" style={{ color: 'var(--gold-text)' }} aria-hidden="true" />
            <span>ช่องทางติดต่อหลักและเวลาตอบแชท</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            {config.contact.primaryChannel && (
              <div
                className="p-4 rounded-2xl border space-y-1"
                style={{ backgroundColor: 'var(--surface-alt)', borderColor: 'var(--border)' }}
              >
                <p className="text-xs font-semibold" style={{ color: 'var(--gold-text)' }}>
                  ช่องทางติดต่อหลัก
                </p>
                {config.contact.primaryChannelUrl ? (
                  <a
                    href={config.contact.primaryChannelUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 font-semibold link-underline"
                  >
                    <span>{config.contact.primaryChannel}</span>
                    <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                ) : (
                  <p className="font-semibold">{config.contact.primaryChannel}</p>
                )}
              </div>
            )}

            {config.contact.replyHours && (
              <div
                className="p-4 rounded-2xl border space-y-1"
                style={{ backgroundColor: 'var(--surface-alt)', borderColor: 'var(--border)' }}
              >
                <p className="text-xs font-semibold flex items-center gap-1.5" style={{ color: 'var(--gold-text)' }}>
                  <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>เวลาตอบแชท</span>
                </p>
                <p className="font-semibold">{config.contact.replyHours}</p>
              </div>
            )}
          </div>

          {config.contact.extraNote && (
            <p className="text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>
              {config.contact.extraNote}
            </p>
          )}
        </section>
      )}

      {/* โซเชียล + Discord QR */}
      <section className="xevie-card p-6 sm:p-8 grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
        <div className="md:col-span-7 space-y-5">
          <div className="space-y-2">
            <p className="xevie-eyebrow is-left !text-[0.72rem]">Official Channels</p>
            <h2 className="text-xl sm:text-2xl font-medium">ช่องทางโซเชียลและคอมมูนิตี้ของเซวี่</h2>
            <p className="text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>
              หากมีคำถามเรื่องออเดอร์ สลิป หรือสินค้า สามารถติดต่อผ่านช่องทางด้านล่างพร้อมแจ้งรหัสออเดอร์ได้เลย
            </p>
          </div>
          <SocialButtons socials={config.socials} />
        </div>

        <div className="md:col-span-5 flex flex-col items-center text-center gap-3">
          <a
            href={discordUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="block w-full max-w-[210px] rounded-2xl overflow-hidden border p-2 transition-transform hover:-translate-y-0.5"
            style={{ backgroundColor: 'var(--surface-alt)', borderColor: 'var(--hairline-gold)' }}
          >
            <img
              src="/art/discord-qr.webp"
              alt="QR Code เข้าสู่ Discord ห้องหอของเซวี่ (18+)"
              loading="lazy"
              className="w-full h-auto rounded-xl object-cover"
            />
          </a>
          <span className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
            สแกนหรือคลิกเพื่อเข้าสู่ Discord ห้องหอของเซวี่ (18+)
          </span>
        </div>
      </section>

      {/* ตารางกิจกรรม Discord + ทะเบียนสมรสฉบับผีเจ้าสาว */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 xevie-card p-6 space-y-4">
          <div className="space-y-1">
            <h2 className="text-xl font-medium flex items-center gap-2">
              <Calendar className="w-5 h-5" style={{ color: 'var(--gold-text)' }} aria-hidden="true" />
              <span>ตารางกิจกรรม Discord ห้องหอของเซวี่</span>
            </h2>
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
              แวะมานั่งคุย ดูหนัง หรือทำงานไปด้วยกันตั้งแต่ 20.30 น. เป็นต้นไป
            </p>
          </div>
          <div className="rounded-2xl overflow-hidden border" style={{ borderColor: 'var(--border)' }}>
            <img
              src="/art/discord-schedule.webp"
              alt="ตารางกิจกรรม Discord ห้องหอของเซวี่ เวลา 20.30 น. เป็นต้นไป"
              loading="lazy"
              className="w-full h-auto object-cover"
            />
          </div>
        </div>

        <div className="lg:col-span-5 xevie-card p-6 space-y-4">
          <div className="space-y-1">
            <h2 className="text-xl font-medium flex items-center gap-2">
              <Heart className="w-5 h-5" style={{ color: 'var(--pink-light)' }} aria-hidden="true" />
              <span>ทะเบียนสมรสฉบับผีเจ้าสาว</span>
            </h2>
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
              ดาวน์โหลดไปกรอกชื่อแล้วแชร์แท็กหาเซวี่ใน X หรือ Discord ได้เลย
            </p>
          </div>
          <div
            className="rounded-2xl overflow-hidden border max-w-[260px] mx-auto"
            style={{ borderColor: 'var(--hairline-gold)' }}
          >
            <img
              src="/art/marriage-certificate-preview.webp"
              alt="ทะเบียนสมรสฉบับผีเจ้าสาว Xevie Ghost Marriage Certificate"
              loading="lazy"
              className="w-full h-auto object-cover"
            />
          </div>
          <a
            href="/art/xevie-ghost-marriage-certificate.png"
            download="xevie-ghost-marriage-certificate.png"
            className="btn-secondary w-full text-sm"
          >
            <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>ดาวน์โหลดทะเบียนสมรส</span>
          </a>
        </div>
      </section>

      {/* แบนเนอร์สนับสนุนผ่าน Gank */}
      <section className="double-gold-outer">
        <div className="double-gold-inner p-6 sm:p-7 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          <div className="md:col-span-6 overflow-hidden rounded-2xl border" style={{ borderColor: 'var(--border)' }}>
            <img
              src="/art/banner-donate.webp"
              alt="สนับสนุนเซวี่ผ่าน Gank"
              loading="lazy"
              className="w-full h-auto object-cover"
            />
          </div>
          <div className="md:col-span-6 space-y-3 text-center md:text-left">
            <p className="xevie-eyebrow md-left !text-[0.72rem]">Support the Ghost Bride</p>
            <h2 className="text-xl sm:text-2xl font-medium">
              สนับสนุนและส่งกำลังใจให้เซวี่ผ่าน Gank
            </h2>
            <p className="text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>
              ร่วมสนับสนุนผลงาน ไลฟ์สตรีม และการผลิตสินค้าของเซวี่ได้โดยตรงผ่านช่องทาง Gank ทางการ
            </p>
            <div className="pt-1">
              <a
                href={gankUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary text-sm"
              >
                <Heart className="w-4 h-4" aria-hidden="true" />
                <span>สนับสนุนผ่าน Gank</span>
                <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ลิงก์ด่วนไปหน้าติดตามพัสดุ */}
      <section
        className="xevie-card p-6 sm:p-7 flex flex-col sm:flex-row items-center justify-between gap-4"
        style={{ backgroundColor: 'var(--blue-soft)', borderColor: 'color-mix(in srgb, var(--blue) 45%, var(--border))' }}
      >
        <div className="flex items-center gap-3.5 text-center sm:text-left">
          <span
            className="hidden sm:inline-flex w-11 h-11 rounded-xl border items-center justify-center shrink-0"
            style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--blue-text)' }}
          >
            <PackageSearch className="w-5 h-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-lg font-medium">ต้องการเช็กสถานะออเดอร์หรือเลขพัสดุ?</h2>
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
              ตรวจสอบได้ทันทีด้วยรหัสออเดอร์และเบอร์โทร 4 ตัวท้าย
            </p>
          </div>
        </div>
        <Link to="/track" className="btn-primary shrink-0 text-sm">
          <span>ไปหน้าติดตามพัสดุ</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </Link>
      </section>
    </div>
  );
}
