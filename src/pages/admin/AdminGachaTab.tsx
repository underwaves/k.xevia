import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Clock,
  Dices,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  FileText,
  Gift,
  Loader2,
  Package,
  Palette,
  Plus,
  RotateCcw,
  Save,
  Search,
  Settings2,
  Sparkles,
  Ticket,
  Trash2,
  Upload,
  X,
  XCircle,
} from 'lucide-react';
import {
  DEFAULT_GACHA_COPY,
  DEFAULT_SITE_CONFIG,
  type GachaCopyConfig,
  type GachaDrawAnimationMode,
  type GachaSectionConfig,
  type GachaStageCenterpieceMode,
  type GachaTicketPackConfig,
  type SiteConfig,
} from '@/config/site.config';
import {
  GachaBoosterPackGraphic,
  GachaCardPackModal,
} from '@/components/gacha/GachaCardPackModal';
import {
  GACHA_TOPUP_STATUS_LABELS,
  type GachaPrize,
  type GachaRewardType,
  type GachaTier,
  type GachaTopupAdminView,
  type GachaTopupStatus,
} from '@/types';
import { useConfirm } from '@/context/ConfirmDialogContext';

type SubTab = 'topups' | 'prizes' | 'rates' | 'appearance' | 'copy';

interface CopyFieldDef {
  key: keyof GachaCopyConfig;
  label: string;
  hint?: string;
  multiline?: boolean;
}

const GACHA_COPY_GROUPS: Array<{
  title: string;
  subtitle: string;
  fields: CopyFieldDef[];
}> = [
  {
    title: '1. แถบบนเวที · ปุ่มบัญชีผู้ใช้ · รางเรทซ้ายขวา',
    subtitle: 'ข้อความปุ่มล็อกอิน ชิปทักทาย ป้ายเตือนรางวัลค้างส่ง และข้อความเรทด้านข้างตัวละคร',
    fields: [
      { key: 'loginChipLabel', label: 'ปุ่มเข้าสู่ระบบมุมขวาบน (ยังไม่ล็อกอิน)' },
      {
        key: 'userGreetingTemplate',
        label: 'คำทักทายชื่อสมาชิกมุมขวาบน',
        hint: 'ใช้ {name} แทนชื่อสมาชิก',
      },
      {
        key: 'unclaimedChipTemplate',
        label: 'ป้ายแจ้งมีรางวัลรอจัดส่งมุมบน',
        hint: 'ใช้ {count} แทนจำนวนชิ้น',
      },
      {
        key: 'railRateTemplate',
        label: 'ข้อความเรทใต้ป้ายระดับซ้าย-ขวาบนเวที',
        hint: 'ใช้ {rate} แทนเปอร์เซ็นต์',
      },
    ],
  },
  {
    title: '2. คำอธิบายใต้ปุ่มสุ่ม & ปุ่มลองสุ่มฟรี',
    subtitle: 'บรรทัดราคา/ตั๋วใต้ปุ่มสุ่มจริง และข้อความบนปุ่มทดลองสุ่มฟรี',
    fields: [
      {
        key: 'pull1SubLabel',
        label: 'บรรทัดรองใต้ปุ่มสุ่มเดี่ยว ×1',
        hint: 'ใช้ {price} แทนราคาสุ่มเดี่ยว',
      },
      {
        key: 'pull10SubLabel',
        label: 'บรรทัดรองใต้ปุ่มสุ่มชุด ×10',
        hint: 'ใช้ {tickets} แทนจำนวนตั๋ว และ {price} แทนราคาชุด',
      },
      { key: 'trial1ButtonLabel', label: 'ข้อความปุ่มลองสุ่มฟรี ×1' },
      { key: 'trial10ButtonLabel', label: 'ข้อความปุ่มลองสุ่มฟรี ×10' },
    ],
  },
  {
    title: '3. หน้าต่างเปิดผลลัพธ์การสุ่ม (Result Overlay)',
    subtitle: 'ป้ายแจ้งเตือนโหมดทดลอง ปุ่มดาวน์โหลดไฟล์ และปุ่มกดสุ่มต่อ/รับรางวัลทุกปุ่ม',
    fields: [
      { key: 'trialResultNotice', label: 'แถบแจ้งเตือนเมื่อเป็นการทดลองสุ่มฟรี' },
      { key: 'prizePlaceholderLabel', label: 'ข้อความแทนรูปกรณีของรางวัลยังไม่มีรูปภาพ' },
      { key: 'downloadReadyLabel', label: 'ข้อความปุ่มดาวน์โหลดไฟล์ดิจิทัล' },
      { key: 'downloadPendingLabel', label: 'ข้อความเมื่อของรางวัลดิจิทัลยังไม่อัปโหลดไฟล์' },
      {
        key: 'againRealTemplate',
        label: 'ปุ่มกดสุ่มซ้ำด้วยตั๋วจริง',
        hint: 'ใช้ {count} แทนจำนวนครั้ง (1 หรือ 10)',
      },
      {
        key: 'againTrialTemplate',
        label: 'ปุ่มกดลองสุ่มซ้ำฟรี',
        hint: 'ใช้ {count} แทนจำนวนครั้ง (1 หรือ 10)',
      },
      { key: 'trialToRealButtonLabel', label: 'ปุ่มชวนเติมตั๋วสุ่มของจริง (ในโหมดทดลอง)' },
      { key: 'claimModalOpenButtonLabel', label: 'ปุ่มแจ้งที่อยู่จัดส่งรางวัลทันที' },
      { key: 'combineCartButtonLabel', label: 'ปุ่มส่งรวมกับออเดอร์ที่หน้าตะกร้า' },
      { key: 'closeResultButtonLabel', label: 'ปุ่มปิดหน้าต่างผลลัพธ์' },
    ],
  },
  {
    title: '4. การ์ดแสดงรายการของรางวัล & ป้ายสถานะ',
    subtitle: 'ข้อความบนการ์ดของรางวัลในแท็บของรางวัลทุกใบ',
    fields: [
      {
        key: 'cardRateTemplate',
        label: 'ข้อความอัตราการออกด้านบนการ์ดระดับ',
        hint: 'ใช้ {rate} แทนเปอร์เซ็นต์ระดับนั้น',
      },
      { key: 'rewardTypeDigitalLabel', label: 'ป้ายประเภท: ไฟล์ดิจิทัล' },
      { key: 'rewardTypePhysicalLabel', label: 'ป้ายประเภท: สินค้าจัดส่งจริง' },
      {
        key: 'stockLeftTemplate',
        label: 'ป้ายจำนวนสต็อกคงเหลือ',
        hint: 'ใช้ {stock} แทนจำนวนชิ้นที่เหลือ',
      },
      { key: 'stockOutLabel', label: 'ป้ายเมื่อของรางวัลชิ้นนั้นหมดสต็อก' },
    ],
  },
  {
    title: '5. แท็บคลังรางวัล · ประวัติการสุ่ม · สถานะเติมตั๋ว',
    subtitle: 'ข้อความทั้งหมดในแท็บที่ 2 ทั้งกรณีผู้เยี่ยมชมและสมาชิกที่ล็อกอินแล้ว',
    fields: [
      { key: 'guestBoxTitle', label: 'หัวข้อกล่องชวนเข้าสู่ระบบ (กรณีผู้เยี่ยมชม)' },
      { key: 'guestBoxSubtitle', label: 'คำอธิบายรองในกล่องชวนเข้าสู่ระบบ' },
      { key: 'guestBoxButtonLabel', label: 'ปุ่มเข้าสู่ระบบ / สมัครสมาชิก ในแท็บคลังรางวัล' },
      {
        key: 'unclaimedBoxTitle',
        label: 'หัวข้อกล่องแจ้งเตือนมีรางวัลรอจัดส่ง',
        hint: 'ใช้ {count} แทนจำนวนชิ้น',
      },
      { key: 'unclaimedBoxSubtitle', label: 'คำอธิบายรองในกล่องรางวัลรอจัดส่ง', multiline: true },
      {
        key: 'unclaimedBoxClaimBtn',
        label: 'ปุ่มแจ้งที่อยู่จัดส่งในกล่องแจ้งเตือน',
        hint: 'ใช้ {count} แทนจำนวนชิ้น',
      },
      { key: 'unclaimedBoxCartBtn', label: 'ปุ่มไปส่งรวมที่หน้าตะกร้าในกล่องแจ้งเตือน' },
      {
        key: 'historyBoxTitle',
        label: 'หัวข้อตารางประวัติการสุ่มจริง',
        hint: 'ใช้ {count} แทนจำนวนรายการ',
      },
      { key: 'historyRefreshLabel', label: 'ปุ่มรีเฟรชประวัติการสุ่ม' },
      { key: 'historyEmptyLabel', label: 'ข้อความเมื่อยังไม่มีประวัติการสุ่มจริง' },
      {
        key: 'claimedOrderLinkTemplate',
        label: 'ลิงก์ออเดอร์ของรางวัลที่แจ้งจัดส่งแล้ว',
        hint: 'ใช้ {code} แทนรหัสออเดอร์',
      },
      { key: 'unclaimedRowBtnLabel', label: 'ปุ่มแจ้งที่อยู่จัดส่งท้ายแถวประวัติ' },
      { key: 'topupStatusBoxTitle', label: 'หัวข้อกล่องสถานะคำขอเติมตั๋วสุ่มของฉัน' },
      { key: 'trialHistoryBoxTitle', label: 'หัวข้อกล่องรายการทดลองสุ่มตัวอย่าง' },
    ],
  },
  {
    title: '6. บรรทัดสรุปราคาในกติกา & ปุ่มหน้าพักตู้สุ่ม',
    subtitle: 'ข้อความกติกาสรุปราคาข้อแรกอัตโนมัติ และปุ่มกลับร้านค้าเมื่อปิดพักตู้สุ่ม',
    fields: [
      {
        key: 'autoPriceRuleTemplate',
        label: 'รูปแบบประโยคสรุปราคาอัตโนมัติข้อแรกในแท็บกติกา',
        hint: 'ใช้ {singlePrice}, {tickets}, {tenPrice}',
      },
      { key: 'closedBackShopLabel', label: 'ปุ่มกลับไปที่ร้านค้า (หน้าพักตู้สุ่มชั่วคราว)' },
    ],
  },
  {
    title: '7. หน้าต่างป๊อปอัปเข้าสู่ระบบ / สมัครสมาชิก',
    subtitle: 'หัวข้อและปุ่มยืนยันในหน้าต่างล็อกอินบนหน้ากาชา',
    fields: [
      { key: 'authEyebrow', label: 'Eyebrow ด้านบนหน้าต่างบัญชีสมาชิก' },
      { key: 'authLoginHeading', label: 'หัวข้อแท็บเข้าสู่ระบบ' },
      { key: 'authRegisterHeading', label: 'หัวข้อแท็บสมัครสมาชิกใหม่' },
      { key: 'authSubmitLoginLabel', label: 'ปุ่มยืนยันเข้าสู่ระบบ' },
      { key: 'authSubmitRegisterLabel', label: 'ปุ่มยืนยันสมัครสมาชิก' },
    ],
  },
  {
    title: '8. หน้าต่างป๊อปอัปเติมตั๋วสุ่ม & แนบสลิป',
    subtitle: 'ข้อความทุกขั้นตอนในหน้าต่างซื้อตั๋วสุ่มและหน้าจอส่งสลิปสำเร็จ',
    fields: [
      { key: 'topupEyebrow', label: 'Eyebrow ด้านบนหน้าต่างเติมตั๋ว' },
      { key: 'topupHeading', label: 'หัวข้อหลักหน้าต่างเติมตั๋วสุ่ม' },
      { key: 'topupStep1Label', label: 'หัวข้อขั้นตอนที่ 1 (เลือกแพ็กตั๋ว)' },
      { key: 'topupCustomPackTitle', label: 'ชื่อตัวเลือกกรอกจำนวนตั๋วเอง' },
      {
        key: 'topupCustomPackSub',
        label: 'คำอธิบายราคาต่อดวงในตัวเลือกกรอกเอง',
        hint: 'ใช้ {price} แทนราคาต่อตั๋ว',
      },
      { key: 'topupStep2Label', label: 'หัวข้อขั้นตอนที่ 2 (โอนเงิน)' },
      { key: 'topupStep3Label', label: 'หัวข้อขั้นตอนที่ 3 (แนบสลิป)' },
      { key: 'topupUploadPrompt', label: 'ข้อความในกรอบคลิกอัปโหลดสลิป' },
      { key: 'topupNotePlaceholder', label: 'Placeholder ช่องหมายเหตุถึงแอดมิน' },
      {
        key: 'topupSubmitTemplate',
        label: 'ข้อความปุ่มยืนยันส่งสลิปเติมตั๋ว',
        hint: 'ใช้ {tickets} แทนจำนวนตั๋วที่จะได้รับ',
      },
      { key: 'topupSuccessHeading', label: 'หัวข้อเมื่อส่งสลิปเติมตั๋วสำเร็จ' },
      { key: 'topupSuccessBody', label: 'คำอธิบายเมื่อส่งสลิปเติมตั๋วสำเร็จ', multiline: true },
    ],
  },
  {
    title: '9. หน้าต่างป๊อปอัปแจ้งที่อยู่จัดส่งของรางวัล',
    subtitle: 'ข้อความทุกจุดในฟอร์มขอรับของรางวัลจัดส่งจริงและหน้าจอสร้างใบจัดส่งสำเร็จ',
    fields: [
      { key: 'claimEyebrow', label: 'Eyebrow ด้านบนหน้าต่างแจ้งจัดส่งรางวัล' },
      { key: 'claimHeading', label: 'หัวข้อหลักหน้าต่างแจ้งที่อยู่จัดส่งของรางวัล' },
      { key: 'claimSelectLabel', label: 'หัวข้อส่วนติ๊กเลือกของรางวัลที่จะให้ส่ง' },
      { key: 'claimCombineCartLink', label: 'ข้อความลิงก์ไปส่งรวมกับสินค้าในตะกร้า' },
      { key: 'claimShippingFeeLabel', label: 'ป้ายชื่อค่าจัดส่งของรางวัลเหมาจ่าย (กรณีตั้งค่าส่ง > 0)' },
      { key: 'claimFreeShippingText', label: 'ข้อความแจ้งจัดส่งฟรี (กรณีตั้งค่าส่ง = 0)' },
      { key: 'claimNotePlaceholder', label: 'Placeholder ช่องหมายเหตุถึงคนแพ็กของ' },
      {
        key: 'claimSubmitTemplate',
        label: 'ปุ่มยืนยันรับของรางวัล',
        hint: 'ใช้ {count} แทนจำนวนชิ้นที่เลือก',
      },
      {
        key: 'claimSuccessHeading',
        label: 'หัวข้อเมื่อสร้างใบจัดส่งรางวัลสำเร็จ',
        hint: 'ใช้ {count} แทนจำนวนชิ้น',
      },
      {
        key: 'claimSuccessBody',
        label: 'คำอธิบายวิธีเช็กเลขพัสดุหลังสร้างใบจัดส่งสำเร็จ',
        hint: 'ใช้ {last4} แทนเลขท้ายเบอร์โทร 4 หลัก',
        multiline: true,
      },
    ],
  },
  {
    title: '10. ฉากอนิเมชั่นสุสานวิญญาณลอยเต็มจอ (Graveyard Scene)',
    subtitle: 'ปุ่มข้ามฉากและคำบรรยายด้านล่างขณะวิญญาณกำลังลอยขึ้นจากหลุมศพตามระดับรางวัล',
    fields: [
      { key: 'sceneSkipLabel', label: 'ข้อความบนปุ่มข้ามอนิเมชั่นมุมขวาบน' },
      { key: 'sceneCaption1', label: 'คำบรรยายช่วงที่ 1 (ดินสั่นก่อนวิญญาณโผล่)' },
      { key: 'sceneCaption2', label: 'คำบรรยายช่วงที่ 2 (วิญญาณกำลังลอยขึ้นจากหลุม)' },
      { key: 'sceneCaptionSsr', label: 'คำบรรยายช่วงท้ายเมื่อได้รางวัลสูงสุดระดับ SSR' },
      { key: 'sceneCaptionR', label: 'คำบรรยายช่วงท้ายเมื่อได้รางวัลสูงสุดระดับ R' },
      { key: 'sceneCaptionN', label: 'คำบรรยายช่วงท้ายเมื่อได้รางวัลระดับ N' },
    ],
  },
  {
    title: '11. ซองการ์ดฟอยล์ & การ์ดโฮโลแกรมสะสม (Card Pack)',
    subtitle: 'ข้อความบนหน้าซองการ์ด คำแนะนำให้ปัดฉีกซอง และป้ายชื่อเจ้าของด้านบนการ์ดโฮโลแกรม',
    fields: [
      { key: 'packTopTag', label: 'ป้ายเล็กด้านบนสุดของซองการ์ด' },
      { key: 'packTitle', label: 'ชื่อใหญ่กลางซองการ์ด (เช่น CARD PACK)' },
      { key: 'packSubtitle', label: 'คำบรรยายรองบนซองการ์ด' },
      {
        key: 'packCountTemplate',
        label: 'ป้ายบอกจำนวนใบด้านล่างซอง',
        hint: 'ใช้ {count} แทนจำนวนใบ (1 หรือ 10)',
      },
      { key: 'packTearHint', label: 'ข้อความแนะนำวิธีปัดนิ้วหรือแตะฉีกซอง' },
      {
        key: 'cardOwnerPillTemplate',
        label: 'ป้ายชื่อเจ้าของด้านบนการ์ดโฮโลแกรม (เมื่อล็อกอินแล้ว)',
        hint: 'ใช้ {name} แทนชื่อสมาชิก',
      },
      {
        key: 'cardGuestPillLabel',
        label: 'ป้ายด้านบนการ์ดโฮโลแกรม (กรณีผู้เยี่ยมชม / ทดลองสุ่ม)',
      },
      {
        key: 'packNextCardTemplate',
        label: 'ปุ่มเปิดการ์ดใบถัดไป (ตอนสุ่ม ×10)',
        hint: 'ใช้ {current} และ {total}',
      },
      {
        key: 'packRevealAllLabel',
        label: 'ปุ่มข้ามไปดูสรุปการ์ดครบทุกใบ',
        hint: 'ใช้ {count} แทนจำนวนใบทั้งหมด',
      },
      {
        key: 'ssrCutsceneSkipLabel',
        label: 'ข้อความปุ่มข้ามคลิปคัทซีนตอนออก SSR',
      },
    ],
  },
];

