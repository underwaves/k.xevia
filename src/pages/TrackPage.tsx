import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useSite } from '@/context/SiteContext';
import {
  ORDER_STATUS_LABELS,
  ORDER_STATUS_STEPS,
  type OrderPublicView,
} from '@/types';
import {
  DcCheckIcon,
  DcSearchIcon,
  HeartbeatEcgLine,
  SpiritFlame,
} from '@/components/GhostBrideOrnaments';

interface TimelineBaseStep {
  key: string;
  title: string;
  text: string;
}

const TIMELINE_BASE: TimelineBaseStep[] = [
  {
    key: 'received',
    title: 'รับคำสั่งซื้อแล้ว',
    text: 'เซวี่ได้รับออเดอร์ของคุณแล้ว',
  },
  {
    key: 'slip_verified',
    title: 'ยืนยันสลิปแล้ว',
    text: 'ตรวจสอบการชำระเงินเรียบร้อย',
  },
  {
    key: 'preparing',
    title: 'เตรียมจัดส่ง',
    text: 'กำลังแพ็กของจากห้องหอ',
  },
  {
    key: 'shipped',
    title: 'จัดส่งแล้ว',
    text: 'พัสดุอยู่ระหว่างเดินทางไปหาคุณ',
  },
  {
    key: 'delivered',
    title: 'ถึงมือสามีใหม่',
    text: 'พัสดุถึงปลายทางเรียบร้อย',
  },
];

/**
 * ดึงข้อมูลสถานะคำสั่งซื้อและเลขพัสดุจาก Backend API (Cloudflare Worker + D1)
 * Endpoint: POST /api/orders/track ({ order_code, phone_last4 })
 */
export async function fetchTracking(
  orderCode: string,
  phoneLast4: string
): Promise<{ ok: boolean; order?: OrderPublicView; error?: string }> {
  const res = await fetch('/api/orders/track', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      order_code: orderCode.trim().toUpperCase(),
      phone_last4: phoneLast4.trim(),
    }),
  });
  const data = await res.json();
  if (!res.ok) {
    return { ok: false, error: data.error || 'ไม่พบข้อมูลคำสั่งซื้อ' };
  }
  return { ok: true, order: data.order };
}

const SAMPLE_PREVIEW: OrderPublicView = {
  order_code: '[เลขคำสั่งซื้อ]',
  status: 'shipped',
  subtotal: 0,
  shipping_fee: 0,
  total: 0,
  has_preorder: false,
  carrier_name: '[ชื่อขนส่ง]',
  tracking_number: '[เลขพัสดุ]',
  admin_note: null,
  created_at: '',
  updated_at: '',
  items: [],
};

