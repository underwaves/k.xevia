import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useCart } from '@/context/CartContext';
import { ZONE_LABELS, type Product } from '@/types';
import {
  formatPrice,
  formatThaiDate,
  isProductPreorderClosed,
  ProductImage,
} from '@/components/ProductCard';
import { DcCartIcon, DcCheckIcon, DcDownloadIcon } from '@/components/GhostBrideOrnaments';
import { Loader2 } from 'lucide-react';

export function ProductDetailPage() {
  const { slug } = useParams();
  const { addItem } = useCart();

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [activeImgIdx, setActiveImgIdx] = useState(0);
  const [selectedOptions, setSelectedOptions] = useState<Record<string, string>>({});
  const [quantity, setQuantity] = useState(1);
  const [optionWarning, setOptionWarning] = useState<string | null>(null);
  const [addedFeedback, setAddedFeedback] = useState(false);
  const [downloadNotice, setDownloadNotice] = useState<string | null>(null);
  const [downloadingImg, setDownloadingImg] = useState(false);
  const [imgDownloadSuccess, setImgDownloadSuccess] = useState(false);

  useEffect(() => {
    if (!slug) return;
    let mounted = true;
    setLoading(true);
    setNotFound(false);
    setActiveImgIdx(0);
    setSelectedOptions({});
    setQuantity(1);
    setOptionWarning(null);
    setDownloadNotice(null);

    fetch(`/api/products/${encodeURIComponent(slug)}`)
      .then((res) => {
        if (!res.ok) throw new Error('not-found');
        return res.json();
      })
      .then((data) => {
        if (mounted && data.product) {
          const p = data.product as Product;
          setProduct(p);
          const defaults: Record<string, string> = {};
          for (const g of p.options || []) {
            if (g.required && g.choices.length > 0) {
              defaults[g.name] = g.choices[0];
            }
          }
          setSelectedOptions(defaults);
        }
      })
      .catch(() => {
        if (mounted) setNotFound(true);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="container-dc pt-10 pb-20">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
          <div
            className="md:col-span-6 aspect-square rounded-[24px] animate-pulse"
            style={{ background: 'var(--card)', border: '1px solid var(--line)' }}
          />
          <div
            className="md:col-span-6 h-96 rounded-[24px] animate-pulse"
            style={{ background: 'var(--card)', border: '1px solid var(--line)' }}
          />
        </div>
      </div>
    );
  }

  if (notFound || !product) {
    return (
      <div className="container-dc pt-14 pb-20">
        <div
          className="max-w-lg mx-auto p-8 sm:p-10 rounded-[26px] text-center space-y-4"
          style={{ background: 'var(--card)', border: '1px solid var(--line)' }}
        >
          <h1 className="m-0 text-[24px] font-semibold">ไม่พบสินค้าที่ต้องการ</h1>
          <p className="m-0 text-[15px]" style={{ color: 'var(--muted)' }}>
            สินค้านี้อาจถูกซ่อนหรือนำออกจากห้องหอแล้ว
          </p>
          <Link to="/shop" className="btn-p">
            ← กลับไปหน้าร้านค้าห้องหอ
          </Link>
        </div>
      </div>
    );
  }

  const expandPlaceholderImages = (rawImages: string[]): string[] => {
    const first = rawImages[0] || '';
    if (first === 'placeholder:mousepad') {
      return [
        '/art/promo-pastel-feast.webp',
        '/art/demo-mousepad.webp',
        '/art/promo-garden-sanctuary.webp',
      ];
    }
    if (first === 'placeholder:standee') {
      return [
        '/art/chibi-standee.webp',
        '/art/char-bride-veil.webp',
        '/art/chibi-bridal-dress.webp',
      ];
    }
    if (first === 'placeholder:standee-soldout') {
      return ['/art/hero-bride-reach.webp', '/art/gallery-bride-sleep.webp'];
    }
    if (first === 'placeholder:keychain') {
      return [
        '/art/chibi-keychain-1.webp',
        '/art/chibi-keychain-2.webp',
        '/art/chibi-keychain-back.webp',
      ];
    }
    return rawImages.length > 0 ? rawImages : ['placeholder:default'];
  };

  const images = expandPlaceholderImages(product.images);
  const allowImageDownload = Boolean(product.allow_download);
  const closed = isProductPreorderClosed(product);
  const soldOut = product.zone === 'sale' && (product.stock ?? 0) <= 0;
  const maxQty = product.zone === 'sale' && product.stock !== null ? Math.max(1, product.stock) : 99;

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

  const handleAddToCart = () => {
    setOptionWarning(null);
    for (const group of product.options) {
      if (group.required && !selectedOptions[group.name]) {
        setOptionWarning(`กรุณาเลือก "${group.name}" ก่อนใส่ตะกร้า`);
        return;
      }
    }
    addItem(product, selectedOptions, quantity);
    setAddedFeedback(true);
    window.setTimeout(() => setAddedFeedback(false), 2400);
  };

  const handleDownload = () => {
    if (product.download_file_key) {
      window.location.href = `/api/products/${encodeURIComponent(product.slug)}/download`;
      return;
    }
    const fallbackImg = images[activeImgIdx] || images[0];
    if (fallbackImg && !fallbackImg.startsWith('placeholder:')) {
      handleDownloadCurrentImage();
      return;
    }
    setDownloadNotice('รายการนี้ยังไม่มีไฟล์ให้ดาวน์โหลด');
  };

  const handleDownloadCurrentImage = async () => {
    const currentSrc = images[activeImgIdx];
    if (!currentSrc || currentSrc.startsWith('placeholder:')) return;
    setDownloadingImg(true);
    try {
      const res = await fetch(currentSrc);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const ext = currentSrc.split('.').pop()?.split('?')[0] || 'webp';
      a.download = `${product.slug || 'xevie-product'}-${activeImgIdx + 1}.${ext}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setImgDownloadSuccess(true);
      setTimeout(() => setImgDownloadSuccess(false), 2500);
    } catch {
      window.open(currentSrc, '_blank', 'noopener,noreferrer');
    } finally {
      setDownloadingImg(false);
    }
  };

  return (
    <div className="container-dc pt-6 pb-20 space-y-6">
      <Link
        to={`/shop?zone=${product.zone}`}
        className="inline-flex items-center gap-2 min-h-[44px] text-[15px] hover:underline"
        style={{ color: 'var(--pink-soft)' }}
      >
        ← กลับไปหน้าร้านค้าห้องหอ
      </Link>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-12 items-start">
        {/* แกลเลอรีรูปภาพ 1:1 */}
        <div className="md:col-span-6 space-y-3">
          <div
            className="relative aspect-square rounded-[24px] overflow-hidden group"
            style={{ background: 'var(--card)', border: '1px solid var(--gold)' }}
            onContextMenu={allowImageDownload ? undefined : (e) => e.preventDefault()}
          >
            <ProductImage
              src={images[activeImgIdx]}
              categoryName={product.category_name}
              alt={product.name}
              className={
                images[activeImgIdx]?.includes('chibi-') || images[activeImgIdx]?.includes('reach')
                  ? 'w-full h-full object-contain p-4 bg-[#12081c]'
                  : 'w-full h-full object-cover'
              }
            />

            {/* ปุ่มดาวน์โหลดภาพลอยบนรูป (เมื่อเปิดใช้งานในการตั้งค่าร้าน) */}
            {allowImageDownload &&
              images[activeImgIdx] &&
              !images[activeImgIdx].startsWith('placeholder:') && (
                <button
                  type="button"
                  onClick={handleDownloadCurrentImage}
                  disabled={downloadingImg}
                  title="ดาวน์โหลดภาพนี้ลงเครื่อง"
                  className="absolute top-3.5 right-3.5 z-10 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold backdrop-blur-md bg-black/75 border border-pink-500/40 text-pink-200 hover:bg-pink-950/90 hover:text-white transition-all shadow-lg cursor-pointer"
                >
                  {downloadingImg ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[var(--pink)]" />
                  ) : (
                    <DcDownloadIcon className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {downloadingImg
                      ? 'กำลังดาวน์โหลด...'
                      : imgDownloadSuccess
                        ? 'บันทึกภาพแล้ว ✓'
                        : 'ดาวน์โหลดภาพ'}
                  </span>
                </button>
              )}
          </div>

          {images.length > 1 && (
            <div className="flex gap-2.5 overflow-x-auto pb-1 no-scrollbar">
              {images.map((img, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveImgIdx(idx)}
                  aria-label={`ดูรูปที่ ${idx + 1}`}
                  className="w-18 h-18 rounded-[14px] overflow-hidden border-2 shrink-0 cursor-pointer"
                  style={{
                    borderColor: activeImgIdx === idx ? 'var(--gold)' : 'var(--line)',
                    opacity: activeImgIdx === idx ? 1 : 0.7,
                  }}
                >
                  <ProductImage
                    src={img}
                    categoryName={product.category_name}
                    alt={`${product.name} ภาพที่ ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}

          {/* แถบดาวน์โหลดภาพใต้แกลเลอรี */}
          {allowImageDownload &&
            images[activeImgIdx] &&
            !images[activeImgIdx].startsWith('placeholder:') && (
              <div
                className="flex items-center justify-between gap-3 p-3 rounded-2xl border"
                style={{
                  backgroundColor: 'rgba(18, 7, 28, 0.75)',
                  borderColor: 'var(--line)',
                }}
              >
                <div className="min-w-0 text-xs">
                  <span className="font-semibold" style={{ color: 'var(--pink-soft)' }}>
                    ภาพที่ {activeImgIdx + 1} จาก {images.length}
                  </span>
                  <p className="m-0 text-[11px] truncate opacity-60">
                    ขนาดความละเอียดต้นฉบับ
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleDownloadCurrentImage}
                  disabled={downloadingImg}
                  className="btn-s text-xs px-3.5 py-2 cursor-pointer shrink-0 flex items-center gap-1.5"
                >
                  {downloadingImg ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <DcDownloadIcon className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {downloadingImg
                      ? 'กำลังดาวน์โหลด...'
                      : imgDownloadSuccess
                        ? 'บันทึกแล้ว ✓'
                        : 'ดาวน์โหลดภาพนี้'}
                  </span>
                </button>
              </div>
            )}
        </div>

        {/* รายละเอียดสินค้า */}
        <div
          className="md:col-span-6 p-6 sm:p-8 rounded-[26px] space-y-5"
          style={{ background: 'var(--card)', border: '1px solid var(--line)' }}
        >
          <div className="flex flex-wrap items-center gap-2.5">
            <span
              className="px-3.5 py-1 rounded-full text-[13px] font-semibold"
              style={{ background: tagBg, color: tagFg }}
            >
              {ZONE_LABELS[product.zone]}
            </span>
            <span className="text-[14px]" style={{ color: 'var(--muted)' }}>
              {product.category_name}
            </span>
          </div>

          <div>
            <h1 className="m-0 text-[24px] sm:text-[32px] font-semibold leading-snug">
              {product.name}
            </h1>
            {product.zone !== 'giveaway' && (
              <div
                className="mt-2.5 text-[24px] font-semibold"
                style={{ color: 'var(--gold)' }}
              >
                {formatPrice(product)}
              </div>
            )}
          </div>

          {product.zone === 'preorder' && (
            <div
              className="p-4 rounded-[16px] text-[14.5px] space-y-1"
              style={{
                border: '1.5px dashed var(--gold)',
                background: 'rgba(240, 207, 138, 0.06)',
              }}
            >
              <div className="font-semibold" style={{ color: 'var(--gold)' }}>
                {closed ? 'ปิดรับพรีออเดอร์แล้ว' : 'รอบพรีออเดอร์'}
              </div>
              <div>
                วันปิดรับ:{' '}
                {product.preorder_close_at
                  ? formatThaiDate(product.preorder_close_at)
                  : '[วันที่ปิดรับ]'}
              </div>
              <div>คาดว่าจัดส่ง: {product.estimated_ship_at || '[เดือน / ช่วงเวลา]'}</div>
            </div>
          )}

          {product.zone === 'sale' && (
            <div
              className="text-[15px]"
              style={{ color: soldOut ? 'var(--danger-text)' : 'var(--muted)' }}
            >
              {soldOut ? 'สินค้าหมดแล้วในขณะนี้' : `พร้อมส่ง · คงเหลือ ${product.stock ?? 0} ชิ้น`}
            </div>
          )}

          <p
            className="m-0 text-[16px] leading-[1.8] whitespace-pre-line"
            style={{ color: 'var(--muted)' }}
          >
            {product.description}
          </p>

          {product.zone !== 'giveaway' && product.options.length > 0 && (
            <div className="space-y-4 pt-4" style={{ borderTop: '1px solid var(--line)' }}>
              {product.options.map((group) => (
                <div key={group.name} className="space-y-2">
                  <div className="text-[14px] font-semibold">{group.name}</div>
                  <div className="flex flex-wrap gap-2">
                    {group.choices.map((choice) => {
                      const active = selectedOptions[group.name] === choice;
                      return (
                        <button
                          key={choice}
                          type="button"
                          onClick={() => {
                            setSelectedOptions((prev) => ({ ...prev, [group.name]: choice }));
                            setOptionWarning(null);
                          }}
                          aria-pressed={active}
                          className={`dc-chip text-[14px] px-4 ${active ? 'is-active' : ''}`}
                        >
                          {choice}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}

          {optionWarning && (
            <p role="alert" className="m-0 text-[14px]" style={{ color: 'var(--danger-text)' }}>
              {optionWarning}
            </p>
          )}

          {product.zone === 'giveaway' ? (
            <div className="space-y-3 pt-2">
              {allowImageDownload ? (
                <button type="button" onClick={handleDownload} className="btn-b w-full">
                  <DcDownloadIcon className="w-5 h-5" />
                  <span>ดาวน์โหลดฟรี</span>
                </button>
              ) : (
                <div
                  className="p-3.5 rounded-2xl border text-center text-sm"
                  style={{
                    borderColor: 'var(--line)',
                    backgroundColor: 'rgba(16, 6, 26, 0.7)',
                    color: 'var(--muted)',
                  }}
                >
                  รายการนี้ไม่ได้เปิดให้บุคคลภายนอกดาวน์โหลดไฟล์
                </div>
              )}
              {downloadNotice && (
                <p className="m-0 text-[13.5px] text-center" style={{ color: 'var(--gold)' }}>
                  {downloadNotice}
                </p>
              )}
            </div>
          ) : (
            <div className="space-y-4 pt-4" style={{ borderTop: '1px solid var(--line)' }}>
              {!closed && !soldOut && (
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[15px]">จำนวน</span>
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      className="dc-qty"
                      aria-label="ลดจำนวน"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    >
                      −
                    </button>
                    <span className="min-w-[32px] text-center text-[18px] font-semibold">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      className="dc-qty"
                      aria-label="เพิ่มจำนวน"
                      onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
                    >
                      +
                    </button>
                  </div>
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  disabled={closed || soldOut}
                  onClick={handleAddToCart}
                  className="btn-p flex-1 min-h-[50px]"
                >
                  {addedFeedback ? (
                    <>
                      <DcCheckIcon className="w-5 h-5" />
                      <span>เพิ่มลงตะกร้าแล้ว!</span>
                    </>
                  ) : closed ? (
                    <span>ปิดรับแล้ว</span>
                  ) : soldOut ? (
                    <span>สินค้าหมด</span>
                  ) : (
                    <>
                      <DcCartIcon className="w-5 h-5" />
                      <span>{product.zone === 'preorder' ? 'จองเลย' : 'ใส่ตะกร้า'}</span>
                    </>
                  )}
                </button>

                {addedFeedback && (
                  <Link to="/cart" className="btn-s min-h-[50px]">
                    ไปที่ตะกร้า
                  </Link>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