interface RecentDrawAdminRow {
  id: number;
  tier: GachaTier;
  prize_name: string;
  reward_type: GachaRewardType;
  claim_status: string;
  claimed_order_code: string | null;
  created_at: string;
  customer_email: string | null;
  customer_name: string | null;
}

interface PrizeFormState {
  id: number | null;
  tier: GachaTier;
  name: string;
  description: string;
  image_url: string;
  reward_type: GachaRewardType;
  digital_file_key: string | null;
  digital_filename: string | null;
  weight: string;
  stock: string;
  sort_order: string;
  is_active: boolean;
  is_demo: boolean;
}

const EMPTY_PRIZE_FORM: PrizeFormState = {
  id: null,
  tier: 'r',
  name: '',
  description: '',
  image_url: '',
  reward_type: 'physical',
  digital_file_key: null,
  digital_filename: null,
  weight: '100',
  stock: '',
  sort_order: '10',
  is_active: true,
  is_demo: false,
};

const PRESET_STAGE_CHARACTERS: Array<{ label: string; url: string }> = [
  { label: 'เจ้าสาวผีร้องไห้ (ต้นแบบ Gacha)', url: '/art/xevie-hero-animated.webp' },
  { label: 'คลิปเคลื่อนไหวห้องหอ (MP4)', url: '/art/xevie-hero-motion.mp4' },
  { label: 'เซวี่ชุดเจ้าสาวลูกไม้', url: '/art/char-bride-veil.webp' },
  { label: 'เซวี่โคมแดงกี่เพ้า', url: '/art/promo-parlor-xevie.webp' },
  { label: 'เซวี่ดุ๊กดิ๊ก (Idle WebP)', url: '/assets/xevie-idle-web.webp' },
];

const PRESET_PRIZE_ART: Array<{ label: string; url: string }> = [
  { label: 'สแตนดี้จิบิ', url: '/art/chibi-standee.webp' },
  { label: 'โซ่กอธิก', url: '/art/promo-gothic-chains.webp' },
  { label: 'พวงกุญแจ 1', url: '/art/chibi-keychain-1.webp' },
  { label: 'พวงกุญแจ 2', url: '/art/chibi-keychain-2.webp' },
  { label: 'แผ่นรองเมาส์', url: '/art/demo-mousepad.webp' },
  { label: 'สติกเกอร์หัวใจ', url: '/art/chibi-hearts.webp' },
  { label: 'วอลเปเปอร์คอม', url: '/art/demo-wallpaper-desktop.webp' },
  { label: 'วอลเปเปอร์มือถือ', url: '/art/demo-wallpaper-mobile.webp' },
  { label: 'โปสการ์ดขนมหวาน', url: '/art/gallery-cake-card.webp' },
  { label: 'โปรไฟล์เจ้าสาว', url: '/art/chibi-bride-profile.webp' },
];

function isVideoMedia(url: string): boolean {
  return /\.(mp4|webm|mov)(\?.*)?$/i.test(url || '');
}

