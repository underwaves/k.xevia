import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useCart } from '@/context/CartContext';
import { useSite } from '@/context/SiteContext';
import { useAuth } from '@/context/AuthContext';
import { ZONE_LABELS, type GachaDrawRecord, type SavedAddress } from '@/types';
import { ProductImage } from '@/components/ProductCard';
import {
  DcCheckIcon,
  DcDownloadIcon,
  DcPinIcon,
  DcTrashIcon,
  DcUploadIcon,
} from '@/components/GhostBrideOrnaments';

const MAX_SLIP_BYTES = 5 * 1024 * 1024;

interface ValidationIssue {
  productId: number;
  reason: string;
}

interface OrderConfirmation {
  order_code: string;
  total: number;
  phone_last4: string;
  has_preorder: boolean;
}

/**
 * ส่งคำสั่งซื้อพร้อมไฟล์สลิปไปยัง Backend API (Cloudflare Worker + D1 + R2)
 * Endpoint: POST /api/orders (multipart/form-data: payload + slip)
 */
export async function submitOrder(formData: FormData): Promise<{
  ok: boolean;
  status: number;
  data: {
    order_code?: string;
    total?: number;
    phone_last4?: string;
    has_preorder?: boolean;
    error?: string;
    fieldErrors?: Record<string, string>;
  };
}> {
  const res = await fetch('/api/orders', {
    method: 'POST',
    body: formData,
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data };
}

export function CartPage({ scrollToAddress = false }: { scrollToAddress?: boolean }) {
  const location = useLocation();
  const { items, subtotal, totalItems, hasPreorder, hasSale, updateQuantity, removeItem, clearCart } =
    useCart();
  const { config } = useSite();
  const { customer } = useAuth();

  const [issues, setIssues] = useState<ValidationIssue[]>([]);
  const [validating, setValidating] = useState(false);

  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);
  const [unclaimedGachaDraws, setUnclaimedGachaDraws] = useState<GachaDrawRecord[]>([]);
  const [includeGachaPrizes, setIncludeGachaPrizes] = useState(true);
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [addressLine, setAddressLine] = useState('');
  const [province, setProvince] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [note, setNote] = useState('');

  const [slipFile, setSlipFile] = useState<File | null>(null);
  const [slipPreview, setSlipPreview] = useState<string | null>(null);

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [copiedBank, setCopiedBank] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [qrZoomOpen, setQrZoomOpen] = useState(false);
  const [confirmation, setConfirmation] = useState<OrderConfirmation | null>(null);

  useEffect(() => {
    const hashId = location.hash ? location.hash.replace(/^#/, '') : '';
    const targetId = hashId || (scrollToAddress && items.length > 0 ? 'address' : '');
    if (targetId) {
      window.setTimeout(() => {
        document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
    }
  }, [location.hash, scrollToAddress, items.length]);

  useEffect(() => {
    if (items.length === 0) {
      setIssues([]);
      return;
    }
    let mounted = true;
    setValidating(true);
    fetch('/api/cart/validate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: items.map((i) => ({
          productId: i.productId,
          quantity: i.quantity,
          selectedOptions: i.selectedOptions,
        })),
      }),
    })
      .then((r) => (r.ok ? r.json() : { issues: [] }))
      .then((data) => {
        if (mounted && Array.isArray(data.issues)) {
          setIssues(data.issues);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) setValidating(false);
      });

    return () => {
      mounted = false;
    };
  }, [items]);

  useEffect(() => {
    if (!customer) {
      setSavedAddresses([]);
      setUnclaimedGachaDraws([]);
      return;
    }
    fetch('/api/gacha/pool')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d && Array.isArray(d.myDraws)) {
          setUnclaimedGachaDraws(
            d.myDraws.filter(
              (dr: GachaDrawRecord) =>
                dr.reward_type === 'physical' && dr.claim_status === 'unclaimed'
            )
          );
        }
      })
      .catch(() => {});
    fetch('/api/account/addresses')
      .then((r) => (r.ok ? r.json() : { addresses: [] }))
      .then((data) => {
        if (Array.isArray(data.addresses)) {
          setSavedAddresses(data.addresses);
          const def =
            data.addresses.find((a: SavedAddress) => a.is_default) || data.addresses[0];
          if (def && !customerName && !addressLine) {
            setCustomerName(def.recipient_name);
            setPhone(def.phone);
            setAddressLine(def.address_line);
            setProvince(def.province);
            setPostalCode(def.postal_code);
          }
        }
      })
      .catch(() => {});
  }, [customer]);

  useEffect(() => {
    return () => {
      if (slipPreview) URL.revokeObjectURL(slipPreview);
    };
  }, [slipPreview]);

  const allDemoZero = items.length > 0 && items.every((i) => i.isDemo && i.price === 0);
  const shippingFee = items.length > 0 ? Number(config.payment.shippingFee) || 0 : 0;
  const total = subtotal + shippingFee;
  const issueMap = new Map(issues.map((iss) => [iss.productId, iss.reason]));
  const hasBlockingIssues = issues.length > 0;

  const handleCopyAccount = async () => {
    try {
      await navigator.clipboard.writeText(config.payment.accountNumber);
      setCopiedBank(true);
      window.setTimeout(() => setCopiedBank(false), 2200);
    } catch {
      // ignore clipboard restriction
    }
  };

  const handleCopyOrderCode = async () => {
    if (!confirmation) return;
    try {
      await navigator.clipboard.writeText(confirmation.order_code);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 2200);
    } catch {
      // ignore
    }
  };

  const handleSlipChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next.slip;
      return next;
    });

    if (!file) {
      setSlipFile(null);
      setSlipPreview(null);
      return;
    }

    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.type)) {
      setSlipFile(null);
      setSlipPreview(null);
      setFieldErrors((prev) => ({
        ...prev,
        slip: 'รองรับเฉพาะไฟล์รูปสลิป JPG, PNG หรือ WebP เท่านั้น',
      }));
      return;
    }

    if (file.size > MAX_SLIP_BYTES) {
      setSlipFile(null);
      setSlipPreview(null);
      setFieldErrors((prev) => ({
        ...prev,
        slip: 'ขนาดไฟล์เกิน 5 MB กรุณาย่อขนาดรูปสลิปก่อนแนบ',
      }));
      return;
    }

    if (slipPreview) URL.revokeObjectURL(slipPreview);
    setSlipFile(file);
    setSlipPreview(URL.createObjectURL(file));
  };

  const validateClient = (): Record<string, string> => {
    const errors: Record<string, string> = {};
    const digits = phone.replace(/[\s-]/g, '');

    if (customerName.trim().length < 2) {
      errors.customer_name = 'กรุณากรอกชื่อ-นามสกุลผู้รับอย่างน้อย 2 ตัวอักษร';
    }
    if (!/^\d{9,10}$/.test(digits)) {
      errors.phone = 'กรุณากรอกเบอร์โทรศัพท์เป็นตัวเลข 9–10 หลัก';
    }
    if (addressLine.trim().length < 5) {
      errors.address_line = 'กรุณากรอกที่อยู่สำหรับจัดส่งให้ครบถ้วน';
    }
    if (province.trim().length < 2) {
      errors.province = 'กรุณากรอกจังหวัด';
    }
    if (!/^\d{5}$/.test(postalCode.trim())) {
      errors.postal_code = 'รหัสไปรษณีย์ต้องเป็นตัวเลข 5 หลัก';
    }
    if (!slipFile) {
      errors.slip = 'กรุณาเลือกรูปสลิปโอนเงินก่อนยืนยันคำสั่งซื้อ';
    }
    return errors;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (items.length === 0) {
      setSubmitError('ตะกร้ายังว่างอยู่ กรุณาเลือกสินค้าก่อนยืนยันคำสั่งซื้อ');
      return;
    }

    if (hasBlockingIssues) {
      setSubmitError('มีสินค้าบางรายการหมดหรือปิดรับแล้ว กรุณาลบหรือปรับจำนวนก่อนยืนยัน');
      return;
    }

    const errors = validateClient();
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0 || !slipFile) {
      const targetId = errors.slip && Object.keys(errors).length === 1 ? 'slip' : 'address';
      document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append(
        'payload',
        JSON.stringify({
          customer_name: customerName.trim(),
          phone: phone.trim(),
          address_line: addressLine.trim(),
          province: province.trim(),
          postal_code: postalCode.trim(),
          note: note.trim(),
          items: items.map((i) => ({
            productId: i.productId,
            quantity: i.quantity,
            selectedOptions: i.selectedOptions,
          })),
          gacha_draw_ids:
            includeGachaPrizes && unclaimedGachaDraws.length > 0
              ? unclaimedGachaDraws.map((d) => d.id)
              : undefined,
        })
      );
      formData.append('slip', slipFile);

      const { ok, data } = await submitOrder(formData);
      if (!ok) {
        if (data.fieldErrors) setFieldErrors(data.fieldErrors);
        setSubmitError(data.error || 'ไม่สามารถยืนยันคำสั่งซื้อได้ กรุณาลองใหม่อีกครั้ง');
        return;
      }

      clearCart();
      setConfirmation({
        order_code: data.order_code || '',
        total: data.total ?? total,
        phone_last4: data.phone_last4 || phone.replace(/\D/g, '').slice(-4),
        has_preorder: Boolean(data.has_preorder),
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {
      setSubmitError('เกิดข้อผิดพลาดในการเชื่อมต่อเซิร์ฟเวอร์ กรุณาลองใหม่อีกครั้ง');
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmation) {
    return (
      <div className="container-dc pt-10 pb-20">
        <div className="double-gold-outer max-w-[600px] mx-auto">
          <div className="double-gold-inner p-6 sm:p-10 text-center space-y-6">
            <img
              src="/assets/xevie-idle-web.webp"
              alt="เซวี่ขอบคุณสำหรับคำสั่งซื้อ"
              className="w-32 h-32 mx-auto object-contain"
            />
            <div className="space-y-2">
              <div className="font-cormorant text-[22px]" style={{ color: 'var(--gold)' }}>
                order received
              </div>
              <h1 className="m-0 text-[26px] sm:text-[32px] font-semibold">
                ได้รับคำสั่งซื้อเรียบร้อยแล้ว
              </h1>
              <p className="m-0 text-[15px] leading-[1.7]" style={{ color: 'var(--muted)' }}>
                จดเลขคำสั่งซื้อด้านล่างไว้สำหรับเช็กสถานะและเลขพัสดุที่หน้า “เช็กพัสดุ”
              </p>
            </div>

            <div
              className="p-6 rounded-[20px] space-y-3"
              style={{ background: '#10061a', border: '1px solid var(--gold)' }}
            >
              <div className="text-[13px]" style={{ color: 'var(--muted)' }}>
                เลขคำสั่งซื้อ
              </div>
              <div
                className="text-[28px] sm:text-[34px] font-bold tracking-wider select-all"
                style={{ color: 'var(--pink-soft)' }}
              >
                {confirmation.order_code}
              </div>
              <div className="text-[14px]" style={{ color: 'var(--muted)' }}>
                เบอร์โทร 4 ตัวท้ายสำหรับยืนยัน:{' '}
                <strong style={{ color: 'var(--cream)' }}>{confirmation.phone_last4}</strong>
              </div>
              <button
                type="button"
                onClick={handleCopyOrderCode}
                className="btn-s min-h-[44px] px-5 text-[14px]"
              >
                {copiedCode ? 'คัดลอกเลขคำสั่งซื้อแล้ว ✓' : 'คัดลอกเลขคำสั่งซื้อ'}
              </button>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Link
                to={`/track?code=${encodeURIComponent(confirmation.order_code)}`}
                className="btn-p flex-1"
              >
                ไปหน้าเช็กพัสดุ
              </Link>
              <Link to="/shop" className="btn-s flex-1">
                กลับไปหน้าร้านค้า
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const addressDone =
    customerName.trim().length >= 2 &&
    /^\d{9,10}$/.test(phone.replace(/[\s-]/g, '')) &&
    addressLine.trim().length >= 5 &&
    province.trim().length >= 2 &&
    /^\d{5}$/.test(postalCode.trim());
  const slipDone = Boolean(slipFile);

  const stepPills = [
    { n: '1', label: 'รายการสินค้า', href: '#items', active: true },
    { n: '2', label: 'ที่อยู่จัดส่ง', href: '#address', active: addressDone },
    { n: '3', label: 'แนบสลิป', href: '#slip', active: slipDone },
  ];

  return (
    <div className="container-dc pt-6 pb-16 sm:pb-24">
      <div className="font-cormorant text-[20px] sm:text-[22px]" style={{ color: 'var(--gold)' }}>
        your cart
      </div>
      <h1 className="mt-1.5 mb-7 text-[30px] sm:text-[44px] font-semibold leading-[1.25]">
        ตะกร้าของเจ้าสาว
      </h1>

      {/* แถบขั้นตอน 1 · 2 · 3 (ตรงตาม cart-checkout.dc.html) */}
      <ol className="m-0 mb-8 sm:mb-10 p-0 list-none flex flex-wrap gap-2.5 sm:gap-3 text-[14.5px] sm:text-[15px]">
        {stepPills.map((s) => (
          <li key={s.n}>
            <a
              href={s.href}
              className="inline-flex items-center gap-2.5 py-2 pr-[18px] pl-2 rounded-full min-h-[46px] box-border"
              style={
                s.active
                  ? {
                      background: 'var(--pink)',
                      color: '#1a0716',
                      fontWeight: 600,
                    }
                  : {
                      border: '1.5px solid var(--line)',
                      color: 'var(--cream)',
                    }
              }
            >
              <span
                className="w-[30px] h-[30px] rounded-full inline-flex items-center justify-center text-[14px] shrink-0"
                style={
                  s.active
                    ? { background: '#1a0716', color: 'var(--pink-soft)' }
                    : { border: '1.5px solid var(--line)', color: 'var(--cream)' }
                }
              >
                {s.n}
              </span>
              <span>{s.label}</span>
            </a>
          </li>
        ))}
      </ol>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="flex flex-col lg:flex-row gap-7 sm:gap-8 items-start"
      >
        {/* คอลัมน์ซ้าย: 1) รายการสินค้า 2) ที่อยู่จัดส่ง 3) แนบสลิป */}
        <div className="w-full lg:flex-[1.6] lg:basis-[560px] min-w-0 flex flex-col gap-7">
          {/* 1. รายการสินค้า */}
          <section
            id="items"
            className="p-5 sm:p-7 rounded-[26px] scroll-mt-24"
            style={{ background: 'var(--card)', border: '1px solid var(--line)' }}
          >
            <h2 className="m-0 mb-5 text-[22px] sm:text-[24px] font-semibold">รายการสินค้า</h2>

            {items.length === 0 ? (
              <div className="py-6 text-center space-y-4">
                <img
                  src="/art/chibi-cart.webp"
                  alt="จิบิเซวี่รอของลงตะกร้า"
                  loading="lazy"
                  className="w-24 h-24 mx-auto object-contain select-none"
                />
                <p className="m-0" style={{ color: 'var(--muted)' }}>
                  ตะกร้ายังว่างอยู่ ไปเลือกของที่ห้องหอก่อนนะ
                </p>
                <Link to="/shop" className="btn-s min-h-[46px]">
                  ไปร้านค้าห้องหอ
                </Link>
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                {hasPreorder && hasSale && (
                  <p
                    role="status"
                    className="m-0 p-3.5 rounded-[14px] text-[14px] leading-relaxed"
                    style={{
                      background: 'rgba(154, 208, 255, 0.1)',
                      border: '1px solid rgba(154, 208, 255, 0.35)',
                      color: 'var(--cream)',
                    }}
                  >
                    หมายเหตุ: ตะกร้ามีทั้งสินค้าพรีออเดอร์และพร้อมส่ง สินค้าจะจัดส่งตามรอบของพรีออเดอร์ (หากต้องการรับของพร้อมส่งก่อน แนะนำแยกสั่งคนละออเดอร์)
                  </p>
                )}

                {items.map((it) => {
                  const tagBg = it.zone === 'preorder' ? '#ff6fc0' : '#f0cf8a';
                  const tagFg = it.zone === 'preorder' ? '#1a0716' : '#2a1a00';
                  const optEntries = Object.entries(it.selectedOptions || {});
                  const issueReason = issueMap.get(it.productId);
                  const unitPriceText =
                    it.isDemo && it.price === 0
                      ? '[ราคา] / ชิ้น'
                      : `฿${it.price.toLocaleString('th-TH')} / ชิ้น`;

                  return (
                    <div
                      key={it.key}
                      className="flex flex-wrap items-center gap-4 sm:gap-5 p-4 rounded-[18px]"
                      style={{
                        background: '#10061a',
                        border: issueReason
                          ? '1px solid var(--danger-border)'
                          : '1px solid rgba(255, 143, 208, 0.2)',
                      }}
                    >
                      <Link
                        to={`/products/${it.slug}`}
                        className="w-[84px] h-[84px] sm:w-[96px] sm:h-[96px] shrink-0 rounded-[14px] overflow-hidden block"
                      >
                        <ProductImage src={it.image} alt={it.name} />
                      </Link>

                      <div className="flex-1 basis-[170px] min-w-0">
                        <span
                          className="inline-block px-3 py-[3px] rounded-full text-[12px] font-semibold"
                          style={{ background: tagBg, color: tagFg }}
                        >
                          {ZONE_LABELS[it.zone]}
                        </span>
                        <Link
                          to={`/products/${it.slug}`}
                          className="block mt-2 text-[17px] sm:text-[18px] font-semibold hover:underline"
                          style={{ color: 'var(--cream)' }}
                        >
                          {it.name}
                        </Link>
                        {optEntries.length > 0 && (
                          <div className="mt-0.5 text-[13px]" style={{ color: 'var(--muted)' }}>
                            {optEntries.map(([k, v]) => `${k}: ${v}`).join(' · ')}
                          </div>
                        )}
                        <div className="mt-1 text-[15px]" style={{ color: 'var(--gold)' }}>
                          {unitPriceText}
                        </div>
                        {issueReason && (
                          <div className="mt-1 text-[13px]" style={{ color: 'var(--danger-text)' }}>
                            {issueReason}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-2.5 ml-auto">
                        <button
                          type="button"
                          className="dc-qty"
                          aria-label={`ลดจำนวน ${it.name}`}
                          onClick={() => updateQuantity(it.key, it.quantity - 1)}
                        >
                          −
                        </button>
                        <span
                          className="min-w-[28px] text-center text-[18px] font-semibold"
                          aria-live="polite"
                        >
                          {it.quantity}
                        </span>
                        <button
                          type="button"
                          className="dc-qty"
                          aria-label={`เพิ่มจำนวน ${it.name}`}
                          onClick={() => updateQuantity(it.key, it.quantity + 1)}
                        >
                          +
                        </button>

                        <button
                          type="button"
                          aria-label={`ลบ ${it.name} ออกจากตะกร้า`}
                          onClick={() => removeItem(it.key)}
                          className="btn-s min-h-[44px] w-[44px] p-0"
                          style={{ borderColor: 'var(--line)' }}
                        >
                          <DcTrashIcon className="w-5 h-5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* ของรางวัลจัดส่งจริงจากตู้สุ่มกาชา (ส่งรวมกับออเดอร์ได้ฟรี) */}
          {customer && unclaimedGachaDraws.length > 0 && (
            <section
              className="p-5 sm:p-6 rounded-[26px] space-y-3"
              style={{
                background: 'rgba(26, 13, 39, 0.85)',
                border: '1px dashed var(--gold)',
              }}
            >
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeGachaPrizes}
                  onChange={(e) => setIncludeGachaPrizes(e.target.checked)}
                  className="mt-1 w-4 h-4 accent-[var(--pink)]"
                />
                <div className="space-y-1 flex-1 min-w-0">
                  <div className="text-[16px] font-semibold" style={{ color: 'var(--gold)' }}>
                    แนบของรางวัลจากตู้สุ่มกาชา ({unclaimedGachaDraws.length} ชิ้น) ส่งพร้อมออเดอร์นี้ฟรี!
                  </div>
                  <p className="m-0 text-[13px] leading-relaxed" style={{ color: 'var(--muted)' }}>
                    {items.length > 0
                      ? 'ระบบจะรวมของรางวัลที่คุณสุ่มได้เข้าในกล่องพัสดุเดียวกันโดยไม่คิดค่าส่งเพิ่ม'
                      : 'หากไม่ได้สั่งซื้อสินค้าเพิ่ม สามารถไปกดแจ้งที่อยู่จัดส่งเฉพาะของรางวัลได้ที่หน้าสุ่มกาชา'}
                  </p>
                </div>
              </label>

              <div className="flex flex-wrap gap-2 pl-7">
                {unclaimedGachaDraws.map((gd) => (
                  <span
                    key={gd.id}
                    className="px-3 py-1 rounded-full text-xs border"
                    style={{
                      borderColor: 'var(--line)',
                      background: '#10061a',
                      color: 'var(--cream)',
                    }}
                  >
                    <strong style={{ color: 'var(--gold)' }}>[{gd.tier.toUpperCase()}]</strong>{' '}
                    {gd.prize_name}
                  </span>
                ))}
              </div>

              {items.length === 0 && (
                <div className="pl-7 pt-1">
                  <Link to="/gacha#gacha-panel" className="btn-s text-xs min-h-[38px] px-4">
                    ไปแจ้งที่อยู่จัดส่งของรางวัลที่หน้าสุ่มกาชา
                  </Link>
                </div>
              )}
            </section>
          )}

          {/* 2. ที่อยู่จัดส่ง */}
          <section
            id="address"
            className="p-5 sm:p-7 rounded-[26px] scroll-mt-24"
            style={{ background: 'var(--card)', border: '1px solid var(--line)' }}
          >
            <h2 className="m-0 mb-5 flex items-center gap-2.5 text-[22px] sm:text-[24px] font-semibold">
              <span style={{ color: '#ffb3de' }}>
                <DcPinIcon className="w-[26px] h-[26px]" />
              </span>
              <span>ที่อยู่จัดส่ง</span>
            </h2>

            {customer && savedAddresses.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 mb-4">
                <span className="text-[13px]" style={{ color: 'var(--muted)' }}>
                  ใช้ที่อยู่ที่บันทึกไว้:
                </span>
                {savedAddresses.map((addr) => (
                  <button
                    key={addr.id}
                    type="button"
                    onClick={() => {
                      setCustomerName(addr.recipient_name);
                      setPhone(addr.phone);
                      setAddressLine(addr.address_line);
                      setProvince(addr.province);
                      setPostalCode(addr.postal_code);
                    }}
                    className="btn-ghost text-[13px] min-h-[40px] px-3.5"
                  >
                    {addr.label} ({addr.recipient_name})
                  </button>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-[18px]">
              <div className="min-w-0">
                <label className="dc-label" htmlFor="f-name">
                  ชื่อ-นามสกุล
                </label>
                <input
                  id="f-name"
                  className="dc-field"
                  type="text"
                  autoComplete="name"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  aria-invalid={Boolean(fieldErrors.customer_name)}
                  placeholder="ชื่อผู้รับ"
                />
                {fieldErrors.customer_name && (
                  <p className="mt-1.5 mb-0 text-[13px]" style={{ color: 'var(--danger-text)' }}>
                    {fieldErrors.customer_name}
                  </p>
                )}
              </div>

              <div className="min-w-0">
                <label className="dc-label" htmlFor="f-tel">
                  เบอร์โทร
                </label>
                <input
                  id="f-tel"
                  className="dc-field"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  aria-invalid={Boolean(fieldErrors.phone)}
                  placeholder="0xx-xxx-xxxx"
                />
                {fieldErrors.phone && (
                  <p className="mt-1.5 mb-0 text-[13px]" style={{ color: 'var(--danger-text)' }}>
                    {fieldErrors.phone}
                  </p>
                )}
              </div>

              <div className="sm:col-span-2 min-w-0">
                <label className="dc-label" htmlFor="f-addr">
                  ที่อยู่
                </label>
                <textarea
                  id="f-addr"
                  className="dc-field"
                  autoComplete="street-address"
                  value={addressLine}
                  onChange={(e) => setAddressLine(e.target.value)}
                  aria-invalid={Boolean(fieldErrors.address_line)}
                  placeholder="บ้านเลขที่ ซอย ถนน ตำบล/แขวง อำเภอ/เขต"
                />
                {fieldErrors.address_line && (
                  <p className="mt-1.5 mb-0 text-[13px]" style={{ color: 'var(--danger-text)' }}>
                    {fieldErrors.address_line}
                  </p>
                )}
              </div>

              <div className="min-w-0">
                <label className="dc-label" htmlFor="f-prov">
                  จังหวัด
                </label>
                <input
                  id="f-prov"
                  className="dc-field"
                  type="text"
                  autoComplete="address-level1"
                  value={province}
                  onChange={(e) => setProvince(e.target.value)}
                  aria-invalid={Boolean(fieldErrors.province)}
                  placeholder="จังหวัด"
                />
                {fieldErrors.province && (
                  <p className="mt-1.5 mb-0 text-[13px]" style={{ color: 'var(--danger-text)' }}>
                    {fieldErrors.province}
                  </p>
                )}
              </div>

              <div className="min-w-0">
                <label className="dc-label" htmlFor="f-zip">
                  รหัสไปรษณีย์
                </label>
                <input
                  id="f-zip"
                  className="dc-field"
                  type="text"
                  inputMode="numeric"
                  maxLength={5}
                  autoComplete="postal-code"
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value.replace(/\D/g, '').slice(0, 5))}
                  aria-invalid={Boolean(fieldErrors.postal_code)}
                  placeholder="xxxxx"
                />
                {fieldErrors.postal_code && (
                  <p className="mt-1.5 mb-0 text-[13px]" style={{ color: 'var(--danger-text)' }}>
                    {fieldErrors.postal_code}
                  </p>
                )}
              </div>

              <div className="sm:col-span-2 min-w-0">
                <label className="dc-label" htmlFor="f-note">
                  หมายเหตุถึงเซวี่ (ถ้ามี)
                </label>
                <input
                  id="f-note"
                  className="dc-field"
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="เช่น ฝากถึงสามีเก่า…"
                />
              </div>
            </div>
          </section>

          {/* 3. ชำระเงินและแนบสลิป */}
          <section
            id="slip"
            className="p-5 sm:p-7 rounded-[26px] scroll-mt-24"
            style={{ background: 'var(--card)', border: '1px solid var(--line)' }}
          >
            <h2 className="m-0 mb-5 flex items-center gap-2.5 text-[22px] sm:text-[24px] font-semibold">
              <span style={{ color: '#9ad0ff' }}>
                <DcUploadIcon className="w-[26px] h-[26px]" />
              </span>
              <span>ชำระเงินและแนบสลิป</span>
            </h2>

            <div className="flex flex-col md:flex-row gap-6">
              {/* กล่องข้อมูลบัญชีธนาคาร + QR พร้อมเพย์ */}
              <div
                className="flex-1 md:basis-[240px] min-w-0 p-5 rounded-[18px]"
                style={{
                  border: '1.5px dashed var(--gold)',
                  background: 'rgba(240, 207, 138, 0.06)',
                }}
              >
                <div className="text-[14px] font-semibold" style={{ color: 'var(--gold)' }}>
                  โอนเข้าบัญชี
                </div>
                <div className="mt-2.5 text-[16px] leading-[1.9]">
                  ธนาคาร: {config.payment.bankName || '[ชื่อธนาคาร]'}
                  <br />
                  เลขบัญชี:{' '}
                  <span className="select-all">{config.payment.accountNumber || '[เลขบัญชี]'}</span>
                  <br />
                  ชื่อบัญชี: {config.payment.accountHolder || '[ชื่อบัญชี]'}
                </div>

                <button
                  type="button"
                  onClick={handleCopyAccount}
                  className="mt-2.5 btn-ghost min-h-[40px] px-4 text-[13px]"
                >
                  {copiedBank ? 'คัดลอกเลขบัญชีแล้ว ✓' : 'คัดลอกเลขบัญชี'}
                </button>

                {config.payment.qrImageUrl ? (
                  <div className="mt-4 space-y-2.5">
                    <button
                      type="button"
                      onClick={() => setQrZoomOpen(true)}
                      aria-label="ขยายดูรูปช่องทางชำระเงิน / QR พร้อมเพย์"
                      className="group relative w-[168px] sm:w-[184px] rounded-[16px] bg-white p-2 border-2 border-[var(--gold)] overflow-hidden block cursor-pointer shadow-[0_8px_24px_rgba(0,0,0,0.45)]"
                    >
                      <img
                        src={config.payment.qrImageUrl}
                        alt="QR พร้อมเพย์ / ช่องทางชำระเงิน"
                        className="w-full h-auto object-contain block rounded-[10px] transition-transform duration-200 group-hover:scale-[1.02]"
                      />
                    </button>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setQrZoomOpen(true)}
                        className="btn-ghost min-h-[38px] px-3.5 text-[12.5px]"
                      >
                        ขยายรูป QR
                      </button>
                      <a
                        href={config.payment.qrImageUrl}
                        download="xevie-payment-qr"
                        className="btn-s min-h-[38px] px-3.5 text-[12.5px]"
                      >
                        <DcDownloadIcon className="w-3.5 h-3.5" />
                        <span>บันทึกรูป QR</span>
                      </a>
                    </div>
                  </div>
                ) : (
                  <div
                    className="mt-3.5 w-[128px] h-[128px] rounded-[14px] flex items-center justify-center text-center text-[12px] font-mono"
                    style={{
                      color: 'var(--muted)',
                      background:
                        'repeating-linear-gradient(135deg, rgba(255,255,255,.05) 0 10px, rgba(255,255,255,0) 10px 20px), #10061a',
                    }}
                  >
                    QR
                    <br />
                    พร้อมเพย์
                  </div>
                )}
              </div>

              {/* กล่องอัปโหลดรูปสลิป + พรีวิว */}
              <div className="flex-[1.2] md:basis-[300px] min-w-0 flex flex-col gap-3">
                <label
                  htmlFor="f-slip"
                  className="relative flex flex-col items-center justify-center gap-2.5 min-h-[210px] p-6 rounded-[18px] text-center cursor-pointer box-border focus-within:outline-2 focus-within:outline-[var(--pink)]"
                  style={{
                    border: fieldErrors.slip
                      ? '2px dashed #ff7a9e'
                      : '2px dashed var(--blue)',
                    background: 'rgba(154, 208, 255, 0.06)',
                  }}
                >
                  <span style={{ color: '#9ad0ff' }}>
                    <DcUploadIcon className="w-10 h-10" />
                  </span>
                  <span className="text-[17px] font-semibold">แตะเพื่อเลือกรูปสลิป</span>
                  <span className="text-[14px]" style={{ color: 'var(--muted)' }}>
                    รองรับ JPG / PNG / WebP ขนาดไม่เกิน 5 MB
                  </span>
                  <span
                    className="mt-1 px-4 py-1.5 rounded-full text-[14px] max-w-full truncate"
                    style={{ background: '#10061a', color: 'var(--cream)' }}
                  >
                    {slipFile ? slipFile.name : 'ยังไม่ได้เลือกไฟล์'}
                  </span>
                  <input
                    id="f-slip"
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleSlipChange}
                    className="sr-only"
                  />
                </label>

                {fieldErrors.slip && (
                  <p role="alert" className="m-0 text-[13.5px]" style={{ color: 'var(--danger-text)' }}>
                    {fieldErrors.slip}
                  </p>
                )}

                {slipPreview && (
                  <div
                    className="p-3.5 rounded-[18px] text-center space-y-2"
                    style={{ background: '#10061a', border: '1px solid var(--line)' }}
                  >
                    <div className="text-[13px] font-semibold" style={{ color: 'var(--gold)' }}>
                      ตัวอย่างรูปสลิปก่อนส่ง
                    </div>
                    <img
                      src={slipPreview}
                      alt="ตัวอย่างรูปสลิปโอนเงิน"
                      className="max-h-56 mx-auto rounded-xl object-contain"
                    />
                  </div>
                )}
              </div>
            </div>
          </section>
        </div>

        {/* คอลัมน์ขวา: สรุปคำสั่งซื้อ (ตรงตาม cart-checkout.dc.html) */}
        <aside
          className="w-full lg:flex-1 lg:basis-[340px] lg:sticky lg:top-8 min-w-0 p-6 sm:p-[30px] rounded-[28px]"
          style={{
            background: 'linear-gradient(170deg, rgba(255, 111, 192, 0.18), rgba(26, 13, 39, 0.95))',
            border: '1.5px solid var(--pink)',
            boxShadow: '0 0 50px rgba(255, 111, 192, 0.18)',
          }}
        >
          <h2 className="m-0 mb-5 text-[24px] font-semibold">สรุปคำสั่งซื้อ</h2>

          <div className="flex flex-col gap-3 text-[16px]">
            <div className="flex justify-between gap-3">
              <span style={{ color: 'var(--muted)' }}>จำนวนสินค้า</span>
              <span>{totalItems} ชิ้น</span>
            </div>
            <div className="flex justify-between gap-3">
              <span style={{ color: 'var(--muted)' }}>ค่าสินค้า</span>
              <span>
                {items.length === 0 || allDemoZero
                  ? '[ยอดสินค้า]'
                  : `฿${subtotal.toLocaleString('th-TH')}`}
              </span>
            </div>
            <div className="flex justify-between gap-3">
              <span style={{ color: 'var(--muted)' }}>ค่าจัดส่ง</span>
              <span>
                {items.length === 0 ? '[ค่าส่ง]' : `฿${shippingFee.toLocaleString('th-TH')}`}
              </span>
            </div>
            <div className="h-px my-1.5" style={{ background: 'var(--line)' }} />
            <div className="flex justify-between gap-3 text-[20px] font-semibold">
              <span>ยอดรวม</span>
              <span style={{ color: 'var(--gold)' }}>
                {items.length === 0 || allDemoZero
                  ? '[ยอดรวม]'
                  : `฿${total.toLocaleString('th-TH')}`}
              </span>
            </div>
          </div>

          {submitError && (
            <p
              role="alert"
              className="mt-4 mb-0 p-3.5 rounded-[14px] text-[14px] leading-relaxed"
              style={{
                background: 'var(--danger-bg)',
                border: '1px solid var(--danger-border)',
                color: 'var(--danger-text)',
              }}
            >
              {submitError}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting || validating || hasBlockingIssues}
            className="btn-p w-full mt-[26px]"
          >
            <DcCheckIcon className="w-5 h-5" />
            <span>
              {submitting
                ? 'กำลังส่งคำสั่งซื้อ…'
                : validating
                  ? 'กำลังตรวจสอบตะกร้า…'
                  : 'ยืนยันคำสั่งซื้อ'}
            </span>
          </button>

          <p className="mt-[18px] mb-0 text-[14px] leading-[1.7]" style={{ color: 'var(--muted)' }}>
            หลังยืนยัน ระบบจะออกเลขคำสั่งซื้อให้ และเมื่อเซวี่จัดส่งแล้ว จะนำเลขพัสดุมาให้เช็กได้ที่หน้า “เช็กพัสดุ”
          </p>

          <Link
            to="/shop"
            className="inline-block mt-3.5 text-[15px] font-medium hover:underline"
            style={{ color: 'var(--pink-soft)' }}
          >
            ← เลือกของเพิ่ม
          </Link>
        </aside>
      </form>

      {/* Lightbox ขยายรูป QR ช่องทางชำระเงิน */}
      {qrZoomOpen && config.payment.qrImageUrl && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="รูปช่องทางชำระเงิน / QR พร้อมเพย์"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
          onClick={() => setQrZoomOpen(false)}
        >
          <div
            className="double-gold-outer max-w-md w-full"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="double-gold-inner p-5 sm:p-6 space-y-4" style={{ background: '#14091f' }}>
              <div className="flex items-center justify-between gap-3">
                <h3 className="m-0 text-[18px] font-semibold">สแกนชำระเงิน</h3>
                <button
                  type="button"
                  onClick={() => setQrZoomOpen(false)}
                  aria-label="ปิดหน้าต่าง"
                  className="icon-btn"
                >
                  ✕
                </button>
              </div>
              <div className="rounded-2xl bg-white p-3 flex items-center justify-center">
                <img
                  src={config.payment.qrImageUrl}
                  alt="QR พร้อมเพย์ / ช่องทางชำระเงิน"
                  className="max-h-[68vh] w-auto object-contain rounded-xl"
                />
              </div>
              <div className="flex justify-end">
                <a
                  href={config.payment.qrImageUrl}
                  download="xevie-payment-qr"
                  className="btn-p min-h-[44px] px-5 text-[14.5px]"
                >
                  <DcDownloadIcon className="w-4 h-4" />
                  <span>บันทึกรูปลงเครื่อง</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
