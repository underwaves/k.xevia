import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useSite } from '@/context/SiteContext';
import type { Product, ProductZone } from '@/types';
import { formatThaiDate, ProductCard } from '@/components/ProductCard';
import {
  DcArrowRightIcon,
  DcCartIcon,
  DcDownloadIcon,
  DcPinIcon,
  DcSearchIcon,
  DcUploadIcon,
} from '@/components/GhostBrideOrnaments';

type ShopFilter = 'all' | 'preorder' | 'sale' | 'giveaway';

const BASE_FILTER_CHIPS: Array<{ id: ShopFilter; label: string }> = [
  { id: 'all', label: 'ทั้งหมด' },
  { id: 'preorder', label: 'พรีออเดอร์' },
  { id: 'sale', label: 'พร้อมส่ง' },
  { id: 'giveaway', label: 'แจกฟรี' },
];

interface OrderStepItem {
  n: string;
  title: string;
  text: string;
  cta: string;
  to?: string;
  scrollToProducts?: boolean;
  icon: 'cart' | 'pin' | 'upload' | 'search';
  accent: string;
  iconBg: string;
  iconBorder: string;
}

const ORDER_STEPS: OrderStepItem[] = [
  {
    n: '01',
    title: 'ใส่ตะกร้า',
    text: 'เลือกของที่ถูกใจแล้วกดใส่ตะกร้า',
    cta: 'เลือกของด้านบน',
    scrollToProducts: true,
    icon: 'cart',
    accent: '#ffb3de',
    iconBg: 'rgba(255, 111, 192, 0.18)',
    iconBorder: 'rgba(255, 143, 208, 0.45)',
  },
  {
    n: '02',
    title: 'กรอกที่อยู่',
    text: 'ใส่ชื่อ เบอร์โทร และที่อยู่จัดส่งให้ครบ',
    cta: 'ไปหน้าตะกร้า',
    to: '/cart#address',
    icon: 'pin',
    accent: '#f0cf8a',
    iconBg: 'rgba(240, 207, 138, 0.15)',
    iconBorder: 'rgba(240, 207, 138, 0.42)',
  },
  {
    n: '03',
    title: 'แนบสลิป',
    text: 'โอนเงินตามยอดแล้วอัปโหลดสลิปยืนยัน',
    cta: 'แนบสลิปโอนเงิน',
    to: '/cart#slip',
    icon: 'upload',
    accent: '#9ad0ff',
    iconBg: 'rgba(154, 208, 255, 0.16)',
    iconBorder: 'rgba(154, 208, 255, 0.42)',
  },
  {
    n: '04',
    title: 'เช็กพัสดุ',
    text: 'นำเลขคำสั่งซื้อมาตามดูสถานะจัดส่ง',
    cta: 'ไปหน้าเช็กพัสดุ',
    to: '/track',
    icon: 'search',
    accent: '#ffb3de',
    iconBg: 'rgba(255, 111, 192, 0.18)',
    iconBorder: 'rgba(255, 143, 208, 0.45)',
  },
];

function OrderStepIcon({ kind }: { kind: OrderStepItem['icon'] }) {
  if (kind === 'pin') return <DcPinIcon className="w-6 h-6" />;
  if (kind === 'upload') return <DcUploadIcon className="w-6 h-6" />;
  if (kind === 'search') return <DcSearchIcon className="w-6 h-6" />;
  return <DcCartIcon className="w-6 h-6" />;
}

