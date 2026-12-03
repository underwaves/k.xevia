import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useCart } from '@/context/CartContext';
import { ZONE_LABELS, type Product } from '@/types';
import { ProductPlaceholderArt } from './GhostBrideOrnaments';

export function isProductPreorderClosed(product: Product): boolean {
  if (product.zone !== 'preorder' || !product.preorder_close_at) return false;
  const ms = Date.parse(product.preorder_close_at);
  return !Number.isNaN(ms) && Date.now() > ms;
}

export function formatThaiDate(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('th-TH', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function formatPrice(product: Product): string {
  if (product.zone === 'giveaway') return 'ฟรี';
  if (product.is_demo && product.price === 0) return '[ราคา]';
  return `฿${product.price.toLocaleString('th-TH')}`;
}

export function ProductImage({
  src,
  categoryName,
  alt,
  className = 'w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]',
}: {
  src?: string;
  categoryName?: string;
  alt: string;
  className?: string;
}) {
  if (!src || src.startsWith('placeholder:')) {
    const kind = src ? src.replace('placeholder:', '') : undefined;
    return <ProductPlaceholderArt kind={kind} label={categoryName} alt={alt} />;
  }
  return <img src={src} alt={alt} loading="lazy" className={className} />;
}

export function ZoneChip({ zone }: { zone: Product['zone'] }) {
  return <span className={`xevie-chip zone-chip-${zone}`}>{ZONE_LABELS[zone]}</span>;
}

export function ProductCard({ product }: { product: Product }) {
  const { addItem } = useCart();
  const [added, setAdded] = useState(false);
  const [downloadMsg, setDownloadMsg] = useState<string | null>(null);

  const closed = isProductPreorderClosed(product);
  const soldOut = product.zone === 'sale' && (product.stock ?? 0) <= 0;
  const unavailable = closed || soldOut;

  const tagBg =
    product.zone === 'preorder'
      ? '#ff6fc0'
      : product.zone === 'sale'
        ? '#f0cf8a'
        : '#9ad0ff';
  const tagFg =
    product.zone === 'preorder'
      ? '#1a0716'
      : product.zone === 'sale'
        ? '#2a1a00'
        : '#07182b';

  const actionLabel =
    product.zone === 'preorder'
      ? 'จองเลย'
      : product.zone === 'sale'
        ? 'ใส่ตะกร้า'
        : product.allow_download
          ? 'รับไฟล์ฟรี'
          : 'ดูภาพตัวอย่าง';

  const handleActionClick = () => {
    if (product.zone === 'giveaway') {
      if (!product.allow_download) {
        window.location.href = `/products/${encodeURIComponent(product.slug)}`;
        return;
      }
      if (product.download_file_key) {
        window.location.href = `/api/products/${encodeURIComponent(product.slug)}/download`;
        return;
      }
      const fallbackImg = product.images[0];
      if (fallbackImg && !fallbackImg.startsWith('placeholder:')) {
        const a = document.createElement('a');
        a.href = fallbackImg;
        const ext = fallbackImg.split('.').pop()?.split('?')[0] || 'webp';
        a.download = `${product.slug || 'xevie-freebie'}.${ext}`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        return;
      }
      setDownloadMsg('ยังไม่มีไฟล์ให้ดาวน์โหลดในรายการนี้');
      return;
    }

    // เลือกตัวเลือกเริ่มต้นให้อัตโนมัติเมื่อกดจอง/ใส่ตะกร้าด่วนจากการ์ดหน้าร้าน
    const defaultOptions: Record<string, string> = {};
    for (const grp of product.options || []) {
      if (grp.required && grp.choices.length > 0) {
        defaultOptions[grp.name] = grp.choices[0];
      }
    }
    addItem(product, defaultOptions, 1);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 2000);
  };

  const hoverToneClass =
    product.zone === 'sale'
      ? 'xevie-hover-card--gold'
      : product.zone === 'giveaway'
        ? 'xevie-hover-card--blue'
        : '';

  return (
    <article
      className={`xevie-hover-card ${hoverToneClass} group flex flex-col min-w-0 rounded-[18px] sm:rounded-[22px] overflow-hidden`}
      style={{
        background: 'var(--card)',
        border: '1px solid var(--line)',
      }}
    >
      {/* ภาพสินค้าอัตราส่วน 1:1 ตรงตาม shop.dc.html */}
      <Link
        to={`/products/${product.slug}`}
        className="relative aspect-square w-full overflow-hidden block"
        onContextMenu={product.allow_download ? undefined : (e) => e.preventDefault()}
      >
        <div className={unavailable ? 'w-full h-full opacity-55 grayscale-[30%]' : 'w-full h-full'}>
          <ProductImage
            src={product.images[0]}
            categoryName={product.category_name}
            alt={product.name}
          />
        </div>

        <span
          className="absolute left-2.5 top-2.5 sm:left-3.5 sm:top-3.5 px-2.5 sm:px-3.5 py-1 rounded-full text-[11.5px] sm:text-[13px] font-semibold"
          style={{ background: tagBg, color: tagFg }}
        >
          {ZONE_LABELS[product.zone]}
        </span>

        {unavailable && (
          <span
            className="absolute right-2.5 top-2.5 sm:right-3.5 sm:top-3.5 px-2.5 py-1 rounded-full text-[11px] sm:text-[12px] font-semibold border"
            style={{
              background: 'var(--danger-bg)',
              borderColor: 'var(--danger-border)',
              color: 'var(--danger-text)',
            }}
          >
            {closed ? 'ปิดรับแล้ว' : 'สินค้าหมด'}
          </span>
        )}
      </Link>

      {/* รายละเอียดการ์ด */}
      <div className="p-3.5 sm:p-[20px_22px_24px] flex flex-col flex-1">
        <Link to={`/products/${product.slug}`} className="block">
          <h2
            className="m-0 text-[18px] sm:text-[22px] font-bold leading-[1.38] line-clamp-2 hover:underline"
            style={{ color: 'var(--cream)' }}
          >
            {product.name}
          </h2>
        </Link>

        <p
          className="mt-1.5 mb-0 text-[13px] sm:text-[14px] leading-[1.6] line-clamp-2"
          style={{ color: 'var(--muted)' }}
        >
          {product.description || product.category_name}
        </p>

        <div
          className="mt-auto pt-2.5 mb-3 sm:mb-[18px] text-[15px] sm:text-[16px] font-medium"
          style={{ color: 'var(--gold)' }}
        >
          {formatPrice(product)}
        </div>

        {unavailable ? (
          <button
            type="button"
            disabled
            className="btn-ghost w-full min-h-[44px] px-3 text-[14px] sm:text-[15px]"
          >
            {closed ? 'ปิดรับแล้ว' : 'สินค้าหมด'}
          </button>
        ) : added ? (
          <Link
            to="/cart"
            className="btn-p w-full min-h-[44px] px-3 text-[14px] sm:text-[15px]"
          >
            อยู่ในตะกร้าแล้ว · ไปชำระเงิน
          </Link>
        ) : (
          <button
            type="button"
            onClick={handleActionClick}
            className="btn-s w-full min-h-[44px] px-3 text-[14px] sm:text-[15px]"
          >
            {actionLabel}
          </button>
        )}

        {downloadMsg && (
          <p
            role="status"
            className="mt-2 mb-0 text-[12px] text-center"
            style={{ color: 'var(--muted)' }}
          >
            {downloadMsg}
          </p>
        )}
      </div>
    </article>
  );
}