export function TrackPage() {
  const { config } = useSite();
  const [searchParams] = useSearchParams();
  const [orderCode, setOrderCode] = useState(searchParams.get('code') || '');
  const [phoneLast4, setPhoneLast4] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // แสดงตัวอย่างผลลัพธ์ตาม track-parcel.dc.html จนกว่าผู้ใช้จะค้นหาจริง
  const [order, setOrder] = useState<OrderPublicView | null>(SAMPLE_PREVIEW);
  const [isSample, setIsSample] = useState(true);
  const [copiedTracking, setCopiedTracking] = useState(false);

  const discord = config.socials.find(
    (s) => s.id === 'discord' && s.enabled && /^https?:\/\//i.test(s.url || '')
  );

  useEffect(() => {
    const preCode = searchParams.get('code');
    if (preCode) {
      setOrderCode(preCode.toUpperCase());
    }
  }, [searchParams]);

  const runLookup = async (code: string, last4: string) => {
    setError(null);
    const cleanCode = code.trim().toUpperCase();
    const cleanLast4 = last4.trim();

    if (!cleanCode) {
      setError('กรุณากรอกเลขคำสั่งซื้อก่อนเช็กสถานะ');
      return;
    }

    // รองรับการกดทดสอบด้วยรหัสตัวอย่าง TH0000000000 โดยไม่ต้องใส่เบอร์ท้าย
    if (cleanCode === 'TH0000000000' && !cleanLast4) {
      setOrder({
        ...SAMPLE_PREVIEW,
        tracking_number: 'TH0000000000',
      });
      setIsSample(true);
      return;
    }

    if (!/^\d{4}$/.test(cleanLast4)) {
      setError('กรุณากรอกเบอร์โทร 4 ตัวท้าย (ตัวเลข 4 หลัก) เพื่อยืนยันเจ้าของออเดอร์');
      return;
    }

    setLoading(true);
    try {
      const res = await fetchTracking(cleanCode, cleanLast4);
      if (!res.ok || !res.order) {
        setError(res.error || 'ไม่พบข้อมูลพัสดุที่ค้นหา');
        return;
      }
      setOrder(res.order);
      setIsSample(false);
    } catch {
      setError('ไม่สามารถเชื่อมต่อระบบเช็กพัสดุได้ในขณะนี้');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runLookup(orderCode, phoneLast4);
  };

  const handleDemoClick = () => {
    setOrderCode('XV-DEMO01');
    setPhoneLast4('1234');
    runLookup('XV-DEMO01', '1234');
  };

  const handleCopyTracking = async () => {
    if (!order?.tracking_number || isSample) return;
    try {
      await navigator.clipboard.writeText(order.tracking_number);
      setCopiedTracking(true);
      window.setTimeout(() => setCopiedTracking(false), 2000);
    } catch {
      // ignore
    }
  };

  const currentIdx = order ? ORDER_STATUS_STEPS.indexOf(order.status) : 3;
  const isSpecialStatus =
    order && (order.status === 'slip_invalid' || order.status === 'cancelled');

  return (
    <div className="container-dc pt-8 pb-16 sm:pb-[104px]">
      {/* กล่องค้นหาหลักสีฟ้าเรืองแสง (ตรงตาม track-parcel.dc.html) */}
      <section
        className="relative p-6 sm:p-[48px_40px] rounded-[26px] sm:rounded-[32px] text-center"
        style={{
          background:
            'radial-gradient(520px 260px at 50% 0%, rgba(154, 208, 255, 0.2), transparent 70%), var(--card)',
          border: '1.5px solid var(--blue)',
          boxShadow: '0 0 60px rgba(154, 208, 255, 0.14)',
        }}
      >
        <SpiritFlame
          width={30}
          height={46}
          className="hidden md:block absolute left-12 top-9"
        />
        <SpiritFlame
          width={24}
          height={38}
          delayClass="dc-flame-2"
          className="hidden md:block absolute right-14 bottom-11"
        />

        <img
          src="/art/chibi-track.webp"
          alt="จิบิเซวี่ช่วยตามหาพัสดุ"
          loading="lazy"
          className="w-20 h-20 mx-auto mb-2 object-contain select-none"
        />

        <div className="font-cormorant text-[20px] sm:text-[22px]" style={{ color: 'var(--gold)' }}>
          where is my parcel
        </div>
        <h1 className="mt-1.5 mb-2.5 text-[30px] sm:text-[44px] font-semibold leading-[1.25]">
          ตามหาพัสดุ
        </h1>
        <p
          className="mx-auto mb-7 max-w-[540px] text-[16px] sm:text-[17px] leading-[1.7]"
          style={{ color: 'var(--muted)' }}
        >
          ใส่เลขคำสั่งซื้อที่เซวี่ออกให้ พร้อมเลข 4 ตัวท้ายของเบอร์โทรศัพท์ เพื่อดูว่าของจากห้องหอเดินทางไปถึงไหนแล้ว
        </p>

        <form
          onSubmit={handleSubmit}
          className="flex flex-col sm:flex-row flex-wrap gap-3 max-w-[700px] mx-auto text-left items-stretch sm:items-end"
        >
          <div className="flex-[1.3] basis-[220px] min-w-0">
            <label htmlFor="trk-code" className="dc-label">
              เลขคำสั่งซื้อ / เลขพัสดุตัวอย่าง
            </label>
            <input
              id="trk-code"
              type="text"
              value={orderCode}
              onChange={(e) => setOrderCode(e.target.value.toUpperCase())}
              placeholder="เช่น XV-DEMO01"
              className="dc-field is-blue-focus min-h-[52px] text-[16px] sm:text-[17px] uppercase"
            />
          </div>

          <div className="flex-[0.8] basis-[140px] min-w-0">
            <label htmlFor="trk-last4" className="dc-label">
              เบอร์โทร 4 ตัวท้าย
            </label>
            <input
              id="trk-last4"
              type="text"
              inputMode="numeric"
              maxLength={4}
              value={phoneLast4}
              onChange={(e) => setPhoneLast4(e.target.value.replace(/\D/g, '').slice(0, 4))}
              placeholder="เช่น 1234"
              className="dc-field is-blue-focus min-h-[52px] text-[16px] sm:text-[17px]"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn-blue-solid min-h-[52px] w-full sm:w-auto shrink-0"
          >
            <DcSearchIcon className="w-5 h-5" />
            <span>{loading ? 'กำลังค้นหา…' : 'เช็กสถานะ'}</span>
          </button>
        </form>

        <div className="mt-4 text-[13.5px]" style={{ color: 'var(--muted)' }}>
          ทดลองระบบ:{' '}
          <button
            type="button"
            onClick={handleDemoClick}
            className="bg-transparent border-0 p-0 underline cursor-pointer font-medium"
            style={{ color: 'var(--blue)' }}
          >
            คลิกเช็กออเดอร์ตัวอย่าง XV-DEMO01 (เบอร์ท้าย 1234)
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 max-w-[640px] mx-auto p-3.5 rounded-[14px] text-[14.5px] flex items-center justify-center gap-3 text-left"
            style={{
              background: 'var(--danger-bg)',
              border: '1px solid var(--danger-border)',
              color: 'var(--danger-text)',
            }}
          >
            <img
              src="/art/meme-shock.webp"
              alt=""
              loading="lazy"
              className="w-11 h-11 rounded-xl object-contain shrink-0"
            />
            <span>{error}</span>
          </div>
        )}
      </section>

      {/* ส่วนแสดงไทม์ไลน์ 5 สถานะ + ข้อมูลคำสั่งซื้อ */}
      {order && (
        <section className="mt-8 sm:mt-10 flex flex-col lg:flex-row gap-7 sm:gap-8 items-start">
          {/* ซ้าย: ไทม์ไลน์ 5 ขั้น */}
          <div
            className="w-full lg:flex-[1.5] lg:basis-[520px] min-w-0 p-6 sm:p-8 rounded-[28px]"
            style={{ background: 'var(--card)', border: '1px solid var(--line)' }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2.5 mb-1.5">
              <h2 className="m-0 text-[24px] sm:text-[26px] font-semibold">สถานะการจัดส่ง</h2>
              <span
                className="px-4 py-1.5 rounded-full text-[14px] font-semibold"
                style={{
                  background: isSpecialStatus
                    ? 'var(--danger-bg)'
                    : 'rgba(154, 208, 255, 0.16)',
                  color: isSpecialStatus ? 'var(--danger-text)' : 'var(--blue)',
                }}
              >
                {isSample ? 'ตัวอย่างผลลัพธ์' : ORDER_STATUS_LABELS[order.status]}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-3 mb-6 text-[15px]" style={{ color: 'var(--muted)' }}>
              <span>
                ขนส่ง: {order.carrier_name || 'รออัปเดต'} · เลขพัสดุ:{' '}
                <strong className="select-all" style={{ color: 'var(--cream)' }}>
                  {order.tracking_number || 'รออัปเดต'}
                </strong>
              </span>
              {!isSample && order.tracking_number && (
                <button
                  type="button"
                  onClick={handleCopyTracking}
                  className="btn-ghost min-h-[36px] px-3.5 text-[13px]"
                >
                  {copiedTracking ? 'คัดลอกแล้ว ✓' : 'คัดลอกเลขพัสดุ'}
                </button>
              )}
            </div>

            <HeartbeatEcgLine
              variant="track"
              stroke="#9ad0ff"
              strokeWidth={2.5}
              className="w-full h-[44px] mb-[22px] opacity-90"
            />

            {isSpecialStatus ? (
              <div
                role="alert"
                className="p-5 rounded-[18px] flex flex-col sm:flex-row items-center sm:items-start gap-4"
                style={{
                  background: 'var(--danger-bg)',
                  border: '1px solid var(--danger-border)',
                  color: 'var(--danger-text)',
                }}
              >
                <img
                  src={order.status === 'slip_invalid' ? '/art/chibi-crying.webp' : '/art/chibi-mad.webp'}
                  alt=""
                  loading="lazy"
                  className="w-20 h-20 object-contain shrink-0"
                />
                <div className="space-y-2 text-center sm:text-left">
                  <div className="text-[18px] font-semibold">
                    {ORDER_STATUS_LABELS[order.status]}
                  </div>
                  <p className="m-0 text-[15px] leading-relaxed">
                    {order.status === 'slip_invalid'
                      ? 'สลิปการโอนเงินไม่ชัดเจนหรือไม่ถูกต้อง กรุณาทักห้องหอ Discord พร้อมแนบเลขคำสั่งซื้อเพื่อส่งหลักฐานใหม่'
                      : 'คำสั่งซื้อนี้ถูกยกเลิกแล้ว หากมีข้อสงสัยกรุณาติดต่อทีมงานของเซวี่'}
                  </p>
                  {order.admin_note && (
                    <p className="m-0 text-[14px] opacity-90">หมายเหตุ: {order.admin_note}</p>
                  )}
                </div>
              </div>
            ) : (
              <ol className="m-0 p-0 list-none" aria-label="ไทม์ไลน์การจัดส่ง 5 สถานะ">
                {TIMELINE_BASE.map((s, i) => {
                  const done =
                    i < currentIdx || (s.key === 'delivered' && i === currentIdx && !isSample);
                  const now = i === currentIdx && !done;
                  const isLast = i === TIMELINE_BASE.length - 1;

                  const dotBg = done ? '#ff6fc0' : now ? '#9ad0ff' : '#10061a';
                  const dotBorder = done
                    ? '#ff6fc0'
                    : now
                      ? '#9ad0ff'
                      : 'rgba(255, 143, 208, 0.4)';
                  const dotGlow = now ? '0 0 22px rgba(154, 208, 255, 0.8)' : 'none';
                  const lineBg = i < currentIdx ? '#ff6fc0' : 'rgba(255, 143, 208, 0.25)';

                  const dateText = isSample
                    ? done || now
                      ? '[วันที่ / เวลา]'
                      : 'รอการอัปเดต'
                    : done
                      ? 'ดำเนินการเรียบร้อย'
                      : now
                        ? 'สถานะปัจจุบัน'
                        : 'รอการอัปเดต';

                  return (
                    <li
                      key={s.key}
                      className={`relative flex gap-[18px] ${isLast ? 'pb-0' : 'pb-7'}`}
                    >
                      <div className="relative flex-none w-[36px] flex justify-center">
                        <span
                          className="relative z-10 w-[36px] h-[36px] rounded-full inline-flex items-center justify-center box-border"
                          style={{
                            background: dotBg,
                            border: `2px solid ${dotBorder}`,
                            color: '#1a0716',
                            boxShadow: dotGlow,
                          }}
                        >
                          {done && <DcCheckIcon className="w-[18px] h-[18px]" />}
                        </span>
                        {!isLast && (
                          <span
                            className="absolute top-[36px] -bottom-[28px] w-[2px]"
                            style={{ background: lineBg }}
                          />
                        )}
                      </div>

                      <div className="flex-1 min-w-0 pt-1">
                        <div
                          className="text-[18px] font-semibold"
                          style={{ color: done || now ? '#fff1ea' : '#cdb9da' }}
                        >
                          {s.key === 'preparing' && order.has_preorder && !isSample
                            ? 'เตรียมจัดส่ง (รอรอบผลิตพรีออเดอร์)'
                            : s.title}
                        </div>
                        <div
                          className="mt-1 text-[15px] leading-[1.6]"
                          style={{ color: 'var(--muted)' }}
                        >
                          {s.text}
                        </div>
                        <div
                          className="mt-1 text-[13px]"
                          style={{ color: now ? '#9ad0ff' : '#cdb9da' }}
                        >
                          {dateText}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}

            {order.admin_note && !isSpecialStatus && (
              <p
                className="mt-6 mb-0 p-3.5 rounded-[14px] text-[14px]"
                style={{
                  background: '#10061a',
                  border: '1px solid var(--line)',
                  color: 'var(--muted)',
                }}
              >
                หมายเหตุจากห้องหอ: {order.admin_note}
              </p>
            )}
          </div>

          {/* ขวา: ข้อมูลคำสั่งซื้อ + กล่องช่วยเหลือ Discord */}
          <aside className="w-full lg:flex-1 lg:basis-[320px] min-w-0 flex flex-col gap-5">
            <div
              className="p-6 sm:p-7 rounded-[26px]"
              style={{ background: 'var(--card)', border: '1px solid var(--line)' }}
            >
              <h3 className="m-0 mb-3.5 text-[20px] font-semibold">ข้อมูลคำสั่งซื้อ</h3>
              <dl className="m-0 flex flex-col gap-3 text-[15px]">
                <div className="flex justify-between gap-3">
                  <dt style={{ color: 'var(--muted)' }}>เลขคำสั่งซื้อ</dt>
                  <dd className="m-0 font-medium">{order.order_code}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt style={{ color: 'var(--muted)' }}>โซน</dt>
                  <dd className="m-0">
                    {isSample
                      ? '[พรีออเดอร์ / พร้อมส่ง]'
                      : order.has_preorder
                        ? 'พรีออเดอร์'
                        : 'พร้อมส่ง'}
                  </dd>
                </div>
                {!isSample && (
                  <div className="flex justify-between gap-3">
                    <dt style={{ color: 'var(--muted)' }}>ยอดรวม</dt>
                    <dd className="m-0 font-semibold" style={{ color: 'var(--gold)' }}>
                      {order.total > 0 ? `฿${order.total.toLocaleString('th-TH')}` : '[ตัวอย่าง]'}
                    </dd>
                  </div>
                )}
              </dl>

              {!isSample && order.items.length > 0 && (
                <div
                  className="mt-4 pt-4 space-y-2 text-[14px]"
                  style={{ borderTop: '1px solid var(--line)' }}
                >
                  <div className="font-semibold" style={{ color: 'var(--muted)' }}>
                    รายการของในพัสดุ
                  </div>
                  {order.items.map((it, idx) => (
                    <div key={idx} className="flex justify-between gap-2">
                      <span className="truncate">
                        {it.product_name} ×{it.quantity}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div
              className="p-6 sm:p-[24px_28px] rounded-[26px]"
              style={{
                background:
                  'linear-gradient(160deg, rgba(255, 111, 192, 0.18), rgba(26, 13, 39, 0.95))',
                border: '1.5px solid var(--pink)',
              }}
            >
              <h3 className="m-0 mb-2 text-[18px] font-semibold">พัสดุมีปัญหา?</h3>
              <p
                className="m-0 mb-4 text-[15px] leading-[1.7]"
                style={{ color: 'var(--muted)' }}
              >
                ทักเซวี่ที่ห้องหอบน Discord พร้อมแนบเลขคำสั่งซื้อ จะช่วยตามให้เร็วขึ้น
              </p>
              {discord ? (
                <a
                  href={discord.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-s min-h-[44px] text-[15px]"
                >
                  ไปห้องหอ Discord
                </a>
              ) : (
                <Link to="/#channels" className="btn-s min-h-[44px] text-[15px]">
                  ไปห้องหอ Discord
                </Link>
              )}
            </div>
          </aside>
        </section>
      )}
    </div>
  );
}