const FALLBACK_PRODUCTS: Product[] = [
  {
    id: 101,
    slug: 'demo-mousepad-veil',
    name: 'มูสแพดเจ้าสาวผี',
    zone: 'preorder',
    category_id: 2,
    category_name: 'มูสแพด',
    price: 0,
    images: ['placeholder:mousepad'],
    description: 'แผ่นรองเมาส์ลายเจ้าสาวผี',
    options: [],
    stock: null,
    preorder_close_at: null,
    estimated_ship_at: null,
    download_file_key: null,
    download_filename: null,
    device_tag: null,
    allow_download: false,
    is_featured: true,
    is_active: true,
    is_demo: true,
    created_at: '',
    updated_at: '',
  },
  {
    id: 102,
    slug: 'demo-standee-xevie',
    name: 'สแตนดี้เซวี่',
    zone: 'preorder',
    category_id: 3,
    category_name: 'สแตนดี้',
    price: 0,
    images: ['placeholder:standee'],
    description: 'ตั้งโต๊ะให้เซวี่เฝ้าห้อง',
    options: [],
    stock: null,
    preorder_close_at: null,
    estimated_ship_at: null,
    download_file_key: null,
    download_filename: null,
    device_tag: null,
    allow_download: false,
    is_featured: true,
    is_active: true,
    is_demo: true,
    created_at: '',
    updated_at: '',
  },
  {
    id: 103,
    slug: 'demo-keychain-bow',
    name: 'พวงกุญแจกุหลาบ',
    zone: 'sale',
    category_id: 4,
    category_name: 'พวงกุญแจ',
    price: 0,
    images: ['placeholder:keychain'],
    description: 'พร้อมส่งทันที',
    options: [],
    stock: 15,
    preorder_close_at: null,
    estimated_ship_at: null,
    download_file_key: null,
    download_filename: null,
    device_tag: null,
    allow_download: false,
    is_featured: true,
    is_active: true,
    is_demo: true,
    created_at: '',
    updated_at: '',
  },
  {
    id: 104,
    slug: 'demo-free-wallpaper-chains',
    name: 'วอลเปเปอร์เจ้าสาวผี ห้องหอโซ่ชมพู',
    zone: 'giveaway',
    category_id: 1,
    category_name: 'ของแจกฟรี',
    price: 0,
    images: ['/art/promo-gothic-chains.webp'],
    description: 'แจกฟรีสำหรับสาวก ตกแต่งหน้าจอคอมและมือถือให้มีเซวี่เฝ้าอยู่',
    options: [],
    stock: null,
    preorder_close_at: null,
    estimated_ship_at: null,
    download_file_key: null,
    download_filename: null,
    device_tag: 'both',
    allow_download: true,
    is_featured: true,
    is_active: true,
    is_demo: true,
    created_at: '',
    updated_at: '',
  },
];

