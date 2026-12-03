export type ProductZone = 'preorder' | 'giveaway' | 'sale';

export type DeviceTag = 'mobile' | 'desktop' | 'both' | null;

export interface ProductOptionGroup {
  name: string;
  required: boolean;
  choices: string[];
}

export interface Product {
  id: number;
  slug: string;
  name: string;
  zone: ProductZone;
  category_id: number | null;
  category_name: string;
  price: number;
  images: string[];
  description: string;
  options: ProductOptionGroup[];
  stock: number | null;
  preorder_close_at: string | null;
  estimated_ship_at: string | null;
  download_file_key: string | null;
  download_filename: string | null;
  device_tag: DeviceTag;
  allow_download: boolean;
  is_featured: boolean;
  is_active: boolean;
  is_demo: boolean;
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  sort_order: number;
}

export type OrderStatus =
  | 'received'
  | 'slip_verified'
  | 'preparing'
  | 'shipped'
  | 'delivered'
  | 'slip_invalid'
  | 'cancelled';

export interface OrderItem {
  id?: number;
  product_id: number;
  product_slug: string;
  product_name: string;
  zone: ProductZone;
  selected_options: Record<string, string>;
  unit_price: number;
  quantity: number;
  image_url: string;
}

export interface OrderPublicView {
  order_code: string;
  status: OrderStatus;
  subtotal: number;
  shipping_fee: number;
  total: number;
  has_preorder: boolean;
  carrier_name: string | null;
  tracking_number: string | null;
  admin_note: string | null;
  created_at: string;
  updated_at: string;
  items: OrderItem[];
}

export interface OrderAdminView extends OrderPublicView {
  id: number;
  customer_name: string;
  phone: string;
  address_line: string;
  province: string;
  postal_code: string;
  note: string | null;
  slip_file_key: string | null;
  has_slip: boolean;
  is_demo: boolean;
}

export interface CreditEntry {
  id: number;
  role: string;
  artist_name: string | null;
  profile_url: string | null;
  image_url?: string | null;
  sort_order: number;
}

export type ArtGalleryCategory = 'promo' | 'character' | 'chibi' | 'community';

export interface ArtGalleryEntry {
  id: number;
  slug: string | null;
  title: string;
  category: ArtGalleryCategory;
  image_url: string;
  fit: 'cover' | 'contain';
  download_url: string | null;
  allow_download: boolean;
  sort_order: number;
  is_active: boolean;
}

export interface CustomerProfile {
  id: number;
  email: string;
  display_name: string;
}

export interface SavedAddress {
  id: number;
  label: string;
  recipient_name: string;
  phone: string;
  address_line: string;
  province: string;
  postal_code: string;
  is_default: boolean;
}

export interface CartItem {
  key: string; // productId + serialized selectedOptions
  productId: number;
  slug: string;
  name: string;
  zone: ProductZone;
  price: number;
  image: string;
  selectedOptions: Record<string, string>;
  quantity: number;
  isDemo?: boolean;
}

export const ZONE_LABELS: Record<ProductZone, string> = {
  preorder: 'พรีออเดอร์',
  giveaway: 'แจกฟรี',
  sale: 'พร้อมส่ง',
};

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  received: 'ได้รับออเดอร์',
  slip_verified: 'ตรวจสลิปแล้ว',
  preparing: 'เตรียมสินค้า',
  shipped: 'จัดส่งแล้ว',
  delivered: 'ถึงมือแล้ว',
  slip_invalid: 'สลิปไม่ถูกต้อง',
  cancelled: 'ยกเลิกออเดอร์',
};

export const ORDER_STATUS_STEPS: OrderStatus[] = [
  'received',
  'slip_verified',
  'preparing',
  'shipped',
  'delivered',
];

export type GachaTier = 'ssr' | 'r' | 'n';
export type GachaRewardType = 'physical' | 'digital';
export type GachaClaimStatus = 'unclaimed' | 'claimed' | 'digital_ready';
export type GachaTopupStatus = 'pending' | 'approved' | 'rejected';

export interface GachaPrize {
  id: number;
  tier: GachaTier;
  name: string;
  description: string;
  image_url: string;
  reward_type: GachaRewardType;
  digital_file_key?: string | null;
  digital_filename: string | null;
  has_digital_file: boolean;
  weight: number;
  stock: number | null;
  sort_order: number;
  is_active: boolean;
  is_demo: boolean;
}

export interface GachaWallet {
  tickets: number;
  pity_count: number;
  total_pulls: number;
  daily_free_available?: boolean;
  last_daily_free_date?: string | null;
}

export interface GachaDrawRecord {
  id: number;
  prize_id: number | null;
  tier: GachaTier;
  prize_name: string;
  prize_image_url: string;
  reward_type: GachaRewardType;
  digital_filename: string | null;
  has_digital_file: boolean;
  claim_status: GachaClaimStatus;
  claimed_order_code: string | null;
  pull_batch_id: string;
  created_at: string;
}

export interface GachaTopupPublicView {
  id: number;
  topup_code: string;
  pack_label: string;
  tickets_count: number;
  amount: number;
  status: GachaTopupStatus;
  admin_note: string | null;
  created_at: string;
  updated_at: string;
}

export interface GachaTopupAdminView extends GachaTopupPublicView {
  customer_id: number;
  customer_email: string;
  customer_name: string;
  customer_note: string | null;
  has_slip: boolean;
}

export const GACHA_TOPUP_STATUS_LABELS: Record<GachaTopupStatus, string> = {
  pending: 'รอตรวจสลิป',
  approved: 'อนุมัติเติมตั๋วแล้ว',
  rejected: 'สลิปไม่ผ่าน',
};

export type FanNoteColor = 'pink' | 'cream' | 'blue' | 'lavender' | 'gold';

export type FanNoteSticker =
  | 'rose'
  | 'butterfly'
  | 'heart'
  | 'skull'
  | 'sparkle'
  | 'ghost'
  | 'ring'
  | 'flame';

export interface FanNote {
  id: number;
  author_name: string;
  message: string;
  color: FanNoteColor;
  sticker: FanNoteSticker;
  rotation: number;
  likes_count: number;
  is_pinned: boolean;
  is_hidden?: boolean;
  xevie_reply: string | null;
  created_at: string;
}

export type EventCategory = 'giveaway' | 'clip' | 'event' | 'announcement';
export type EventStatus = 'active' | 'upcoming' | 'ended';

export interface EventEntry {
  id: number;
  title: string;
  category: EventCategory;
  status: EventStatus;
  description: string;
  media_url: string | null;
  video_embed_url: string | null;
  external_url: string | null;
  external_label: string | null;
  event_date_label: string | null;
  is_pinned: boolean;
  is_active: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export const EVENT_CATEGORY_LABELS: Record<EventCategory, string> = {
  giveaway: 'สุ่มแจกของ / คืนยอดโด',
  clip: 'คลิป & ไฮไลต์',
  event: 'อีเว้นท์พิเศษ',
  announcement: 'ประกาศกิจกรรม',
};

export const EVENT_STATUS_LABELS: Record<EventStatus, string> = {
  active: 'กำลังจัดอยู่',
  upcoming: 'เร็วๆ นี้',
  ended: 'จบกิจกรรมแล้ว',
};