export function AdminGachaTab({
  csrfToken,
  onSettingsSaved,
}: {
  csrfToken: string;
  onSettingsSaved: () => Promise<void> | void;
}) {
  const confirm = useConfirm();
  const [subTab, setSubTab] = useState<SubTab>('appearance');
  const [cfg, setCfg] = useState<SiteConfig | null>(null);
  const [prizes, setPrizes] = useState<GachaPrize[]>([]);
  const [topups, setTopups] = useState<GachaTopupAdminView[]>([]);
  const [recentDraws, setRecentDraws] = useState<RecentDrawAdminRow[]>([]);
  const [stats, setStats] = useState({
    pendingTopups: 0,
    totalDraws: 0,
    unclaimedPhysical: 0,
  });
  const [loading, setLoading] = useState(true);
  const [savingCfg, setSavingCfg] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [topupFilter, setTopupFilter] = useState<'all' | GachaTopupStatus>('pending');
  const [slipModalId, setSlipModalId] = useState<number | null>(null);
  const [processingTopupId, setProcessingTopupId] = useState<number | null>(null);

  const [grantEmail, setGrantEmail] = useState('');
  const [grantTickets, setGrantTickets] = useState('1');
  const [granting, setGranting] = useState(false);

  const [editingPrize, setEditingPrize] = useState<PrizeFormState | null>(null);
  const [savingPrize, setSavingPrize] = useState(false);
  const [uploadingAsset, setUploadingAsset] = useState<string | null>(null);
  const [copyQuery, setCopyQuery] = useState('');
  const [previewSsrOpen, setPreviewSsrOpen] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [settingsRes, overviewRes] = await Promise.all([
        fetch('/api/admin/settings'),
        fetch('/api/admin/gacha/overview'),
      ]);
      if (settingsRes.ok) {
        const sd = await settingsRes.json();
        if (sd.config) {
          setCfg({
            ...DEFAULT_SITE_CONFIG,
            ...sd.config,
            features: {
              ...DEFAULT_SITE_CONFIG.features,
              ...(sd.config.features || {}),
            },
            gacha: {
              ...DEFAULT_SITE_CONFIG.gacha,
              ...(sd.config.gacha || {}),
              tiers: {
                ssr: {
                  ...DEFAULT_SITE_CONFIG.gacha.tiers.ssr,
                  ...(sd.config.gacha?.tiers?.ssr || {}),
                },
                r: {
                  ...DEFAULT_SITE_CONFIG.gacha.tiers.r,
                  ...(sd.config.gacha?.tiers?.r || {}),
                },
                n: {
                  ...DEFAULT_SITE_CONFIG.gacha.tiers.n,
                  ...(sd.config.gacha?.tiers?.n || {}),
                },
              },
              packs:
                Array.isArray(sd.config.gacha?.packs) && sd.config.gacha.packs.length > 0
                  ? sd.config.gacha.packs
                  : structuredClone(DEFAULT_SITE_CONFIG.gacha.packs),
              rules: Array.isArray(sd.config.gacha?.rules)
                ? sd.config.gacha.rules
                : [...DEFAULT_SITE_CONFIG.gacha.rules],
              copy: {
                ...DEFAULT_GACHA_COPY,
                ...(sd.config.gacha?.copy || {}),
              },
            },
          });
        }
      }
      if (overviewRes.ok) {
        const od = await overviewRes.json();
        setPrizes(Array.isArray(od.prizes) ? od.prizes : []);
        setTopups(Array.isArray(od.topups) ? od.topups : []);
        setRecentDraws(Array.isArray(od.recentDraws) ? od.recentDraws : []);
        if (od.stats) setStats(od.stats);
        if ((od.stats?.pendingTopups || 0) > 0) {
          setSubTab((cur) => (cur === 'appearance' ? 'topups' : cur));
        }
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const saveConfigPatch = async (nextCfg: SiteConfig, customOkMsg?: string) => {
    setSavingCfg(true);
    setStatusMsg(null);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-Token': csrfToken,
        },
        body: JSON.stringify({ config: nextCfg }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.config) {
        setCfg(data.config);
        await onSettingsSaved();
        setStatusMsg({
          type: 'ok',
          text: customOkMsg || 'บันทึกการตั้งค่าหน้าสุ่มกาชาทั้งหมดเรียบร้อยแล้ว!',
        });
      } else {
        setStatusMsg({ type: 'err', text: data.error || 'บันทึกไม่สำเร็จ' });
      }
    } catch {
      setStatusMsg({ type: 'err', text: 'เชื่อมต่อเซิร์ฟเวอร์ไม่สำเร็จ' });
    } finally {
      setSavingCfg(false);
    }
  };

  const handleToggleEnableGacha = async (enabled: boolean) => {
    if (!cfg) return;
    const nextCfg: SiteConfig = {
      ...cfg,
      features: { ...cfg.features, enableGacha: enabled },
    };
    setCfg(nextCfg);
    await saveConfigPatch(
      nextCfg,
      enabled
        ? 'เปิดแสดงเมนูและหน้าสุ่มกาชาบนเว็บไซต์แล้ว'
        : 'ซ่อนเมนูและปิดหน้าสุ่มกาชาชั่วคราวแล้ว'
    );
  };

  const handleResetAllGachaConfig = async () => {
    if (!cfg) return;
    const ok = await confirm({
      title: 'คืนค่าเริ่มต้นหน้าสุ่มกาชาทั้งหมด',
      message:
        'ต้องการรีเซ็ตข้อความ รูปฉาก เรท ราคา แพ็กตั๋ว และกติกาทั้งหมดกลับเป็นค่าเริ่มต้นตามต้นแบบใช่หรือไม่? (ไม่กระทบรายการของรางวัลและตั๋วของลูกค้า)',
      confirmText: 'คืนค่าเริ่มต้น',
    });
    if (!ok) return;

    const nextCfg: SiteConfig = {
      ...cfg,
      gacha: structuredClone(DEFAULT_SITE_CONFIG.gacha),
    };
    setCfg(nextCfg);
    await saveConfigPatch(nextCfg, 'คืนค่าเริ่มต้นหน้าสุ่มกาชาเรียบร้อยแล้ว');
  };

  const handleApproveTopup = async (topup: GachaTopupAdminView) => {
    const ok = await confirm({
      title: 'อนุมัติสลิป & เติมตั๋วสุ่ม',
      message: `ยืนยันอนุมัติรหัส ${topup.topup_code} และเติมตั๋วสุ่ม +${topup.tickets_count} ดวง ให้คุณ "${topup.customer_name}" (${topup.customer_email}) ใช่หรือไม่?`,
      confirmText: `อนุมัติ (+${topup.tickets_count} ตั๋ว)`,
    });
    if (!ok) return;

    setProcessingTopupId(topup.id);
    setStatusMsg(null);
    try {
      const res = await fetch(`/api/admin/gacha/topups/${topup.id}/approve`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-Token': csrfToken,
        },
        body: JSON.stringify({}),
      });
      const d = await res.json().catch(() => ({}));
      if (res.ok) {
        setStatusMsg({
          type: 'ok',
          text: `อนุมัติ ${topup.topup_code} และเติม +${topup.tickets_count} ตั๋วเข้าบัญชีลูกค้าแล้ว`,
        });
        await loadAll();
      } else {
        setStatusMsg({ type: 'err', text: d.error || 'อนุมัติไม่สำเร็จ' });
      }
    } finally {
      setProcessingTopupId(null);
    }
  };

  const handleRejectTopup = async (topup: GachaTopupAdminView) => {
    const reason = window.prompt(
      `ระบุเหตุผลที่ปฏิเสธสลิป ${topup.topup_code} (แสดงให้ลูกค้าเห็น):`,
      'สลิปไม่ชัดเจนหรือยอดโอนไม่ตรง กรุณาติดต่อร้านค้า'
    );
    if (reason === null) return;

    setProcessingTopupId(topup.id);
    setStatusMsg(null);
    try {
      const res = await fetch(`/api/admin/gacha/topups/${topup.id}/reject`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-Token': csrfToken,
        },
        body: JSON.stringify({ admin_note: reason }),
      });
      const d = await res.json().catch(() => ({}));
      if (res.ok) {
        setStatusMsg({ type: 'ok', text: `ปฏิเสธคำขอ ${topup.topup_code} เรียบร้อยแล้ว` });
        await loadAll();
      } else {
        setStatusMsg({ type: 'err', text: d.error || 'ดำเนินการไม่สำเร็จ' });
      }
    } finally {
      setProcessingTopupId(null);
    }
  };

  const handleGrantTickets = async (e: React.FormEvent) => {
    e.preventDefault();
    const delta = parseInt(grantTickets, 10);
    if (!grantEmail.trim() || !Number.isFinite(delta) || delta === 0) return;

    setGranting(true);
    setStatusMsg(null);
    try {
      const res = await fetch('/api/admin/gacha/grant-tickets', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-Token': csrfToken,
        },
        body: JSON.stringify({ email: grantEmail.trim(), tickets: delta }),
      });
      const d = await res.json().catch(() => ({}));
      if (res.ok) {
        setStatusMsg({
          type: 'ok',
          text: `ปรับตั๋วให้ ${d.customer?.display_name || grantEmail} สำเร็จ (คงเหลือ ${d.tickets} ตั๋ว)`,
        });
        setGrantEmail('');
        setGrantTickets('1');
      } else {
        setStatusMsg({ type: 'err', text: d.error || 'ไม่พบบัญชีลูกค้าหรือปรับตั๋วไม่สำเร็จ' });
      }
    } finally {
      setGranting(false);
    }
  };

  const handleUploadMedia = async (
    slot: string,
    e: React.ChangeEvent<HTMLInputElement>,
    onUrl: (url: string) => void
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 25 * 1024 * 1024) {
      setStatusMsg({ type: 'err', text: 'ขนาดไฟล์เกิน 25 MB กรุณาลดขนาดไฟล์ก่อนอัปโหลด' });
      return;
    }
    setUploadingAsset(slot);
    setStatusMsg(null);
    const fd = new FormData();
    fd.append('file', file);
    try {
      const res = await fetch('/api/admin/upload/image', {
        method: 'POST',
        headers: { 'X-CSRF-Token': csrfToken },
        body: fd,
      });
      const d = await res.json().catch(() => ({}));
      if (res.ok && d.url) {
        onUrl(d.url);
        setStatusMsg({
          type: 'ok',
          text: 'อัปโหลดไฟล์สำเร็จ อย่าลืมกดปุ่มบันทึกด้านล่างเพื่อใช้งานจริงบนหน้าเว็บ',
        });
      } else {
        setStatusMsg({ type: 'err', text: d.error || 'อัปโหลดไฟล์ไม่สำเร็จ' });
      }
    } finally {
      setUploadingAsset(null);
    }
  };

  const handleUploadDigitalFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !editingPrize) return;
    setUploadingAsset('digital-file');
    setStatusMsg(null);
    const fd = new FormData();
    fd.append('file', file);
    try {
      const res = await fetch('/api/admin/upload/gacha-digital', {
        method: 'POST',
        headers: { 'X-CSRF-Token': csrfToken },
        body: fd,
      });
      const d = await res.json().catch(() => ({}));
      if (res.ok && d.fileKey) {
        setEditingPrize((prev) =>
          prev
            ? {
                ...prev,
                digital_file_key: d.fileKey,
                digital_filename: d.filename || file.name,
              }
            : null
        );
        setStatusMsg({
          type: 'ok',
          text: `อัปโหลดไฟล์ดิจิทัล "${d.filename || file.name}" สำเร็จ กดบันทึกของรางวัลเพื่อยืนยัน`,
        });
      } else {
        setStatusMsg({ type: 'err', text: d.error || 'อัปโหลดไฟล์ดิจิทัลไม่สำเร็จ' });
      }
    } finally {
      setUploadingAsset(null);
    }
  };

  const openEditPrize = (p: GachaPrize) => {
    setEditingPrize({
      id: p.id,
      tier: p.tier,
      name: p.name,
      description: p.description,
      image_url: p.image_url,
      reward_type: p.reward_type,
      digital_file_key: p.digital_file_key ?? null,
      digital_filename: p.digital_filename,
      weight: String(p.weight),
      stock: p.stock === null ? '' : String(p.stock),
      sort_order: String(p.sort_order),
      is_active: p.is_active,
      is_demo: p.is_demo,
    });
  };

  const handleSavePrize = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPrize) return;
    setSavingPrize(true);
    setStatusMsg(null);
    try {
      const isEdit = editingPrize.id !== null;
      const res = await fetch(
        isEdit ? `/api/admin/gacha/prizes/${editingPrize.id}` : '/api/admin/gacha/prizes',
        {
          method: isEdit ? 'PUT' : 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-CSRF-Token': csrfToken,
          },
          body: JSON.stringify({
            tier: editingPrize.tier,
            name: editingPrize.name.trim(),
            description: editingPrize.description.trim(),
            image_url: editingPrize.image_url.trim(),
            reward_type: editingPrize.reward_type,
            digital_file_key:
              editingPrize.reward_type === 'digital' ? editingPrize.digital_file_key : null,
            digital_filename:
              editingPrize.reward_type === 'digital' ? editingPrize.digital_filename : null,
            weight: Math.max(1, parseInt(editingPrize.weight, 10) || 100),
            stock:
              editingPrize.stock.trim() === ''
                ? null
                : Math.max(0, parseInt(editingPrize.stock, 10) || 0),
            sort_order: parseInt(editingPrize.sort_order, 10) || 0,
            is_active: editingPrize.is_active,
            is_demo: editingPrize.is_demo,
          }),
        }
      );
      const d = await res.json().catch(() => ({}));
      if (res.ok) {
        setStatusMsg({
          type: 'ok',
          text: isEdit ? 'บันทึกการแก้ไขของรางวัลแล้ว' : 'เพิ่มของรางวัลใหม่เข้าตู้สุ่มแล้ว',
        });
        setEditingPrize(null);
        await loadAll();
      } else {
        setStatusMsg({ type: 'err', text: d.error || 'บันทึกของรางวัลไม่สำเร็จ' });
      }
    } finally {
      setSavingPrize(false);
    }
  };

  const handleQuickTogglePrizeActive = async (p: GachaPrize) => {
    const res = await fetch(`/api/admin/gacha/prizes/${p.id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRF-Token': csrfToken,
      },
      body: JSON.stringify({
        tier: p.tier,
        name: p.name,
        is_active: !p.is_active,
      }),
    });
    if (res.ok) {
      setPrizes((prev) =>
        prev.map((item) => (item.id === p.id ? { ...item, is_active: !p.is_active } : item))
      );
    }
  };

  const handleMovePrizeInTier = async (tierKey: GachaTier, idxInTier: number, dir: -1 | 1) => {
    const tierList = prizes.filter((p) => p.tier === tierKey);
    const swapIdx = idxInTier + dir;
    if (swapIdx < 0 || swapIdx >= tierList.length) return;

    const reorderedTier = [...tierList];
    const tmp = reorderedTier[idxInTier];
    reorderedTier[idxInTier] = reorderedTier[swapIdx];
    reorderedTier[swapIdx] = tmp;

    const nextAll: GachaPrize[] = [];
    for (const tk of ['ssr', 'r', 'n'] as GachaTier[]) {
      if (tk === tierKey) nextAll.push(...reorderedTier);
      else nextAll.push(...prizes.filter((p) => p.tier === tk));
    }
    setPrizes(nextAll);

    await fetch('/api/admin/gacha/prizes/reorder', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRF-Token': csrfToken,
      },
      body: JSON.stringify({ ids: nextAll.map((item) => item.id) }),
    });
  };

  const handleDeletePrize = async (p: GachaPrize) => {
    const ok = await confirm({
      title: 'ลบของรางวัลออกจากตู้สุ่ม',
      message: `ต้องการลบ "${p.name}" ออกจากรายการของรางวัลใช่หรือไม่? (ประวัติที่ลูกค้าเคยสุ่มได้ไปแล้วจะยังอยู่ครบ)`,
      confirmText: 'ลบรายการนี้',
    });
    if (!ok) return;

    const res = await fetch(`/api/admin/gacha/prizes/${p.id}`, {
      method: 'DELETE',
      headers: { 'X-CSRF-Token': csrfToken },
    });
    if (res.ok) {
      setStatusMsg({ type: 'ok', text: `ลบ "${p.name}" เรียบร้อยแล้ว` });
      await loadAll();
    }
  };

  const handleRestoreDefaults = async () => {
    const res = await fetch('/api/admin/gacha/prizes/restore-defaults', {
      method: 'POST',
      headers: { 'X-CSRF-Token': csrfToken },
    });
    const d = await res.json().catch(() => ({}));
    if (res.ok) {
      setStatusMsg({
        type: 'ok',
        text:
          d.added > 0
            ? `เพิ่มของรางวัลตัวอย่างที่ขาดหายกลับเข้ามา ${d.added} รายการแล้ว`
            : 'มีของรางวัลตัวอย่างครบทุกรายการอยู่แล้ว',
      });
      await loadAll();
    }
  };

  const updateGachaCfg = (patch: Partial<GachaSectionConfig>) => {
    setCfg((prev) =>
      prev
        ? {
            ...prev,
            gacha: { ...prev.gacha, ...patch },
          }
        : null
    );
  };

  const updateGachaCopy = (patch: Partial<GachaCopyConfig>) => {
    setCfg((prev) =>
      prev
        ? {
            ...prev,
            gacha: {
              ...prev.gacha,
              copy: {
                ...DEFAULT_GACHA_COPY,
                ...(prev.gacha.copy || {}),
                ...patch,
              },
            },
          }
        : null
    );
  };

  if (loading || !cfg) {
    return (
      <div className="xevie-card p-10 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
        กำลังโหลดข้อมูลระบบสุ่มกาชา...
      </div>
    );
  }

  const g = cfg.gacha;
  const filteredTopups =
    topupFilter === 'all' ? topups : topups.filter((t) => t.status === topupFilter);
  const rateTotal =
    Math.round(((g.tiers.ssr.rate || 0) + (g.tiers.r.rate || 0) + (g.tiers.n.rate || 0)) * 100) /
    100;

  return (
    <div className="space-y-6">
      {/* แถบหัวข้อหลัก + สวิตช์เปิด/ปิดหน้ากาชา + สถิติรวม */}
      <section className="xevie-card p-6 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-medium flex items-center gap-2">
              <Dices className="w-5 h-5 text-[var(--gold)]" />
              <span>จัดการหน้าสุ่มกาชาทั้งหมด (Full Gacha Studio)</span>
            </h2>
            <p className="text-xs mt-1 leading-relaxed" style={{ color: 'var(--text-muted)' }}>
              แก้ไขได้ทุกส่วนบนหน้า <code className="text-[var(--pink-soft)]">/gacha</code> ทั้งรูปตัวละคร/คลิป
              ตราเวทย์ เอฟเฟกต์ ข้อความทุกบรรทัด สีระดับ เรท ราคา แพ็กตั๋ว กติกา ของรางวัล และการตรวจสลิปตั๋ว
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <label className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full border border-[var(--line)] bg-[#10061a] cursor-pointer text-xs sm:text-sm font-medium">
              <input
                type="checkbox"
                checked={Boolean(cfg.features.enableGacha)}
                onChange={(e) => handleToggleEnableGacha(e.target.checked)}
                className="accent-[var(--pink)] w-4 h-4"
              />
              <span>
                {cfg.features.enableGacha ? 'เปิดแสดงหน้าสุ่มกาชา' : 'ซ่อนหน้าสุ่มกาชาชั่วคราว'}
              </span>
            </label>

            <Link
              to="/gacha"
              target="_blank"
              className="btn-secondary text-xs px-3.5 min-h-[38px] inline-flex items-center gap-1.5"
            >
              <span>ดูหน้าสุ่มกาชาจริง</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>

            <button
              type="button"
              onClick={handleResetAllGachaConfig}
              className="btn-ghost text-xs px-3.5 min-h-[38px] inline-flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>คืนค่าเริ่มต้น</span>
            </button>
          </div>
        </div>

        {/* การ์ดตัวเลขสรุป */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="p-4 rounded-2xl border border-[var(--border-subtle)] bg-[#11071c]">
            <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
              รอตรวจสลิปเติมตั๋ว
            </div>
            <div
              className="mt-1 text-2xl font-bold"
              style={{ color: stats.pendingTopups > 0 ? 'var(--gold)' : 'var(--cream)' }}
            >
              {stats.pendingTopups} รายการ
            </div>
          </div>
          <div className="p-4 rounded-2xl border border-[var(--border-subtle)] bg-[#11071c]">
            <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
              จำนวนครั้งที่สุ่มจริงสะสม
            </div>
            <div className="mt-1 text-2xl font-bold">{stats.totalDraws} ครั้ง</div>
          </div>
          <div className="p-4 rounded-2xl border border-[var(--border-subtle)] bg-[#11071c]">
            <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
              รางวัลส่งจริงรอลูกค้าแจ้งที่อยู่
            </div>
            <div className="mt-1 text-2xl font-bold" style={{ color: 'var(--pink-soft)' }}>
              {stats.unclaimedPhysical} ชิ้น
            </div>
          </div>
          <div className="p-4 rounded-2xl border border-[var(--border-subtle)] bg-[#11071c]">
            <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
              ของรางวัลที่เปิดใช้งาน
            </div>
            <div className="mt-1 text-2xl font-bold" style={{ color: 'var(--blue)' }}>
              {prizes.filter((p) => p.is_active).length} / {prizes.length}
            </div>
          </div>
        </div>

        {/* แท็บย่อย 5 หมวดชัดเจน */}
        <div className="flex flex-wrap gap-2 pt-2 border-t border-white/10">
          <button
            type="button"
            onClick={() => setSubTab('appearance')}
            className={
              subTab === 'appearance'
                ? 'btn-primary text-xs sm:text-sm px-4 min-h-[40px]'
                : 'btn-ghost text-xs sm:text-sm px-4 min-h-[40px]'
            }
          >
            <Palette className="w-4 h-4" />
            <span>ฉาก · รูปตู้สุ่ม & กติกา</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('copy')}
            className={
              subTab === 'copy'
                ? 'btn-primary text-xs sm:text-sm px-4 min-h-[40px]'
                : 'btn-ghost text-xs sm:text-sm px-4 min-h-[40px]'
            }
          >
            <FileText className="w-4 h-4" />
            <span>ข้อความทั้งหมดบนหน้ากาชา</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('rates')}
            className={
              subTab === 'rates'
                ? 'btn-primary text-xs sm:text-sm px-4 min-h-[40px]'
                : 'btn-ghost text-xs sm:text-sm px-4 min-h-[40px]'
            }
          >
            <Settings2 className="w-4 h-4" />
            <span>เรท · สีระดับ · ราคา & แพ็กตั๋ว</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('prizes')}
            className={
              subTab === 'prizes'
                ? 'btn-primary text-xs sm:text-sm px-4 min-h-[40px]'
                : 'btn-ghost text-xs sm:text-sm px-4 min-h-[40px]'
            }
          >
            <Gift className="w-4 h-4" />
            <span>ของรางวัลในตู้ ({prizes.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('topups')}
            className={
              subTab === 'topups'
                ? 'btn-primary text-xs sm:text-sm px-4 min-h-[40px]'
                : 'btn-ghost text-xs sm:text-sm px-4 min-h-[40px]'
            }
          >
            <Ticket className="w-4 h-4" />
            <span>ตรวจสลิปตั๋ว & ประวัติสุ่ม ({stats.pendingTopups})</span>
          </button>
        </div>
      </section>

      {statusMsg && (
        <div
          role="status"
          className="p-3.5 rounded-xl border text-sm flex items-center justify-between gap-3"
          style={{
            backgroundColor: statusMsg.type === 'ok' ? 'var(--success-bg)' : 'var(--danger-bg)',
            borderColor:
              statusMsg.type === 'ok' ? 'var(--success-border)' : 'var(--danger-border)',
            color: statusMsg.type === 'ok' ? 'var(--success-text)' : 'var(--danger-text)',
          }}
        >
          <span>{statusMsg.text}</span>
          <button
            type="button"
            onClick={() => setStatusMsg(null)}
            className="opacity-70 hover:opacity-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ==================== 1. ฉาก · รูปภาพ · ข้อความ & กติกาทั้งหมด ==================== */}
      {subTab === 'appearance' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            saveConfigPatch(cfg);
          }}
          className="space-y-6"
        >
          {/* รูปตู้สุ่มกาชา + ตัวละครกลางฉาก + ฉากพื้นหลัง + ตราเวทย์ + เอฟเฟกต์บนเวที */}
          <section className="xevie-card p-6 space-y-5">
            <h3 className="text-lg font-medium m-0 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-[var(--gold)]" />
              <span>1. ซองการ์ดโฮโลแกรม · รูปตู้สุ่ม · ตัวละคร · ฉากพื้นหลัง & เอฟเฟกต์</span>
            </h3>

            {/* กล่องตั้งค่าซองการ์ดโฮโลแกรม (Card Pack Tear & Holo Card) */}
            <div
              className="p-4 sm:p-5 rounded-2xl border-2 bg-[#11061c] space-y-4"
              style={{ borderColor: 'rgba(255, 139, 196, 0.55)' }}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-sm sm:text-base font-semibold text-[var(--pink-soft)] flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[var(--gold)]" />
                    <span>อนิเมชั่นฉีกซองการ์ดโฮโลแกรม (Card Pack Opening)</span>
                  </div>
                  <p className="m-0 mt-0.5 text-xs" style={{ color: 'var(--text-muted)' }}>
                    เมื่อลูกค้ากดสุ่ม จะมีซองฟอยล์เด้งขึ้นมาให้ปัดนิ้วฉีกหัวซอง แล้วเปิดเป็นการ์ดสะสมขอบรุ้งโฮโลแกรม 3 มิติ
                  </p>
                </div>

                <label className="inline-flex items-center gap-2 text-xs sm:text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(g.autoTearPack)}
                    onChange={(e) => updateGachaCfg({ autoTearPack: e.target.checked })}
                  />
                  <span>ฉีกซองให้อัตโนมัติ (ไม่ต้องรอปัดนิ้ว)</span>
                </label>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
                <div className="lg:col-span-4 flex justify-center py-2 bg-black/50 rounded-2xl border border-white/10">
                  <GachaBoosterPackGraphic
                    primaryColor={g.packPrimaryColor || '#f48bc4'}
                    coverImageUrl={g.packCoverImageUrl}
                    emblemUrl={g.emblemImageUrl}
                    topTag={g.copy?.packTopTag || DEFAULT_GACHA_COPY.packTopTag}
                    title={g.copy?.packTitle || DEFAULT_GACHA_COPY.packTitle}
                    subtitle={g.copy?.packSubtitle || DEFAULT_GACHA_COPY.packSubtitle}
                    countText={(
                      g.copy?.packCountTemplate || DEFAULT_GACHA_COPY.packCountTemplate
                    ).replace('{count}', '1')}
                    width={148}
                  />
                </div>

                <div className="lg:col-span-8 space-y-3.5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-medium mb-1">
                        รูปแบบอนิเมชั่นตอนกดสุ่ม
                      </label>
                      <select
                        value={g.drawAnimationMode || 'card_pack'}
                        onChange={(e) =>
                          updateGachaCfg({
                            drawAnimationMode: e.target.value as GachaDrawAnimationMode,
                            showGraveyardScene: e.target.value !== 'none',
                          })
                        }
                        className="xevie-input text-xs sm:text-sm"
                      >
                        <option value="card_pack">
                          ฉีกซองการ์ดโฮโลแกรม (Card Pack — แนะนำ)
                        </option>
                        <option value="graveyard">วิญญาณลอยจากสุสาน (Graveyard)</option>
                        <option value="none">ข้ามอนิเมชั่น (แสดงผลทันที)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-medium mb-1">
                        ของตกแต่งกลางเวที (เมื่อไม่ได้อัปโหลดรูปตู้สุ่มเอง)
                      </label>
                      <select
                        value={g.stageCenterpieceMode || 'card_pack'}
                        onChange={(e) =>
                          updateGachaCfg({
                            stageCenterpieceMode: e.target.value as GachaStageCenterpieceMode,
                          })
                        }
                        className="xevie-input text-xs sm:text-sm"
                      >
                        <option value="card_pack">ซองการ์ดฟอยล์ลอยได้ (กดที่ซองเพื่อสุ่มได้)</option>
                        <option value="orb">ตะเกียงดวงวิญญาณ</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-end gap-3">
                    <div>
                      <label className="block text-xs font-medium mb-1">สีฟอยล์ซองการ์ด</label>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={g.packPrimaryColor || '#f48bc4'}
                          onChange={(e) => updateGachaCfg({ packPrimaryColor: e.target.value })}
                          className="w-10 h-10 rounded-lg border border-white/20 bg-transparent cursor-pointer"
                        />
                        <input
                          type="text"
                          value={g.packPrimaryColor || '#f48bc4'}
                          onChange={(e) => updateGachaCfg({ packPrimaryColor: e.target.value })}
                          className="xevie-input !w-28 text-xs font-mono"
                        />
                      </div>
                    </div>

                    <div className="flex-1 min-w-[200px] space-y-1">
                      <label className="block text-xs font-medium">
                        อัปโหลดรูปปกหน้าซองการ์ดเอง (เว้นว่าง = ลาย CARD PACK ฟอยล์ชมพู)
                      </label>
                      <div className="flex flex-wrap gap-2">
                        <label className="btn-secondary text-xs px-3.5 min-h-[38px] cursor-pointer">
                          {uploadingAsset === 'pack-cover' ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Upload className="w-3.5 h-3.5" />
                          )}
                          <span>อัปโหลดรูปหน้าซอง</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="sr-only"
                            onChange={(e) =>
                              handleUploadMedia('pack-cover', e, (url) =>
                                updateGachaCfg({ packCoverImageUrl: url })
                              )
                            }
                          />
                        </label>
                        {g.packCoverImageUrl && (
                          <button
                            type="button"
                            onClick={() => updateGachaCfg({ packCoverImageUrl: null })}
                            className="btn-ghost text-xs px-3 min-h-[38px] text-rose-300"
                          >
                            ใช้ลายซองฟอยล์ต้นแบบ
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* ตั้งค่าคลิปวิดีโอคัทซีนตอนได้รางวัลแรร์สุด (SSR Cutscene Video) */}
              <div className="pt-4 border-t border-white/10 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
                <div className="lg:col-span-5">
                  <div className="aspect-video rounded-xl overflow-hidden border border-[var(--gold)]/50 bg-black relative">
                    <video
                      key={g.ssrCutsceneVideoUrl || '/art/gacha-ssr-cutscene.mp4'}
                      src={g.ssrCutsceneVideoUrl || '/art/gacha-ssr-cutscene.mp4'}
                      controls
                      preload="metadata"
                      className="w-full h-full object-contain"
                    />
                  </div>
                </div>

                <div className="lg:col-span-7 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[var(--gold)]">
                      คลิปคัทซีนพิเศษเมื่อสุ่มได้ของแรร์สุด (SSR Cutscene)
                    </span>
                    <label className="inline-flex items-center gap-2 text-xs sm:text-sm cursor-pointer">
                      <input
                        type="checkbox"
                        checked={g.enableSsrCutscene !== false}
                        onChange={(e) => updateGachaCfg({ enableSsrCutscene: e.target.checked })}
                      />
                      <span>เปิดเล่นคลิปเมื่อได้ SSR</span>
                    </label>
                  </div>

                  <p className="m-0 text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                    เมื่อลูกค้าฉีกซองแล้วออกรางวัลระดับสูงสุด (<strong>{g.tiers.ssr.label}</strong>)
                    ระบบจะตัดเข้าคลิปคัทซีนนี้แบบเต็มจอพร้อมเสียงก่อนเผยโฉมการ์ดโฮโลแกรมรุ้ง
                  </p>

                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setPreviewSsrOpen(true)}
                      className="btn-primary text-xs px-3.5 min-h-[38px]"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>ทดสอบฉีกซองออก SSR + ดูคลิป</span>
                    </button>

                    <label className="btn-secondary text-xs px-3.5 min-h-[38px] cursor-pointer">
                      {uploadingAsset === 'ssr-cutscene' ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Upload className="w-3.5 h-3.5" />
                      )}
                      <span>เปลี่ยนไฟล์คลิป MP4</span>
                      <input
                        type="file"
                        accept="video/mp4,video/webm,video/quicktime"
                        className="sr-only"
                        onChange={(e) =>
                          handleUploadMedia('ssr-cutscene', e, (url) =>
                            updateGachaCfg({
                              ssrCutsceneVideoUrl: url,
                              enableSsrCutscene: true,
                            })
                          )
                        }
                      />
                    </label>

                    {g.ssrCutsceneVideoUrl &&
                      g.ssrCutsceneVideoUrl !== '/art/gacha-ssr-cutscene.mp4' && (
                        <button
                          type="button"
                          onClick={() =>
                            updateGachaCfg({
                              ssrCutsceneVideoUrl: '/art/gacha-ssr-cutscene.mp4',
                            })
                          }
                          className="btn-ghost text-xs px-3 min-h-[38px]"
                        >
                          คลิปต้นฉบับ Xevie
                        </button>
                      )}
                  </div>
                </div>
              </div>
            </div>

            {previewSsrOpen && (
              <GachaCardPackModal
                results={[
                  {
                    id: -999,
                    tier: 'ssr',
                    name:
                      prizes.find((p) => p.tier === 'ssr')?.name ||
                      'สแตนดี้เซวี่ [รุ่นลิมิเต็ด]',
                    image_url:
                      prizes.find((p) => p.tier === 'ssr')?.image_url ||
                      '/art/promo-gothic-chains.webp',
                    reward_type: 'physical',
                    has_digital_file: false,
                    isTrial: true,
                  },
                ]}
                isTrial
                lastCount={1}
                hasPhysicalInResult={false}
                customerName="ผู้ดูแลร้าน (ทดสอบ SSR)"
                emblemUrl={g.emblemImageUrl}
                packCoverImageUrl={g.packCoverImageUrl}
                packPrimaryColor={g.packPrimaryColor || '#f48bc4'}
                autoTearPack={Boolean(g.autoTearPack)}
                enableSsrCutscene={g.enableSsrCutscene !== false}
                ssrCutsceneVideoUrl={g.ssrCutsceneVideoUrl || '/art/gacha-ssr-cutscene.mp4'}
                tiers={g.tiers}
                copy={{ ...DEFAULT_GACHA_COPY, ...(g.copy || {}) }}
                onDrawAgain={() => {
                  setPreviewSsrOpen(false);
                  window.setTimeout(() => setPreviewSsrOpen(true), 60);
                }}
                onOpenTopup={() => setPreviewSsrOpen(false)}
                onOpenClaim={() => setPreviewSsrOpen(false)}
                onClose={() => setPreviewSsrOpen(false)}
              />
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* การ์ดที่ 1: รูปตู้สุ่มกาชา / ตะเกียงวิญญาณ (Gacha Machine / Orb) */}
              <div
                className="p-4 rounded-2xl border-2 bg-[#10061a] space-y-3.5"
                style={{ borderColor: 'rgba(240, 207, 138, 0.45)' }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-[var(--gold)] flex items-center gap-1.5">
                    <Dices className="w-4 h-4" />
                    <span>รูปตู้สุ่มกาชา / ตะเกียงดวงวิญญาณ</span>
                  </span>
                  <label className="inline-flex items-center gap-1.5 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={g.showMachine !== false}
                      onChange={(e) => updateGachaCfg({ showMachine: e.target.checked })}
                    />
                    <span>แสดงตู้สุ่มด้านหน้า</span>
                  </label>
                </div>

                <div className="flex items-start gap-3.5">
                  <div className="w-24 h-28 rounded-xl bg-black/70 border border-white/15 p-2 overflow-hidden flex items-center justify-center shrink-0">
                    {g.machineImageUrl ? (
                      isVideoMedia(g.machineImageUrl) ? (
                        <video
                          src={g.machineImageUrl}
                          autoPlay
                          loop
                          muted
                          playsInline
                          className="w-full h-full object-contain"
                        />
                      ) : (
                        <img
                          src={g.machineImageUrl}
                          alt="ตัวอย่างตู้สุ่ม"
                          className="w-full h-full object-contain"
                        />
                      )
                    ) : (
                      <svg viewBox="0 0 210 250" className="w-16 h-20">
                        <circle
                          cx="105"
                          cy="115"
                          r="82"
                          fill="rgba(159,180,201,0.16)"
                          stroke="#9fb4c9"
                          strokeWidth="3"
                        />
                        <path
                          d="M105 62 C110 82 132 95 132 122 C132 142 118 155 105 155 C92 155 78 142 78 122 C78 108 86 101 92 92 C94 101 99 105 102 105 C99 92 99 75 105 62 Z"
                          fill="#cfe2f5"
                        />
                        <path
                          d="M60 196 Q105 214 150 196 L142 220 Q105 236 68 220 Z"
                          fill="#14101c"
                          stroke="#9fb4c9"
                          strokeWidth="3"
                        />
                      </svg>
                    )}
                  </div>

                  <div className="flex-1 min-w-0 space-y-2">
                    <p className="m-0 text-[11.5px] leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                      อัปโหลด <strong>รูปตู้สุ่มกาชา</strong> (PNG พื้นใส, WebP, GIF หรือคลิป MP4/WebM)
                      ตัวตู้จะลอยเบาๆ ตอนปกติและสั่นเรืองแสงตอนกดสุ่มอัตโนมัติ (เว้นว่าง = ใช้ตะเกียงวิญญาณต้นแบบ)
                    </p>
                    <input
                      type="text"
                      value={g.machineImageUrl || ''}
                      onChange={(e) =>
                        updateGachaCfg({ machineImageUrl: e.target.value.trim() || null })
                      }
                      placeholder="เว้นว่าง = ตะเกียงวิญญาณต้นแบบ หรือวาง URL รูปตู้สุ่ม"
                      className="xevie-input text-xs"
                    />
                    <div className="flex flex-wrap gap-2">
                      <label className="btn-primary text-xs px-3.5 min-h-[36px] cursor-pointer">
                        {uploadingAsset === 'stage-machine' ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Upload className="w-3.5 h-3.5" />
                        )}
                        <span>อัปโหลดรูปตู้สุ่ม</span>
                        <input
                          type="file"
                          accept="image/*,video/mp4,video/webm,video/quicktime,.mov"
                          className="sr-only"
                          onChange={(e) =>
                            handleUploadMedia('stage-machine', e, (url) =>
                              updateGachaCfg({ machineImageUrl: url, showMachine: true })
                            )
                          }
                        />
                      </label>
                      {g.machineImageUrl && (
                        <button
                          type="button"
                          onClick={() => updateGachaCfg({ machineImageUrl: null, machineWidth: 210 })}
                          className="btn-ghost text-xs px-3 min-h-[36px]"
                        >
                          ใช้ตะเกียงวิญญาณเดิม
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <div className="pt-1">
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span style={{ color: 'var(--text-muted)' }}>
                      ขนาดความกว้างรูปตู้สุ่มบนหน้าเว็บ
                    </span>
                    <span className="font-mono text-[var(--gold)]">{g.machineWidth || 210}px</span>
                  </div>
                  <input
                    type="range"
                    min={120}
                    max={520}
                    step={10}
                    value={g.machineWidth || 210}
                    onChange={(e) => updateGachaCfg({ machineWidth: Number(e.target.value) })}
                    className="w-full accent-[var(--pink)] cursor-pointer"
                  />
                  <div className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
                    เคล็ดลับ: หากอัปโหลดรูปตู้สุ่มใหญ่ที่มีตัวละครอยู่ในตู้แล้ว สามารถปิด &ldquo;แสดงตัวละครด้านหลัง&rdquo;
                    ในการ์ดถัดไป แล้วขยายขนาดตู้สุ่มเป็น 360–480px ได้เลย
                  </div>
                </div>
              </div>

              {/* การ์ดที่ 2: รูป/คลิปเจ้าสาวผีหลังตู้สุ่ม */}
              <div className="p-4 rounded-2xl border border-[var(--border)] bg-[#10061a] space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-[var(--gold)]">
                    รูปหรือวิดีโอตัวละครด้านหลังตู้สุ่ม
                  </span>
                  <label className="inline-flex items-center gap-1.5 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={g.showCharacter !== false}
                      onChange={(e) => updateGachaCfg({ showCharacter: e.target.checked })}
                    />
                    <span>แสดงตัวละครด้านหลัง</span>
                  </label>
                </div>

                <div className="flex items-start gap-3.5">
                  <div className="w-20 h-24 rounded-xl bg-black/60 border border-white/15 overflow-hidden flex items-center justify-center shrink-0">
                    {isVideoMedia(g.characterImageUrl) ? (
                      <video
                        src={g.characterImageUrl}
                        autoPlay
                        loop
                        muted
                        playsInline
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <img
                        src={g.characterImageUrl}
                        alt=""
                        className="w-full h-full object-cover"
                        style={
                          g.characterMoodyFilter
                            ? {
                                filter:
                                  'saturate(0.55) brightness(0.88) contrast(1.06) hue-rotate(-6deg)',
                              }
                            : undefined
                        }
                      />
                    )}
                  </div>
                  <div className="flex-1 min-w-0 space-y-2">
                    <input
                      type="text"
                      value={g.characterImageUrl}
                      onChange={(e) => updateGachaCfg({ characterImageUrl: e.target.value })}
                      className="xevie-input text-xs"
                    />
                    <div className="flex flex-wrap gap-2">
                      <label className="btn-secondary text-xs px-3 min-h-[36px] cursor-pointer">
                        {uploadingAsset === 'stage-char' ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Upload className="w-3.5 h-3.5" />
                        )}
                        <span>อัปโหลดรูป/คลิปตัวละคร</span>
                        <input
                          type="file"
                          accept="image/*,video/mp4,video/webm,video/quicktime,.mov"
                          className="sr-only"
                          onChange={(e) =>
                            handleUploadMedia('stage-char', e, (url) =>
                              updateGachaCfg({ characterImageUrl: url, showCharacter: true })
                            )
                          }
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() =>
                          updateGachaCfg({
                            characterImageUrl: DEFAULT_SITE_CONFIG.gacha.characterImageUrl,
                          })
                        }
                        className="btn-ghost text-xs px-3 min-h-[36px]"
                      >
                        รูปต้นแบบเดิม
                      </button>
                    </div>
                  </div>
                </div>

                {/* ปุ่มลัดเลือกภาพตัวละครที่มีในคลัง */}
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {PRESET_STAGE_CHARACTERS.map((pr) => (
                    <button
                      key={pr.url}
                      type="button"
                      onClick={() =>
                        updateGachaCfg({ characterImageUrl: pr.url, showCharacter: true })
                      }
                      className="px-2.5 py-1 rounded-lg border border-white/10 hover:border-pink-400/50 bg-white/5 text-[11px] cursor-pointer"
                    >
                      {pr.label}
                    </button>
                  ))}
                </div>

                <label className="inline-flex items-center gap-2 text-xs sm:text-sm cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={g.characterMoodyFilter !== false}
                    onChange={(e) => updateGachaCfg({ characterMoodyFilter: e.target.checked })}
                  />
                  <span>
                    เปิดฟิลเตอร์โทนหม่นดาร์ก (เอาติ๊กออกหากต้องการโชว์สีสดต้นฉบับของรูป)
                  </span>
                </label>
              </div>

              {/* การ์ดที่ 3: รูปฉากพื้นหลังเวทีตู้สุ่ม (Stage Background) */}
              <div className="p-4 rounded-2xl border border-[var(--border)] bg-[#10061a] space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-[var(--gold)]">
                    รูปหรือวิดีโอพื้นหลังฉากตู้สุ่ม (ไม่บังคับ)
                  </span>
                  {g.stageBackgroundImageUrl && (
                    <button
                      type="button"
                      onClick={() => updateGachaCfg({ stageBackgroundImageUrl: null })}
                      className="text-xs text-rose-300 underline cursor-pointer"
                    >
                      ล้างฉากหลัง
                    </button>
                  )}
                </div>

                <div className="flex items-start gap-3.5">
                  <div className="w-24 h-20 rounded-xl bg-black/70 border border-white/15 overflow-hidden flex items-center justify-center shrink-0">
                    {g.stageBackgroundImageUrl ? (
                      isVideoMedia(g.stageBackgroundImageUrl) ? (
                        <video
                          src={g.stageBackgroundImageUrl}
                          autoPlay
                          loop
                          muted
                          playsInline
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <img
                          src={g.stageBackgroundImageUrl}
                          alt=""
                          className="w-full h-full object-cover"
                        />
                      )
                    ) : (
                      <span className="text-[11px] opacity-50 text-center px-2">โทนมืดต้นแบบ</span>
                    )}
                  </div>

                  <div className="flex-1 min-w-0 space-y-2">
                    <input
                      type="text"
                      value={g.stageBackgroundImageUrl || ''}
                      onChange={(e) =>
                        updateGachaCfg({ stageBackgroundImageUrl: e.target.value.trim() || null })
                      }
                      placeholder="เว้นว่าง = พื้นหลังมืดต้นแบบ หรืออัปโหลดฉากห้องหอ"
                      className="xevie-input text-xs"
                    />
                    <label className="btn-secondary text-xs px-3 min-h-[36px] cursor-pointer inline-flex items-center gap-1.5">
                      {uploadingAsset === 'stage-bg' ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Upload className="w-3.5 h-3.5" />
                      )}
                      <span>อัปโหลดรูปฉากพื้นหลัง</span>
                      <input
                        type="file"
                        accept="image/*,video/mp4,video/webm,video/quicktime,.mov"
                        className="sr-only"
                        onChange={(e) =>
                          handleUploadMedia('stage-bg', e, (url) =>
                            updateGachaCfg({ stageBackgroundImageUrl: url })
                          )
                        }
                      />
                    </label>
                  </div>
                </div>

                {g.stageBackgroundImageUrl && (
                  <div>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span style={{ color: 'var(--text-muted)' }}>ความสว่าง/ความชัดของฉากหลัง</span>
                      <span className="font-mono text-[var(--gold)]">
                        {g.stageBackgroundOpacity ?? 35}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={5}
                      max={100}
                      value={g.stageBackgroundOpacity ?? 35}
                      onChange={(e) =>
                        updateGachaCfg({ stageBackgroundOpacity: Number(e.target.value) })
                      }
                      className="w-full accent-[var(--pink)] cursor-pointer"
                    />
                  </div>
                )}
              </div>

              {/* การ์ดที่ 4: ตราเวทย์หมุนด้านหลัง + สวิตช์เอฟเฟกต์ฉาก */}
              <div className="p-4 rounded-2xl border border-[var(--border)] bg-[#10061a] space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-[var(--gold)]">
                    ตราเวทย์หมุนด้านหลัง & เอฟเฟกต์บรรยากาศ
                  </span>
                  <label className="inline-flex items-center gap-1.5 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={g.showMagicCircle !== false}
                      onChange={(e) => updateGachaCfg({ showMagicCircle: e.target.checked })}
                    />
                    <span>แสดงวงเวทย์</span>
                  </label>
                </div>

                <div className="flex items-start gap-3.5">
                  <div className="w-20 h-20 rounded-xl bg-black/60 border border-white/15 p-2 flex items-center justify-center shrink-0">
                    <img
                      src={g.emblemImageUrl}
                      alt=""
                      className="w-full h-full object-contain opacity-85"
                    />
                  </div>
                  <div className="flex-1 min-w-0 space-y-2">
                    <input
                      type="text"
                      value={g.emblemImageUrl}
                      onChange={(e) => updateGachaCfg({ emblemImageUrl: e.target.value })}
                      className="xevie-input text-xs"
                    />
                    <div className="flex flex-wrap gap-2">
                      <label className="btn-secondary text-xs px-3 min-h-[36px] cursor-pointer">
                        {uploadingAsset === 'stage-emblem' ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Upload className="w-3.5 h-3.5" />
                        )}
                        <span>เปลี่ยนรูปตราเวทย์</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="sr-only"
                          onChange={(e) =>
                            handleUploadMedia('stage-emblem', e, (url) =>
                              updateGachaCfg({ emblemImageUrl: url })
                            )
                          }
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() =>
                          updateGachaCfg({
                            emblemImageUrl: DEFAULT_SITE_CONFIG.gacha.emblemImageUrl,
                          })
                        }
                        className="btn-ghost text-xs px-3 min-h-[36px]"
                      >
                        ตราเดิม
                      </button>
                    </div>
                  </div>
                </div>

                {/* สวิตช์เปิด-ปิดเอฟเฟกต์บนเวที */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-white/10 text-xs sm:text-sm">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={g.showGraveyardScene !== false}
                      onChange={(e) => updateGachaCfg({ showGraveyardScene: e.target.checked })}
                    />
                    <span>เล่นอนิเมชั่นฉากสุสานวิญญาณลอยเต็มจอเวลากดสุ่ม</span>
                  </label>

                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={g.showAtmosphere !== false}
                      onChange={(e) => updateGachaCfg({ showAtmosphere: e.target.checked })}
                    />
                    <span>แสดงหมอกลอย · เถ้าปลิว · ลูกไฟรอบตัว</span>
                  </label>

                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={g.showChains !== false}
                      onChange={(e) => updateGachaCfg({ showChains: e.target.checked })}
                    />
                    <span>แสดงโซ่ห้อยจากเพดานห้องหอ</span>
                  </label>

                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(g.allowTrialDraw)}
                      onChange={(e) => updateGachaCfg({ allowTrialDraw: e.target.checked })}
                    />
                    <span>แสดงปุ่ม &ldquo;ลองสุ่มฟรี&rdquo; (ไม่เสียตั๋ว)</span>
                  </label>

                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(g.showDemoBanner)}
                      onChange={(e) => updateGachaCfg({ showDemoBanner: e.target.checked })}
                    />
                    <span>แสดงป้ายแจ้งเตือนมุมซ้ายบน</span>
                  </label>
                </div>

                {g.showDemoBanner && (
                  <div>
                    <label className="block text-xs mb-1" style={{ color: 'var(--text-muted)' }}>
                      ข้อความบนป้ายมุมซ้ายบน
                    </label>
                    <input
                      type="text"
                      value={g.demoBannerText}
                      onChange={(e) => updateGachaCfg({ demoBannerText: e.target.value })}
                      className="xevie-input text-sm"
                    />
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* ข้อความหลักบนหน้าสุ่มกาชา */}
          <section className="xevie-card p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-lg font-medium m-0">
                2. ข้อความหลักบนเวที · ปุ่มกดหลัก · แท็บเมนู
              </h3>
              <button
                type="button"
                onClick={() => setSubTab('copy')}
                className="btn-secondary text-xs px-3.5 min-h-[36px]"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>แก้ไขข้อความย่อย & ป๊อปอัปทุกจุดเพิ่มเติม (ครบ 100%) →</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-3">
                <label className="block text-xs font-medium mb-1">ชื่อเมนูบนแถบเว็บหลัก</label>
                <input
                  type="text"
                  value={g.navLabel}
                  onChange={(e) => updateGachaCfg({ navLabel: e.target.value })}
                  className="xevie-input text-sm"
                />
              </div>
              <div className="md:col-span-3">
                <label className="block text-xs font-medium mb-1">คำเรียกตั๋วมุมขวาบน</label>
                <input
                  type="text"
                  value={g.ticketLabel}
                  onChange={(e) => updateGachaCfg({ ticketLabel: e.target.value })}
                  className="xevie-input text-sm"
                />
              </div>
              <div className="md:col-span-3">
                <label className="block text-xs font-medium mb-1">Eyebrow เหนือหัวข้อ</label>
                <input
                  type="text"
                  value={g.eyebrow}
                  onChange={(e) => updateGachaCfg({ eyebrow: e.target.value })}
                  className="xevie-input text-sm"
                />
              </div>
              <div className="md:col-span-3">
                <label className="block text-xs font-medium mb-1">หัวข้อหลักหน้าตู้สุ่ม</label>
                <input
                  type="text"
                  value={g.heading}
                  onChange={(e) => updateGachaCfg({ heading: e.target.value })}
                  className="xevie-input text-sm"
                />
              </div>

              <div className="md:col-span-12">
                <label className="block text-xs font-medium mb-1">คำโปรยก่อนกดสุ่ม (Idle)</label>
                <input
                  type="text"
                  value={g.leadIdle}
                  onChange={(e) => updateGachaCfg({ leadIdle: e.target.value })}
                  className="xevie-input text-sm"
                />
              </div>
              <div className="md:col-span-6">
                <label className="block text-xs font-medium mb-1">
                  คำโปรยขณะตะเกียงสั่นกำลังสุ่ม
                </label>
                <input
                  type="text"
                  value={g.leadDrawing}
                  onChange={(e) => updateGachaCfg({ leadDrawing: e.target.value })}
                  className="xevie-input text-sm"
                />
              </div>
              <div className="md:col-span-6">
                <label className="block text-xs font-medium mb-1">คำโปรยหลังสุ่มเสร็จแล้ว</label>
                <input
                  type="text"
                  value={g.leadRepeat}
                  onChange={(e) => updateGachaCfg({ leadRepeat: e.target.value })}
                  className="xevie-input text-sm"
                />
              </div>

              <div className="md:col-span-4">
                <label className="block text-xs font-medium mb-1">ข้อความปุ่มสุ่มเดี่ยว</label>
                <input
                  type="text"
                  value={g.pull1Label}
                  onChange={(e) => updateGachaCfg({ pull1Label: e.target.value })}
                  className="xevie-input text-sm"
                />
              </div>
              <div className="md:col-span-4">
                <label className="block text-xs font-medium mb-1">ข้อความปุ่มสุ่มชุด 10</label>
                <input
                  type="text"
                  value={g.pull10Label}
                  onChange={(e) => updateGachaCfg({ pull10Label: e.target.value })}
                  className="xevie-input text-sm"
                />
              </div>
              <div className="md:col-span-4">
                <label className="block text-xs font-medium mb-1">ข้อความปุ่มเติมตั๋วสุ่ม</label>
                <input
                  type="text"
                  value={g.topupButtonLabel}
                  onChange={(e) => updateGachaCfg({ topupButtonLabel: e.target.value })}
                  className="xevie-input text-sm"
                />
              </div>

              <div className="md:col-span-7">
                <label className="block text-xs font-medium mb-1">
                  ข้อความแถบการันตี Pity (ใช้ <code className="text-[var(--gold)]">{'{left}'}</code>{' '}
                  แทนจำนวนครั้งที่เหลือ)
                </label>
                <input
                  type="text"
                  value={g.pityLabelTemplate}
                  onChange={(e) => updateGachaCfg({ pityLabelTemplate: e.target.value })}
                  className="xevie-input text-sm"
                />
              </div>
              <div className="md:col-span-5">
                <label className="block text-xs font-medium mb-1">
                  ข้อความกำกับใต้เส้นชีพจร ECG (เว้นว่าง = ซ่อน)
                </label>
                <input
                  type="text"
                  value={g.stageAgeNotice}
                  onChange={(e) => updateGachaCfg({ stageAgeNotice: e.target.value })}
                  className="xevie-input text-sm"
                />
              </div>

              <div className="md:col-span-4">
                <label className="block text-xs font-medium mb-1">ชื่อแท็บที่ 1 (ของรางวัล)</label>
                <input
                  type="text"
                  value={g.tabRatesLabel}
                  onChange={(e) => updateGachaCfg({ tabRatesLabel: e.target.value })}
                  className="xevie-input text-sm"
                />
              </div>
              <div className="md:col-span-4">
                <label className="block text-xs font-medium mb-1">
                  ชื่อแท็บที่ 2 (คลังรางวัล & ประวัติ)
                </label>
                <input
                  type="text"
                  value={g.tabHistoryLabel}
                  onChange={(e) => updateGachaCfg({ tabHistoryLabel: e.target.value })}
                  className="xevie-input text-sm"
                />
              </div>
              <div className="md:col-span-4">
                <label className="block text-xs font-medium mb-1">ชื่อแท็บที่ 3 (กติกา)</label>
                <input
                  type="text"
                  value={g.tabRulesLabel}
                  onChange={(e) => updateGachaCfg({ tabRulesLabel: e.target.value })}
                  className="xevie-input text-sm"
                />
              </div>

              <div className="md:col-span-12">
                <label className="block text-xs font-medium mb-1">
                  หมายเหตุใต้การ์ดเรทของรางวัล (ใช้{' '}
                  <code className="text-[var(--gold)]">{'{pity}'}</code> แทนรอบการันตี)
                </label>
                <input
                  type="text"
                  value={g.ratesFootnote}
                  onChange={(e) => updateGachaCfg({ ratesFootnote: e.target.value })}
                  className="xevie-input text-sm"
                />
              </div>

              <div className="md:col-span-12">
                <label className="block text-xs font-medium mb-1">
                  ประโยคกระซิบปิดท้ายหน้า (เว้นว่าง = ซ่อน)
                </label>
                <input
                  type="text"
                  value={g.closingWhisper}
                  onChange={(e) => updateGachaCfg({ closingWhisper: e.target.value })}
                  className="xevie-input text-sm"
                />
              </div>
            </div>
          </section>

          {/* กติกาการสุ่ม + กล่องคำเตือน 18+ + ข้อความตอนปิดตู้ */}
          <section className="xevie-card p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-medium m-0">
                  3. รายการกติกาการสุ่ม · กล่องคำเตือน 18+ · ข้อความเมื่อพักตู้
                </h3>
                <p className="text-xs mt-0.5 m-0" style={{ color: 'var(--text-muted)' }}>
                  เพิ่ม ลบ เลื่อนลำดับ หรือแก้ไขข้อความกติกาได้ทีละข้ออย่างอิสระ
                </p>
              </div>
              <button
                type="button"
                onClick={() => updateGachaCfg({ rules: [...g.rules, 'กติกาข้อใหม่'] })}
                className="btn-secondary text-xs px-3.5 min-h-[36px]"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>เพิ่มข้อกติกา</span>
              </button>
            </div>

            <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={g.showAutoPriceRule !== false}
                onChange={(e) => updateGachaCfg({ showAutoPriceRule: e.target.checked })}
              />
              <span>แสดงบรรทัดสรุปราคาตั๋วอัตโนมัติเป็นข้อแรกในแท็บกติกา</span>
            </label>

            <div className="space-y-2.5">
              {g.rules.map((ruleText, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <span className="text-xs font-mono opacity-60 w-6 text-right">{idx + 1}.</span>
                  <input
                    type="text"
                    value={ruleText}
                    onChange={(e) => {
                      const next = [...g.rules];
                      next[idx] = e.target.value;
                      updateGachaCfg({ rules: next });
                    }}
                    className="xevie-input text-sm flex-1"
                  />
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => {
                      const next = [...g.rules];
                      [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                      updateGachaCfg({ rules: next });
                    }}
                    className="btn-icon !w-9 !h-9"
                    title="เลื่อนขึ้น"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === g.rules.length - 1}
                    onClick={() => {
                      const next = [...g.rules];
                      [next[idx + 1], next[idx]] = [next[idx], next[idx + 1]];
                      updateGachaCfg({ rules: next });
                    }}
                    className="btn-icon !w-9 !h-9"
                    title="เลื่อนลง"
                  >
                    <ArrowDown className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateGachaCfg({ rules: g.rules.filter((_, i) => i !== idx) })
                    }
                    className="btn-icon !w-9 !h-9 text-rose-300"
                    title="ลบข้อนี้"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-white/10">
              <div className="space-y-3">
                <label className="inline-flex items-center gap-2 text-sm font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={g.showWarningBox !== false}
                    onChange={(e) => updateGachaCfg({ showWarningBox: e.target.checked })}
                  />
                  <span>แสดงกล่องกรอบปะคำเตือน 18+ ด้านขวาของกติกา</span>
                </label>
                {g.showWarningBox !== false && (
                  <>
                    <div>
                      <label className="block text-xs mb-1">หัวข้อกล่องคำเตือน</label>
                      <input
                        type="text"
                        value={g.warningTitle}
                        onChange={(e) => updateGachaCfg({ warningTitle: e.target.value })}
                        className="xevie-input text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs mb-1">เนื้อหาในกล่องคำเตือน</label>
                      <textarea
                        rows={2}
                        value={g.warningBody}
                        onChange={(e) => updateGachaCfg({ warningBody: e.target.value })}
                        className="xevie-input text-sm py-2"
                      />
                    </div>
                  </>
                )}
              </div>

              <div className="space-y-3">
                <div className="text-sm font-medium" style={{ color: 'var(--gold)' }}>
                  ข้อความเมื่อปิดพักตู้สุ่มชั่วคราว
                </div>
                <div>
                  <label className="block text-xs mb-1">หัวข้อหน้าพักให้บริการ</label>
                  <input
                    type="text"
                    value={g.closedTitle}
                    onChange={(e) => updateGachaCfg({ closedTitle: e.target.value })}
                    className="xevie-input text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs mb-1">คำอธิบายหน้าพักให้บริการ</label>
                  <textarea
                    rows={2}
                    value={g.closedDescription}
                    onChange={(e) => updateGachaCfg({ closedDescription: e.target.value })}
                    className="xevie-input text-sm py-2"
                  />
                </div>
              </div>
            </div>
          </section>

          <button type="submit" disabled={savingCfg} className="btn-primary">
            <Save className="w-4 h-4" />
            <span>{savingCfg ? 'กำลังบันทึก...' : 'บันทึกฉาก ข้อความ และกติกาทั้งหมด'}</span>
          </button>
        </form>
      )}

      {/* ==================== 1B. ข้อความทั้งหมดบนหน้ากาชา (ครบ 100% ค้นหาได้) ==================== */}
      {subTab === 'copy' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            saveConfigPatch(cfg, 'บันทึกข้อความทั้งหมดบนหน้าสุ่มกาชาเรียบร้อยแล้ว!');
          }}
          className="space-y-6"
        >
          <section className="xevie-card p-6 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h3 className="text-lg font-medium m-0 flex items-center gap-2">
                  <FileText className="w-5 h-5 text-[var(--gold)]" />
                  <span>แก้ไขข้อความทุกบรรทัดบนหน้าสุ่มกาชา (ครบ 100%)</span>
                </h3>
                <p className="text-xs mt-1 m-0 leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                  ครอบคลุมทุกปุ่ม ป้ายกำกับ หน้าต่างผลลัพธ์ การ์ดของรางวัล แท็บคลังรางวัล และหน้าต่างป๊อปอัป
                  (ล็อกอิน / เติมตั๋ว / แจ้งจัดส่ง) พิมพ์ค้นหาคำที่เห็นบนหน้าเว็บเพื่อกระโดดไปแก้ได้ทันที
                </p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  const ok = await confirm({
                    title: 'คืนค่าข้อความย่อยเริ่มต้น',
                    message:
                      'ต้องการรีเซ็ตข้อความปุ่มย่อยและข้อความในหน้าต่างป๊อปอัปทั้งหมดกลับเป็นค่าเริ่มต้นใช่หรือไม่?',
                    confirmText: 'คืนค่าข้อความเริ่มต้น',
                  });
                  if (!ok) return;
                  updateGachaCfg({ copy: structuredClone(DEFAULT_GACHA_COPY) });
                }}
                className="btn-ghost text-xs px-3.5 min-h-[36px]"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>คืนค่าข้อความย่อยเริ่มต้น</span>
              </button>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 opacity-60 pointer-events-none" />
              <input
                type="search"
                value={copyQuery}
                onChange={(e) => setCopyQuery(e.target.value)}
                placeholder="ค้นหาข้อความที่ต้องการแก้ เช่น ลองสุ่มฟรี, ดาวน์โหลด, เติมตั๋ว, แจ้งที่อยู่..."
                className="xevie-input text-sm pl-10"
              />
            </div>
          </section>

          {/* หมวด 0: ข้อความหลักบนเวที + แท็บ + หัวข้อผลลัพธ์ */}
          {(() => {
            const q = copyQuery.trim().toLowerCase();
            const cp = { ...DEFAULT_GACHA_COPY, ...(g.copy || {}) };

            const coreFields: Array<{
              id: string;
              label: string;
              hint?: string;
              value: string;
              multiline?: boolean;
              onChange: (val: string) => void;
            }> = [
              {
                id: 'navLabel',
                label: 'ชื่อเมนูสุ่มกาชาบนแถบเมนูหลัก & ปุ่มด่วน',
                value: g.navLabel,
                onChange: (v) => updateGachaCfg({ navLabel: v }),
              },
              {
                id: 'ticketLabel',
                label: 'คำเรียกตั๋วมุมขวาบน',
                value: g.ticketLabel,
                onChange: (v) => updateGachaCfg({ ticketLabel: v }),
              },
              {
                id: 'eyebrow',
                label: 'Eyebrow ภาษาอังกฤษเหนือหัวข้อหลัก',
                value: g.eyebrow,
                onChange: (v) => updateGachaCfg({ eyebrow: v }),
              },
              {
                id: 'heading',
                label: 'หัวข้อหลักหน้าตู้สุ่มกาชา',
                value: g.heading,
                onChange: (v) => updateGachaCfg({ heading: v }),
              },
              {
                id: 'leadIdle',
                label: 'คำโปรยก่อนกดสุ่ม (Idle)',
                value: g.leadIdle,
                onChange: (v) => updateGachaCfg({ leadIdle: v }),
              },
              {
                id: 'leadDrawing',
                label: 'คำโปรยขณะกำลังหมุนสุ่ม',
                value: g.leadDrawing,
                onChange: (v) => updateGachaCfg({ leadDrawing: v }),
              },
              {
                id: 'leadRepeat',
                label: 'คำโปรยหลังจากสุ่มเสร็จแล้ว',
                value: g.leadRepeat,
                onChange: (v) => updateGachaCfg({ leadRepeat: v }),
              },
              {
                id: 'pull1Label',
                label: 'ข้อความหลักบนปุ่มสุ่มเดี่ยว ×1',
                value: g.pull1Label,
                onChange: (v) => updateGachaCfg({ pull1Label: v }),
              },
              {
                id: 'pull10Label',
                label: 'ข้อความหลักบนปุ่มสุ่มชุด ×10',
                value: g.pull10Label,
                onChange: (v) => updateGachaCfg({ pull10Label: v }),
              },
              {
                id: 'topupButtonLabel',
                label: 'ข้อความบนปุ่มเติมตั๋วสุ่ม',
                value: g.topupButtonLabel,
                onChange: (v) => updateGachaCfg({ topupButtonLabel: v }),
              },
              {
                id: 'pityLabelTemplate',
                label: 'ข้อความแถบการันตี Pity',
                hint: 'ใช้ {left} แทนจำนวนครั้งที่เหลือถึงการันตี',
                value: g.pityLabelTemplate,
                onChange: (v) => updateGachaCfg({ pityLabelTemplate: v }),
              },
              {
                id: 'stageAgeNotice',
                label: 'ข้อความกำกับใต้เส้นชีพจร ECG (เว้นว่าง = ซ่อน)',
                value: g.stageAgeNotice,
                onChange: (v) => updateGachaCfg({ stageAgeNotice: v }),
              },
              {
                id: 'demoBannerText',
                label: 'ข้อความป้ายแจ้งเตือนมุมซ้ายบน (เมื่อเปิดแสดงป้าย)',
                value: g.demoBannerText,
                onChange: (v) => updateGachaCfg({ demoBannerText: v }),
              },
              {
                id: 'tabRatesLabel',
                label: 'ชื่อแท็บที่ 1 (ของรางวัล)',
                value: g.tabRatesLabel,
                onChange: (v) => updateGachaCfg({ tabRatesLabel: v }),
              },
              {
                id: 'tabHistoryLabel',
                label: 'ชื่อแท็บที่ 2 (คลังรางวัล & ประวัติ)',
                value: g.tabHistoryLabel,
                onChange: (v) => updateGachaCfg({ tabHistoryLabel: v }),
              },
              {
                id: 'tabRulesLabel',
                label: 'ชื่อแท็บที่ 3 (กติกา)',
                value: g.tabRulesLabel,
                onChange: (v) => updateGachaCfg({ tabRulesLabel: v }),
              },
              {
                id: 'ratesFootnote',
                label: 'หมายเหตุใต้การ์ดเรทของรางวัล',
                hint: 'ใช้ {pity} แทนรอบการันตี',
                value: g.ratesFootnote,
                onChange: (v) => updateGachaCfg({ ratesFootnote: v }),
              },
              {
                id: 'closingWhisper',
                label: 'ประโยคกระซิบปิดท้ายหน้า (เว้นว่าง = ซ่อน)',
                value: g.closingWhisper,
                onChange: (v) => updateGachaCfg({ closingWhisper: v }),
              },
              {
                id: 'resultEyebrowSingle',
                label: 'Eyebrow หน้าผลลัพธ์เมื่อสุ่มเดี่ยว ×1',
                value: g.resultEyebrowSingle,
                onChange: (v) => updateGachaCfg({ resultEyebrowSingle: v }),
              },
              {
                id: 'resultEyebrowMulti',
                label: 'Eyebrow หน้าผลลัพธ์เมื่อสุ่มชุด ×10',
                hint: 'ใช้ {count} แทนจำนวนชิ้น',
                value: g.resultEyebrowMulti,
                onChange: (v) => updateGachaCfg({ resultEyebrowMulti: v }),
              },
              {
                id: 'warningTitle',
                label: 'หัวข้อกล่องคำเตือน 18+ ในแท็บกติกา',
                value: g.warningTitle,
                onChange: (v) => updateGachaCfg({ warningTitle: v }),
              },
              {
                id: 'warningBody',
                label: 'เนื้อหากล่องคำเตือน 18+ ในแท็บกติกา',
                value: g.warningBody,
                multiline: true,
                onChange: (v) => updateGachaCfg({ warningBody: v }),
              },
              {
                id: 'closedTitle',
                label: 'หัวข้อหน้าพักตู้สุ่มชั่วคราว',
                value: g.closedTitle,
                onChange: (v) => updateGachaCfg({ closedTitle: v }),
              },
              {
                id: 'closedDescription',
                label: 'คำอธิบายหน้าพักตู้สุ่มชั่วคราว',
                value: g.closedDescription,
                multiline: true,
                onChange: (v) => updateGachaCfg({ closedDescription: v }),
              },
            ];

            const matchedCore = q
              ? coreFields.filter(
                  (f) =>
                    f.label.toLowerCase().includes(q) ||
                    f.value.toLowerCase().includes(q) ||
                    (f.hint && f.hint.toLowerCase().includes(q))
                )
              : coreFields;

            return (
              <>
                {matchedCore.length > 0 && (
                  <section className="xevie-card p-6 space-y-4">
                    <div>
                      <h4 className="text-base font-medium m-0" style={{ color: 'var(--gold)' }}>
                        0. ข้อความหลักบนเวที · ปุ่มสุ่มหลัก · ชื่อแท็บ · กล่องคำเตือน
                      </h4>
                      <p className="text-xs mt-0.5 m-0" style={{ color: 'var(--text-muted)' }}>
                        หัวข้อ คำโปรย ปุ่มหลัก แถบ Pity และข้อความหน้าผลลัพธ์หลัก
                      </p>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {matchedCore.map((f) => (
                        <div key={f.id} className={f.multiline ? 'md:col-span-2' : ''}>
                          <label className="block text-xs font-medium mb-1">
                            {f.label}
                            {f.hint && (
                              <span className="ml-1.5 font-normal text-[var(--gold)]">
                                ({f.hint})
                              </span>
                            )}
                          </label>
                          {f.multiline ? (
                            <textarea
                              rows={2}
                              value={f.value}
                              onChange={(e) => f.onChange(e.target.value)}
                              className="xevie-input text-sm py-2"
                            />
                          ) : (
                            <input
                              type="text"
                              value={f.value}
                              onChange={(e) => f.onChange(e.target.value)}
                              className="xevie-input text-sm"
                            />
                          )}
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                {GACHA_COPY_GROUPS.map((group) => {
                  const matchedFields = q
                    ? group.fields.filter((f) => {
                        const val = String(cp[f.key] ?? '');
                        return (
                          f.label.toLowerCase().includes(q) ||
                          val.toLowerCase().includes(q) ||
                          (f.hint && f.hint.toLowerCase().includes(q))
                        );
                      })
                    : group.fields;

                  if (matchedFields.length === 0) return null;

                  return (
                    <section key={group.title} className="xevie-card p-6 space-y-4">
                      <div>
                        <h4 className="text-base font-medium m-0" style={{ color: 'var(--gold)' }}>
                          {group.title}
                        </h4>
                        <p className="text-xs mt-0.5 m-0" style={{ color: 'var(--text-muted)' }}>
                          {group.subtitle}
                        </p>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {matchedFields.map((f) => (
                          <div key={f.key} className={f.multiline ? 'md:col-span-2' : ''}>
                            <label className="block text-xs font-medium mb-1">
                              {f.label}
                              {f.hint && (
                                <span className="ml-1.5 font-normal text-[var(--gold)]">
                                  ({f.hint})
                                </span>
                              )}
                            </label>
                            {f.multiline ? (
                              <textarea
                                rows={2}
                                value={cp[f.key]}
                                onChange={(e) => updateGachaCopy({ [f.key]: e.target.value })}
                                className="xevie-input text-sm py-2"
                              />
                            ) : (
                              <input
                                type="text"
                                value={cp[f.key]}
                                onChange={(e) => updateGachaCopy({ [f.key]: e.target.value })}
                                className="xevie-input text-sm"
                              />
                            )}
                          </div>
                        ))}
                      </div>
                    </section>
                  );
                })}
              </>
            );
          })()}

          <div className="sticky bottom-4 z-20 flex justify-end">
            <button type="submit" disabled={savingCfg} className="btn-primary shadow-xl">
              <Save className="w-4 h-4" />
              <span>
                {savingCfg ? 'กำลังบันทึก...' : 'บันทึกข้อความทั้งหมดบนหน้ากาชา'}
              </span>
            </button>
          </div>
        </form>
      )}

      {/* ==================== 2. เรท · สีระดับ · ข้อความเปิดผลลัพธ์ · ราคา & แพ็กตั๋ว ==================== */}
      {subTab === 'rates' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            saveConfigPatch(cfg);
          }}
          className="space-y-6"
        >
          {/* ราคา การันตี Pity จำนวนตั๋ว และค่าส่ง */}
          <section className="xevie-card p-6 space-y-4">
            <h3 className="text-lg font-medium m-0">
              ราคาสุ่ม · จำนวนตั๋วชุดใหญ่ · การันตี Pity · ค่าจัดส่งรางวัล
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              <div>
                <label className="block text-xs font-medium mb-1">ราคาสุ่ม ×1 (บาท)</label>
                <input
                  type="number"
                  min={0}
                  value={g.singlePrice}
                  onChange={(e) => updateGachaCfg({ singlePrice: Number(e.target.value) || 0 })}
                  className="xevie-input text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">ราคาชุดสุ่ม ×10 (บาท)</label>
                <input
                  type="number"
                  min={0}
                  value={g.tenPrice}
                  onChange={(e) => updateGachaCfg({ tenPrice: Number(e.target.value) || 0 })}
                  className="xevie-input text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">
                  ตั๋วที่ใช้เมื่อกดสุ่ม ×10
                </label>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={g.tenTicketCost}
                  onChange={(e) =>
                    updateGachaCfg({ tenTicketCost: Math.max(1, Number(e.target.value) || 10) })
                  }
                  className="xevie-input text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">
                  การันตี R+ ทุกกี่ครั้ง (Pity)
                </label>
                <input
                  type="number"
                  min={1}
                  max={200}
                  value={g.pityThreshold}
                  onChange={(e) =>
                    updateGachaCfg({ pityThreshold: Math.max(1, Number(e.target.value) || 10) })
                  }
                  className="xevie-input text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">
                  ค่าจัดส่งเมื่อเคลมแยก (0 = ฟรี)
                </label>
                <input
                  type="number"
                  min={0}
                  value={g.claimShippingFee}
                  onChange={(e) =>
                    updateGachaCfg({ claimShippingFee: Math.max(0, Number(e.target.value) || 0) })
                  }
                  className="xevie-input text-sm"
                />
              </div>
            </div>
          </section>

          {/* ระดับความแรร์ สีประจำระดับ เรทออก และข้อความตอนเปิดการ์ดผลลัพธ์ */}
          <section className="xevie-card p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-lg font-medium m-0">
                ระดับความแรร์ · สีเหรียญ · เรทออก (%) · ข้อความตอนเปิดผลลัพธ์
              </h3>
              <span
                className="text-xs font-mono px-3 py-1 rounded-full border"
                style={{
                  borderColor: rateTotal === 100 ? 'var(--success-border)' : 'var(--gold)',
                  color: rateTotal === 100 ? 'var(--success-text)' : 'var(--gold)',
                }}
              >
                ผลรวมเรทปัจจุบัน: {rateTotal}% (แนะนำให้รวมได้ 100%)
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-2">
              <div>
                <label className="block text-xs font-medium mb-1">
                  Eyebrow ผลลัพธ์เมื่อสุ่ม ×1
                </label>
                <input
                  type="text"
                  value={g.resultEyebrowSingle}
                  onChange={(e) => updateGachaCfg({ resultEyebrowSingle: e.target.value })}
                  className="xevie-input text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">
                  Eyebrow ผลลัพธ์เมื่อสุ่ม ×10
                </label>
                <input
                  type="text"
                  value={g.resultEyebrowMulti}
                  onChange={(e) => updateGachaCfg({ resultEyebrowMulti: e.target.value })}
                  className="xevie-input text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {(['ssr', 'r', 'n'] as GachaTier[]).map((tk) => {
                const tData = g.tiers[tk];
                return (
                  <div
                    key={tk}
                    className="p-4 rounded-2xl border bg-[#10061a] space-y-3"
                    style={{ borderColor: `${tData.color}66` }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="font-serif italic font-bold text-lg"
                        style={{ color: tData.color }}
                      >
                        ระดับ {tData.label}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="color"
                          value={tData.color}
                          onChange={(e) =>
                            updateGachaCfg({
                              tiers: {
                                ...g.tiers,
                                [tk]: { ...tData, color: e.target.value },
                              },
                            })
                          }
                          className="w-8 h-8 rounded cursor-pointer bg-transparent border-0"
                          title="เลือกสีประจำระดับ"
                        />
                        <input
                          type="text"
                          value={tData.color}
                          onChange={(e) =>
                            updateGachaCfg({
                              tiers: {
                                ...g.tiers,
                                [tk]: { ...tData, color: e.target.value },
                              },
                            })
                          }
                          className="xevie-input text-xs font-mono !w-24 !min-h-[34px] !py-1"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-5 gap-2">
                      <div className="col-span-2">
                        <label className="block text-xs mb-1">ตัวย่อเหรียญ</label>
                        <input
                          type="text"
                          value={tData.label}
                          onChange={(e) =>
                            updateGachaCfg({
                              tiers: {
                                ...g.tiers,
                                [tk]: { ...tData, label: e.target.value },
                              },
                            })
                          }
                          className="xevie-input text-sm"
                        />
                      </div>
                      <div className="col-span-3">
                        <label className="block text-xs mb-1">อัตราการออก (%)</label>
                        <input
                          type="number"
                          step="0.01"
                          min={0}
                          max={100}
                          value={tData.rate}
                          onChange={(e) =>
                            updateGachaCfg({
                              tiers: {
                                ...g.tiers,
                                [tk]: { ...tData, rate: Number(e.target.value) || 0 },
                              },
                            })
                          }
                          className="xevie-input text-sm"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs mb-1">ชื่อเรียกระดับ</label>
                      <input
                        type="text"
                        value={tData.name}
                        onChange={(e) =>
                          updateGachaCfg({
                            tiers: {
                              ...g.tiers,
                              [tk]: { ...tData, name: e.target.value },
                            },
                          })
                        }
                        className="xevie-input text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs mb-1">
                        หัวข้อใหญ่ตอนสุ่มได้ระดับนี้สูงสุด
                      </label>
                      <input
                        type="text"
                        value={tData.resultTitle}
                        onChange={(e) =>
                          updateGachaCfg({
                            tiers: {
                              ...g.tiers,
                              [tk]: { ...tData, resultTitle: e.target.value },
                            },
                          })
                        }
                        className="xevie-input text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs mb-1">คำบรรยายรองตอนแสดงผลลัพธ์</label>
                      <input
                        type="text"
                        value={tData.resultSubtitle}
                        onChange={(e) =>
                          updateGachaCfg({
                            tiers: {
                              ...g.tiers,
                              [tk]: { ...tData, resultSubtitle: e.target.value },
                            },
                          })
                        }
                        className="xevie-input text-sm"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* แพ็กตั๋วสุ่มสำหรับหน้าโอนเงินแนบสลิป */}
          <section className="xevie-card p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-lg font-medium m-0">แพ็กตั๋วสุ่มในหน้าเติมตั๋ว</h3>
              <button
                type="button"
                onClick={() => {
                  const nextPack: GachaTicketPackConfig = {
                    id: `pack-${Date.now().toString(36)}`,
                    label: `แพ็กตั๋วสุ่ม ×5 ดวง`,
                    tickets: 5,
                    price: g.singlePrice * 5,
                  };
                  updateGachaCfg({ packs: [...g.packs, nextPack] });
                }}
                className="btn-secondary text-xs px-3.5 min-h-[36px]"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>เพิ่มแพ็กตั๋ว</span>
              </button>
            </div>

            <div className="space-y-3">
              {g.packs.map((pk, idx) => (
                <div
                  key={pk.id}
                  className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end p-3.5 rounded-2xl border border-white/10 bg-[#10061a]"
                >
                  <div className="sm:col-span-5">
                    <label className="block text-xs mb-1">ชื่อแพ็ก</label>
                    <input
                      type="text"
                      value={pk.label}
                      onChange={(e) => {
                        const next = [...g.packs];
                        next[idx] = { ...pk, label: e.target.value };
                        updateGachaCfg({ packs: next });
                      }}
                      className="xevie-input text-sm"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs mb-1">จำนวนตั๋ว</label>
                    <input
                      type="number"
                      min={1}
                      value={pk.tickets}
                      onChange={(e) => {
                        const next = [...g.packs];
                        next[idx] = { ...pk, tickets: Math.max(1, Number(e.target.value) || 1) };
                        updateGachaCfg({ packs: next });
                      }}
                      className="xevie-input text-sm"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs mb-1">ราคา (บาท)</label>
                    <input
                      type="number"
                      min={0}
                      value={pk.price}
                      onChange={(e) => {
                        const next = [...g.packs];
                        next[idx] = { ...pk, price: Math.max(0, Number(e.target.value) || 0) };
                        updateGachaCfg({ packs: next });
                      }}
                      className="xevie-input text-sm"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs mb-1">ป้ายกำกับ</label>
                    <input
                      type="text"
                      value={pk.badge || ''}
                      onChange={(e) => {
                        const next = [...g.packs];
                        next[idx] = { ...pk, badge: e.target.value || undefined };
                        updateGachaCfg({ packs: next });
                      }}
                      placeholder="เช่น คุ้มค่า"
                      className="xevie-input text-sm"
                    />
                  </div>
                  <div className="sm:col-span-1 flex justify-end">
                    {g.packs.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          updateGachaCfg({ packs: g.packs.filter((_, i) => i !== idx) })
                        }
                        className="btn-icon !w-10 !h-10 text-rose-300"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>

          <button type="submit" disabled={savingCfg} className="btn-primary">
            <Save className="w-4 h-4" />
            <span>{savingCfg ? 'กำลังบันทึก...' : 'บันทึกเรท สี ราคา และแพ็กตั๋วทั้งหมด'}</span>
          </button>
        </form>
      )}

      {/* ==================== 3. จัดการของรางวัลในตู้สุ่ม ==================== */}
      {subTab === 'prizes' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-sm" style={{ color: 'var(--text-muted)' }}>
              เพิ่ม ลบ จัดลำดับ เปิด/ปิดใช้งานรายชิ้น และแนบรูปหรือไฟล์ดิจิทัลสำหรับดาวน์โหลดได้ครบ
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleRestoreDefaults}
                className="btn-ghost text-xs px-3.5 min-h-[40px]"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>เติมของรางวัลตัวอย่าง</span>
              </button>
              <button
                type="button"
                onClick={() => setEditingPrize({ ...EMPTY_PRIZE_FORM })}
                className="btn-primary text-xs sm:text-sm px-4 min-h-[40px]"
              >
                <Plus className="w-4 h-4" />
                <span>เพิ่มของรางวัลใหม่</span>
              </button>
            </div>
          </div>

          {editingPrize && (
            <form
              onSubmit={handleSavePrize}
              className="xevie-card p-6 space-y-4 border-2"
              style={{ borderColor: 'var(--gold)' }}
            >
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-medium m-0">
                  {editingPrize.id ? 'แก้ไขของรางวัล' : 'เพิ่มของรางวัลใหม่'}
                </h3>
                <button
                  type="button"
                  onClick={() => setEditingPrize(null)}
                  className="btn-icon !w-9 !h-9"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                <div className="md:col-span-3">
                  <label className="block text-xs font-medium mb-1">ระดับความแรร์ (Tier)</label>
                  <select
                    value={editingPrize.tier}
                    onChange={(e) =>
                      setEditingPrize({ ...editingPrize, tier: e.target.value as GachaTier })
                    }
                    className="xevie-input text-sm"
                  >
                    <option value="ssr">
                      {g.tiers.ssr.label} — {g.tiers.ssr.name}
                    </option>
                    <option value="r">
                      {g.tiers.r.label} — {g.tiers.r.name}
                    </option>
                    <option value="n">
                      {g.tiers.n.label} — {g.tiers.n.name}
                    </option>
                  </select>
                </div>

                <div className="md:col-span-5">
                  <label className="block text-xs font-medium mb-1">ชื่อของรางวัล</label>
                  <input
                    type="text"
                    required
                    value={editingPrize.name}
                    onChange={(e) => setEditingPrize({ ...editingPrize, name: e.target.value })}
                    placeholder="เช่น สแตนดี้เซวี่ [รุ่นลิมิเต็ด]"
                    className="xevie-input text-sm"
                  />
                </div>

                <div className="md:col-span-4">
                  <label className="block text-xs font-medium mb-1">รูปแบบการรับรางวัล</label>
                  <select
                    value={editingPrize.reward_type}
                    onChange={(e) =>
                      setEditingPrize({
                        ...editingPrize,
                        reward_type: e.target.value as GachaRewardType,
                      })
                    }
                    className="xevie-input text-sm"
                  >
                    <option value="physical">จัดส่งพัสดุจริง (Physical)</option>
                    <option value="digital">ดาวน์โหลดไฟล์ดิจิทัล (Digital)</option>
                  </select>
                </div>

                <div className="md:col-span-12">
                  <label className="block text-xs font-medium mb-1">คำอธิบายสั้นๆ (ไม่บังคับ)</label>
                  <input
                    type="text"
                    value={editingPrize.description}
                    onChange={(e) =>
                      setEditingPrize({ ...editingPrize, description: e.target.value })
                    }
                    placeholder="รายละเอียดของรางวัล"
                    className="xevie-input text-sm"
                  />
                </div>

                <div className="md:col-span-12 space-y-2">
                  <label className="block text-xs font-medium">
                    รูปภาพปกของรางวัล (เว้นว่างไว้จะแสดงกรอบดาวทองตามต้นแบบ)
                  </label>
                  <div className="flex flex-wrap items-center gap-3">
                    {editingPrize.image_url && (
                      <img
                        src={editingPrize.image_url}
                        alt=""
                        className="w-14 h-14 rounded-xl object-cover border border-white/15 shrink-0"
                      />
                    )}
                    <input
                      type="text"
                      value={editingPrize.image_url}
                      onChange={(e) =>
                        setEditingPrize({ ...editingPrize, image_url: e.target.value })
                      }
                      placeholder="/art/... หรืออัปโหลดรูปใหม่"
                      className="xevie-input text-xs flex-1 min-w-[200px]"
                    />
                    <label className="btn-secondary text-xs px-3.5 min-h-[42px] cursor-pointer shrink-0">
                      {uploadingAsset === 'prize-img' ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Upload className="w-4 h-4" />
                      )}
                      <span>อัปโหลดรูป</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="sr-only"
                        onChange={(e) =>
                          handleUploadMedia('prize-img', e, (url) =>
                            setEditingPrize((prev) => (prev ? { ...prev, image_url: url } : null))
                          )
                        }
                      />
                    </label>
                    {editingPrize.image_url && (
                      <button
                        type="button"
                        onClick={() => setEditingPrize({ ...editingPrize, image_url: '' })}
                        className="btn-ghost text-xs px-3 min-h-[42px]"
                      >
                        ล้างรูป
                      </button>
                    )}
                  </div>

                  {/* ปุ่มลัดเลือกภาพจากคลังเว็บ */}
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {PRESET_PRIZE_ART.map((art) => (
                      <button
                        key={art.url}
                        type="button"
                        onClick={() => setEditingPrize({ ...editingPrize, image_url: art.url })}
                        className="px-2.5 py-1 rounded-lg border border-white/10 hover:border-pink-400/50 bg-white/5 text-[11px] cursor-pointer"
                      >
                        {art.label}
                      </button>
                    ))}
                  </div>
                </div>

                {editingPrize.reward_type === 'digital' && (
                  <div className="md:col-span-12 space-y-2 p-3.5 rounded-2xl border border-white/10 bg-[#10061a]">
                    <label className="block text-xs font-medium text-[var(--blue)]">
                      ไฟล์ดิจิทัลสำหรับผู้โชคดีกดดาวน์โหลด (PNG, JPG, WebP, ZIP, PDF สูงสุด 25 MB)
                    </label>
                    <div className="flex flex-wrap items-center gap-3">
                      <label className="btn-secondary text-xs px-3.5 min-h-[40px] cursor-pointer">
                        {uploadingAsset === 'digital-file' ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Download className="w-4 h-4" />
                        )}
                        <span>อัปโหลดไฟล์ของรางวัล</span>
                        <input
                          type="file"
                          accept=".png,.jpg,.jpeg,.webp,.zip,.pdf"
                          className="sr-only"
                          onChange={handleUploadDigitalFile}
                        />
                      </label>
                      <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                        {editingPrize.digital_file_key
                          ? `✓ แนบไฟล์แล้ว: ${editingPrize.digital_filename || editingPrize.digital_file_key}`
                          : 'ยังไม่ได้แนบไฟล์ดิจิทัลตัวจริง'}
                      </span>
                      {editingPrize.digital_file_key && (
                        <button
                          type="button"
                          onClick={() =>
                            setEditingPrize({
                              ...editingPrize,
                              digital_file_key: null,
                              digital_filename: null,
                            })
                          }
                          className="text-xs text-rose-300 underline cursor-pointer"
                        >
                          นำไฟล์ออก
                        </button>
                      )}
                    </div>
                  </div>
                )}

                <div className="md:col-span-4">
                  <label className="block text-xs font-medium mb-1">
                    น้ำหนักโอกาสออกในระดับเดียวกัน (Weight)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={10000}
                    value={editingPrize.weight}
                    onChange={(e) => setEditingPrize({ ...editingPrize, weight: e.target.value })}
                    className="xevie-input text-sm"
                  />
                </div>

                <div className="md:col-span-4">
                  <label className="block text-xs font-medium mb-1">
                    สต็อกคงเหลือ (เว้นว่าง = ไม่จำกัดจำนวน)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={editingPrize.stock}
                    onChange={(e) => setEditingPrize({ ...editingPrize, stock: e.target.value })}
                    placeholder="ไม่จำกัด"
                    className="xevie-input text-sm"
                  />
                </div>

                <div className="md:col-span-4">
                  <label className="block text-xs font-medium mb-1">ลำดับการแสดงผล</label>
                  <input
                    type="number"
                    value={editingPrize.sort_order}
                    onChange={(e) =>
                      setEditingPrize({ ...editingPrize, sort_order: e.target.value })
                    }
                    className="xevie-input text-sm"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-white/10">
                <div className="flex flex-wrap gap-5 text-sm">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingPrize.is_active}
                      onChange={(e) =>
                        setEditingPrize({ ...editingPrize, is_active: e.target.checked })
                      }
                    />
                    <span>เปิดให้สุ่มออกได้</span>
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingPrize.is_demo}
                      onChange={(e) =>
                        setEditingPrize({ ...editingPrize, is_demo: e.target.checked })
                      }
                    />
                    <span>ติดป้ายข้อมูลตัวอย่าง</span>
                  </label>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingPrize(null)}
                    className="btn-ghost text-sm px-4"
                  >
                    ยกเลิก
                  </button>
                  <button type="submit" disabled={savingPrize} className="btn-primary text-sm px-5">
                    <Save className="w-4 h-4" />
                    <span>{savingPrize ? 'กำลังบันทึก...' : 'บันทึกของรางวัล'}</span>
                  </button>
                </div>
              </div>
            </form>
          )}

          {(['ssr', 'r', 'n'] as GachaTier[]).map((tierKey) => {
            const tierItems = prizes.filter((p) => p.tier === tierKey);
            const tierMeta = g.tiers[tierKey];
            return (
              <section key={tierKey} className="xevie-card p-5 sm:p-6 space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <span
                      className="w-10 h-10 rounded-full inline-flex items-center justify-center border font-serif italic font-bold text-base"
                      style={{
                        color: tierMeta.color,
                        borderColor: tierMeta.color,
                      }}
                    >
                      {tierMeta.label}
                    </span>
                    <div>
                      <h3 className="m-0 text-base font-medium">{tierMeta.name}</h3>
                      <p className="m-0 text-xs" style={{ color: 'var(--text-muted)' }}>
                        เรทระดับนี้: {tierMeta.rate}% · มี {tierItems.length} รายการ
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setEditingPrize({ ...EMPTY_PRIZE_FORM, tier: tierKey })}
                    className="btn-ghost text-xs px-3 min-h-[34px]"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>เพิ่มใน {tierMeta.label}</span>
                  </button>
                </div>

                {tierItems.length === 0 ? (
                  <p className="text-xs py-3" style={{ color: 'var(--text-muted)' }}>
                    ยังไม่มีของรางวัลในระดับนี้
                  </p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {tierItems.map((p, idxInTier) => (
                      <div
                        key={p.id}
                        className={`p-3.5 rounded-2xl border bg-[#10061a] flex items-center gap-3 ${
                          p.is_active ? 'border-[var(--border)]' : 'border-white/10 opacity-55'
                        }`}
                      >
                        <div className="w-14 h-14 rounded-xl bg-[#1a1026] border border-white/10 overflow-hidden flex items-center justify-center shrink-0">
                          {p.image_url ? (
                            <img src={p.image_url} alt="" className="w-full h-full object-cover" />
                          ) : (
                            <Gift className="w-5 h-5 opacity-40" />
                          )}
                        </div>

                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="font-medium text-sm truncate">{p.name}</div>
                          <div
                            className="flex flex-wrap items-center gap-2 text-xs"
                            style={{ color: 'var(--text-muted)' }}
                          >
                            <span className="inline-flex items-center gap-1">
                              {p.reward_type === 'digital' ? (
                                <>
                                  <Download className="w-3 h-3 text-[var(--blue)]" />
                                  <span className="text-[var(--blue)]">
                                    ดิจิทัล {p.has_digital_file ? '(มีไฟล์)' : '(รอไฟล์)'}
                                  </span>
                                </>
                              ) : (
                                <>
                                  <Package className="w-3 h-3 text-[var(--pink-soft)]" />
                                  <span>จัดส่งจริง</span>
                                </>
                              )}
                            </span>
                            <span>· W:{p.weight}</span>
                            <span>
                              · {p.stock === null ? 'ไม่จำกัด' : `เหลือ ${p.stock}`}
                            </span>
                          </div>
                          <label className="inline-flex items-center gap-1.5 text-[11px] cursor-pointer">
                            <input
                              type="checkbox"
                              checked={p.is_active}
                              onChange={() => handleQuickTogglePrizeActive(p)}
                            />
                            <span>{p.is_active ? 'เปิดสุ่มอยู่' : 'ปิดซ่อนอยู่'}</span>
                          </label>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            disabled={idxInTier === 0}
                            onClick={() => handleMovePrizeInTier(tierKey, idxInTier, -1)}
                            aria-label="เลื่อนขึ้น"
                            className="btn-icon !w-8 !h-8"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idxInTier === tierItems.length - 1}
                            onClick={() => handleMovePrizeInTier(tierKey, idxInTier, 1)}
                            aria-label="เลื่อนลง"
                            className="btn-icon !w-8 !h-8"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditPrize(p)}
                            aria-label="แก้ไข"
                            className="btn-icon !w-8 !h-8"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeletePrize(p)}
                            aria-label="ลบ"
                            className="btn-icon !w-8 !h-8 text-rose-300"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}

      {/* ==================== 4. ตรวจสลิปเติมตั๋ว & ประวัติการสุ่ม ==================== */}
      {subTab === 'topups' && (
        <div className="space-y-6">
          <form onSubmit={handleGrantTickets} className="xevie-card p-5 sm:p-6 space-y-3.5">
            <h3 className="text-base font-medium flex items-center gap-2 m-0">
              <Plus className="w-4 h-4 text-[var(--gold)]" />
              <span>เพิ่มหรือหักตั๋วสุ่มให้ลูกค้าโดยตรง (ค้นหาด้วยอีเมลบัญชีลูกค้า)</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
              <div className="sm:col-span-6">
                <label className="block text-xs mb-1" style={{ color: 'var(--text-muted)' }}>
                  อีเมลลูกค้าที่สมัครสมาชิกไว้
                </label>
                <input
                  type="email"
                  required
                  value={grantEmail}
                  onChange={(e) => setGrantEmail(e.target.value)}
                  placeholder="customer@example.com"
                  className="xevie-input text-sm"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="block text-xs mb-1" style={{ color: 'var(--text-muted)' }}>
                  จำนวนตั๋ว (ใส่ติดลบเพื่อหักออก)
                </label>
                <input
                  type="number"
                  required
                  value={grantTickets}
                  onChange={(e) => setGrantTickets(e.target.value)}
                  className="xevie-input text-sm"
                />
              </div>
              <div className="sm:col-span-3">
                <button
                  type="submit"
                  disabled={granting}
                  className="btn-secondary w-full min-h-[44px] text-sm"
                >
                  {granting ? 'กำลังบันทึก...' : 'ปรับจำนวนตั๋ว'}
                </button>
              </div>
            </div>
          </form>

          <section className="xevie-card p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-lg font-medium m-0">รายการคำขอซื้อตั๋วสุ่ม</h3>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    ['pending', 'รอตรวจสลิป'],
                    ['approved', 'อนุมัติแล้ว'],
                    ['rejected', 'ไม่ผ่าน'],
                    ['all', 'ทั้งหมด'],
                  ] as const
                ).map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setTopupFilter(val)}
                    className={
                      topupFilter === val
                        ? 'btn-primary text-xs px-3.5 min-h-[34px]'
                        : 'btn-ghost text-xs px-3.5 min-h-[34px]'
                    }
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {filteredTopups.length === 0 ? (
              <p className="text-sm py-6 text-center" style={{ color: 'var(--text-muted)' }}>
                ไม่มีรายการคำขอเติมตั๋วในหมวดนี้
              </p>
            ) : (
              <div className="space-y-3">
                {filteredTopups.map((t) => (
                  <div
                    key={t.id}
                    className="p-4 rounded-2xl border border-[var(--border)] bg-[#11071c] flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono font-bold text-sm text-[var(--gold)]">
                          {t.topup_code}
                        </span>
                        <span
                          className="text-xs px-2.5 py-0.5 rounded-full border"
                          style={{
                            borderColor:
                              t.status === 'approved'
                                ? 'var(--success-border)'
                                : t.status === 'rejected'
                                  ? 'var(--danger-border)'
                                  : 'var(--gold)',
                            color:
                              t.status === 'approved'
                                ? 'var(--success-text)'
                                : t.status === 'rejected'
                                  ? 'var(--danger-text)'
                                  : 'var(--gold)',
                          }}
                        >
                          {GACHA_TOPUP_STATUS_LABELS[t.status]}
                        </span>
                        <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                          {t.created_at}
                        </span>
                      </div>

                      <div className="text-sm font-medium">
                        {t.pack_label} ·{' '}
                        <span className="text-[var(--pink-soft)]">+{t.tickets_count} ตั๋ว</span> ·{' '}
                        <span className="text-[var(--gold)]">฿{t.amount.toLocaleString()}</span>
                      </div>

                      <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                        ลูกค้า: <strong className="text-[var(--cream)]">{t.customer_name}</strong> (
                        {t.customer_email})
                        {t.customer_note ? ` · หมายเหตุ: ${t.customer_note}` : ''}
                      </div>

                      {t.admin_note && (
                        <div className="text-xs text-rose-300">หมายเหตุแอดมิน: {t.admin_note}</div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {t.has_slip && (
                        <button
                          type="button"
                          onClick={() => setSlipModalId(t.id)}
                          className="btn-ghost text-xs px-3.5 min-h-[38px]"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>ดูสลิป</span>
                        </button>
                      )}

                      {t.status === 'pending' && (
                        <>
                          <button
                            type="button"
                            disabled={processingTopupId === t.id}
                            onClick={() => handleApproveTopup(t)}
                            className="btn-primary text-xs px-4 min-h-[38px]"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>อนุมัติ (+{t.tickets_count})</span>
                          </button>
                          <button
                            type="button"
                            disabled={processingTopupId === t.id}
                            onClick={() => handleRejectTopup(t)}
                            className="btn-ghost text-xs px-3.5 min-h-[38px] text-rose-300 border-rose-400/40"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>ไม่ผ่าน</span>
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="xevie-card p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-lg font-medium m-0 flex items-center gap-2">
                <Clock className="w-4 h-4 text-[var(--blue)]" />
                <span>ประวัติผลการสุ่มจริงล่าสุด (80 รายการล่าสุด)</span>
              </h3>
              <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                รางวัลที่เคลมจัดส่งแล้วจะไปแสดงในแท็บ &ldquo;ออเดอร์และสลิป&rdquo; โดยอัตโนมัติ
              </span>
            </div>

            {recentDraws.length === 0 ? (
              <p className="text-sm py-4 text-center" style={{ color: 'var(--text-muted)' }}>
                ยังไม่มีประวัติการสุ่มด้วยตั๋วจริง
              </p>
            ) : (
              <div className="max-h-[360px] overflow-y-auto space-y-2 pr-1">
                {recentDraws.map((d) => (
                  <div
                    key={d.id}
                    className="px-3.5 py-2.5 rounded-xl border border-white/10 bg-[#10061a] flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="px-2 py-0.5 rounded-full font-serif italic font-bold text-xs border"
                        style={{
                          color: g.tiers[d.tier]?.color || '#9fb4c9',
                          borderColor: g.tiers[d.tier]?.color || '#9fb4c9',
                        }}
                      >
                        {g.tiers[d.tier]?.label || d.tier.toUpperCase()}
                      </span>
                      <span className="font-medium truncate">{d.prize_name}</span>
                      <span className="text-xs opacity-70">
                        — {d.customer_name || 'ลูกค้า'} ({d.customer_email || '-'})
                      </span>
                    </div>

                    <div className="flex items-center gap-2.5 text-xs">
                      {d.reward_type === 'digital' ? (
                        <span className="text-[var(--blue)]">ดิจิทัล</span>
                      ) : d.claim_status === 'claimed' ? (
                        <span className="text-emerald-300 font-mono">
                          เคลมส่งแล้ว ({d.claimed_order_code})
                        </span>
                      ) : (
                        <span className="text-[var(--gold)]">รอแจ้งที่อยู่จัดส่ง</span>
                      )}
                      <span style={{ color: 'var(--text-muted)' }}>{d.created_at}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {slipModalId !== null && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
          onClick={() => setSlipModalId(null)}
        >
          <div
            className="relative max-w-lg w-full xevie-card p-4 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">หลักฐานสลิปโอนเงินเติมตั๋ว</span>
              <button
                type="button"
                onClick={() => setSlipModalId(null)}
                className="btn-icon !w-9 !h-9"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <img
              src={`/api/admin/gacha/topups/${slipModalId}/slip`}
              alt="สลิปเติมตั๋ว"
              className="w-full max-h-[72vh] object-contain rounded-xl bg-black"
            />
          </div>
        </div>
      )}
    </div>
  );
}