export function ShopPage() {
  const { config } = useSite();
  const allowFree = Boolean(config.features.enableFreeWallpapers);
  const [searchParams, setSearchParams] = useSearchParams();
  const rawZone = searchParams.get('zone');
  const activeFilter: ShopFilter =
    rawZone === 'preorder'
      ? 'preorder'
      : rawZone === 'sale'
        ? 'sale'
        : rawZone === 'giveaway' && allowFree
          ? 'giveaway'
          : 'all';

  const filterChips = allowFree
    ? BASE_FILTER_CHIPS
    : BASE_FILTER_CHIPS.filter((c) => c.id !== 'giveaway');

  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    fetch('/api/products')
      .then((r) => {
        if (!r.ok) throw new Error('fetch-failed');
        return r.json();
      })
      .then((data) => {
        if (!mounted) return;
        if (Array.isArray(data.products)) {
          setAllProducts(data.products as Product[]);
        } else {
          setAllProducts(FALLBACK_PRODUCTS);
        }
      })
      .catch(() => {
        if (mounted) setAllProducts(FALLBACK_PRODUCTS);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  const handleFilterPick = (id: ShopFilter) => {
    const next = new URLSearchParams(searchParams);
    if (id === 'all') next.delete('zone');
    else next.set('zone', id as ProductZone);
    setSearchParams(next);
  };

  const poolProducts = allowFree
    ? allProducts
    : allProducts.filter((p) => p.zone !== 'giveaway');
  const visibleProducts = poolProducts.filter(
    (p) => activeFilter === 'all' || p.zone === activeFilter
  );

  // ดึงข้อมูลวันปิดรับและกำหนดส่งจากสินค้าพรีออเดอร์ที่เปิดอยู่ (ถ้ามี) มิฉะนั้นแสดง placeholder ตามต้นแบบ
  const openPreorder = allProducts.find(
    (p) => p.zone === 'preorder' && (p.preorder_close_at || p.estimated_ship_at)
  );
  const closeWindowLabel = openPreorder?.preorder_close_at
    ? `ถึง ${formatThaiDate(openPreorder.preorder_close_at)}`
    : '[วันที่เริ่ม – วันที่ปิดรับ]';
  const shipEstimateLabel = openPreorder?.estimated_ship_at || '[เดือน / ช่วงเวลา]';

  return (
    <div className="container-dc pt-6 pb-16 sm:pb-24">
      <div className="flex flex-wrap items-center justify-between gap-6 mb-7">
        <div>
          <div className="font-cormorant text-[20px] sm:text-[22px]" style={{ color: 'var(--gold)' }}>
            the bridal chamber shop
          </div>
          <h1 className="mt-1.5 mb-2.5 text-[32px] sm:text-[48px] font-semibold leading-[1.25]">
            ร้านค้าห้องหอ
          </h1>
          <p
            className="m-0 max-w-[620px] text-[16px] sm:text-[17px] leading-[1.75]"
            style={{ color: 'var(--muted)' }}
          >
            เลือกของจากห้องหอของเซวี่ ทั้งพรีออเดอร์ที่เปิดรับตามรอบ ของพร้อมส่ง และโซนของแจกฟรีสำหรับสาวก
          </p>
        </div>

        <img
          src="/art/chibi-angel-wing.webp"
          alt="จิบิเซวี่ต้อนรับหน้าร้าน"
          loading="lazy"
          className="hidden md:block w-24 h-24 object-contain select-none dc-glow"
        />
      </div>

      {/* ตัวกรอง ทั้งหมด / พรีออเดอร์ / พร้อมส่ง / แจกฟรี */}
      <div
        role="group"
        aria-label="กรองสินค้า"
        className="flex flex-wrap gap-2.5 mb-6"
      >
        {filterChips.map((c) => {
          const on = activeFilter === c.id;
          return (
            <button
              key={c.id}
              type="button"
              aria-pressed={on}
              onClick={() => handleFilterPick(c.id)}
              className={`dc-chip ${on ? 'is-active' : ''}`}
            >
              {c.label}
            </button>
          );
        })}
      </div>

      {activeFilter === 'giveaway' && allowFree && (
        <div
          className="flex flex-wrap items-center justify-between gap-4 mb-6 px-5 sm:px-6 py-4 rounded-[18px] text-[14.5px] sm:text-[15px]"
          style={{
            border: '1.5px solid rgba(154, 208, 255, 0.5)',
            background: 'rgba(154, 208, 255, 0.08)',
          }}
        >
          <span>
            โซนของแจกฟรีจากห้องหอของเซวี่ · กดรับไฟล์ได้ฟรีไม่มีค่าใช้จ่าย และสามารถแวะดูคลังวอลเปเปอร์ครบชุดได้ด้วย
          </span>
          <Link to="/wallpapers" className="btn-b min-h-[42px] px-4 text-[14px] shrink-0">
            <DcDownloadIcon className="w-4 h-4" />
            <span>คลังวอลเปเปอร์ฟรีทั้งหมด</span>
          </Link>
        </div>
      )}

      {/* แถบประกาศรอบพรีออเดอร์ (เส้นประสีทอง ตาม shop.dc.html) */}
      <div
        className="flex flex-wrap items-center gap-x-4 gap-y-1.5 mb-8 px-5 sm:px-6 py-4 rounded-[18px] text-[14.5px] sm:text-[15px] leading-[1.6]"
        style={{
          border: '1.5px dashed var(--gold)',
          background: 'rgba(240, 207, 138, 0.06)',
        }}
      >
        <span className="font-semibold" style={{ color: 'var(--gold)' }}>
          รอบพรีออเดอร์
        </span>
        <span>เปิด–ปิดรับ: {closeWindowLabel}</span>
        <span className="hidden sm:inline" style={{ color: 'var(--muted)' }}>
          ·
        </span>
        <span>คาดว่าจัดส่ง: {shipEstimateLabel}</span>
      </div>

      {/* กริดสินค้า: 2 คอลัมน์บนมือถือ, 3 คอลัมน์บนจอคอม (ตาม PROMPT.md) */}
      <div id="shop-products" className="scroll-mt-24">
        {loading ? (
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-6">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="aspect-[3/4] rounded-[20px] animate-pulse"
                style={{ background: 'var(--card)', border: '1px solid var(--line)' }}
              />
            ))}
          </div>
        ) : visibleProducts.length === 0 ? (
          <div
            className="p-10 rounded-[22px] text-center space-y-4"
            style={{ background: 'var(--card)', border: '1px solid var(--line)' }}
          >
            <p className="m-0 text-[16px]" style={{ color: 'var(--muted)' }}>
              ยังไม่มีสินค้าในหมวดนี้ในขณะนี้
            </p>
            <button
              type="button"
              onClick={() => handleFilterPick('all')}
              className="btn-s min-h-[44px]"
            >
              ดูสินค้าทั้งหมด
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-6">
            {visibleProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </div>

      {/* ขั้นตอนสั่งซื้อ 4 ขั้น (ไอคอนเส้นคมชัดตรงตาม shop.dc.html พร้อมลิงก์ใช้งานจริง) */}
      <section className="mt-14 sm:mt-[72px]" aria-labelledby="order-steps-heading">
        <div className="flex items-center gap-4 mb-6">
          <h2
            id="order-steps-heading"
            className="m-0 text-[24px] sm:text-[28px] font-semibold shrink-0"
          >
            ขั้นตอนสั่งซื้อ
          </h2>
          <div
            className="flex-1 h-px"
            style={{ background: 'linear-gradient(90deg, var(--line), transparent)' }}
          />
        </div>

        <ol className="m-0 p-0 list-none grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-[18px]">
          {ORDER_STEPS.map((s) => {
            const inner = (
              <>
                <div className="flex items-center justify-between gap-3">
                  <span
                    className="w-[50px] h-[50px] rounded-full inline-flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105"
                    style={{
                      background: s.iconBg,
                      border: `1px solid ${s.iconBorder}`,
                      color: s.accent,
                      boxShadow: `0 0 20px ${s.iconBg}`,
                    }}
                  >
                    <OrderStepIcon kind={s.icon} />
                  </span>
                  <span
                    className="font-cormorant text-[36px] leading-none select-none"
                    style={{ color: 'var(--gold)' }}
                  >
                    {s.n}
                  </span>
                </div>

                <div className="mt-4">
                  <h3
                    className="m-0 mb-1.5 text-[19px] font-semibold"
                    style={{ color: 'var(--cream)' }}
                  >
                    {s.title}
                  </h3>
                  <p className="m-0 text-[15px] leading-[1.65]" style={{ color: 'var(--muted)' }}>
                    {s.text}
                  </p>
                </div>

                <div
                  className="mt-auto pt-4 flex items-center justify-between text-[13.5px] font-medium"
                  style={{
                    borderTop: '1px solid rgba(255, 143, 208, 0.14)',
                    color: s.accent,
                  }}
                >
                  <span>{s.cta}</span>
                  {s.scrollToProducts ? (
                    <span aria-hidden="true" className="text-[15px] leading-none">
                      ↑
                    </span>
                  ) : (
                    <DcArrowRightIcon className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                  )}
                </div>
              </>
            );

            const cardStyle: React.CSSProperties = {
              background:
                'radial-gradient(220px 140px at 100% 0%, rgba(255, 111, 192, 0.09), transparent 72%), linear-gradient(165deg, #211031, var(--card))',
              border: '1px solid var(--line)',
            };

            return (
              <li key={s.n} className="flex">
                {s.to ? (
                  <Link
                    to={s.to}
                    style={cardStyle}
                    className="group w-full p-5 sm:p-6 rounded-[20px] flex flex-col gap-2 no-underline transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--pink)]"
                  >
                    {inner}
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      document
                        .getElementById('shop-products')
                        ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                    }
                    style={cardStyle}
                    className="group w-full p-5 sm:p-6 rounded-[20px] flex flex-col gap-2 text-left cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--pink)]"
                  >
                    {inner}
                  </button>
                )}
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}
