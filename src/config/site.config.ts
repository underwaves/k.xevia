export type SocialPlatformId =
  | 'youtube'
  | 'x'
  | 'gank'
  | 'fansly'
  | 'discord'
  | 'facebook'
  | 'tiktok';

export interface SocialLinkConfig {
  id: SocialPlatformId;
  label: string;
  url: string;
  badge?: string;
  /** true = ช่องทางที่มีในเว็บเก่าแต่ยังรอคำยืนยันจากลูกค้า */
  needsConfirmation?: boolean;
  enabled: boolean;
}

export type HomeZoneKey = 'preorder' | 'wallpapers' | 'ready';

export interface HomeZoneCardConfig {
  key: HomeZoneKey;
  enabled: boolean;
  title: string;
  description: string;
  descriptionMobile: string;
  ctaText: string;
  previewImageUrl: string;
  previewFit: 'cover' | 'contain';
  iconUrl: string;
  /** ลิงก์ปลายทางเมื่อคลิกการ์ด เช่น /shop?zone=giveaway หรือ /wallpapers */
  targetUrl?: string;
}

export interface StoryChapterConfig {
  id: string;
  numberLabel: string;
  tint: string;
  title: string;
  body: string;
  imageUrl: string;
  imageFit: 'cover' | 'contain';
}

export interface StorySectionConfig {
  eyebrow: string;
  heading: string;
  intro: string;
  heroImageUrl: string;
  heroImageFit: 'cover' | 'contain';
  chapters: StoryChapterConfig[];
  certEyebrow: string;
  certHeading: string;
  certDescription: string;
  qualifications: string[];
  certPreviewImageUrl: string;
  certFullImageUrl: string;
  allowCertDownload: boolean;
  certDownloadLabel: string;
  certZoomLabel: string;
  discordCtaLabel: string;
  shopCtaLabel: string;
  teaserEyebrow: string;
  teaserQuote: string;
  teaserSubtitle: string;
  teaserCtaLabel: string;
  teaserImageUrl: string;
}

export interface HomeZonesSectionConfig {
  eyebrow: string;
  /** เว้นว่างไว้ = แสดงอัตโนมัติว่า "ห้องหอของเซวี่ มี X โซน" */
  heading: string;
  cards: HomeZoneCardConfig[];
  trackBanner: {
    enabled: boolean;
    chibiImageUrl: string;
    textDesktop: string;
    textMobile: string;
    ctaText: string;
  };
}

export interface WardrobeOutfitSlot {
  id: string;
  unlocked: boolean;
  badge: string;
  title: string;
  subtitle: string;
  concept: string;
  highlights: string[];
  mainImageUrl: string;
  galleryUrls: string[];
  imageFit: 'contain' | 'cover';
  palette: string[];
  designerCredit: string;
  lockedHint: string;
}

export interface WardrobeSectionConfig {
  eyebrow: string;
  heading: string;
  description: string;
  outfits: WardrobeOutfitSlot[];
}

export interface GachaTierConfig {
  label: string;
  name: string;
  rate: number;
  color: string;
  resultTitle: string;
  resultSubtitle: string;
}

export interface GachaTicketPackConfig {
  id: string;
  label: string;
  tickets: number;
  price: number;
  badge?: string;
}

export interface GachaCopyConfig {
  // แถบด้านบน & เรทด้านซ้าย
  loginChipLabel: string;
  userGreetingTemplate: string;
  unclaimedChipTemplate: string;
  railRateTemplate: string;

  // คำบรรยายใต้ปุ่มสุ่ม & ปุ่มลองสุ่มฟรี
  pull1SubLabel: string;
  pull10SubLabel: string;
  trial1ButtonLabel: string;
  trial10ButtonLabel: string;

  // หน้าต่างเปิดการ์ดผลลัพธ์ (Result Overlay)
  trialResultNotice: string;
  prizePlaceholderLabel: string;
  downloadReadyLabel: string;
  downloadPendingLabel: string;
  againRealTemplate: string;
  againTrialTemplate: string;
  trialToRealButtonLabel: string;
  claimModalOpenButtonLabel: string;
  combineCartButtonLabel: string;
  closeResultButtonLabel: string;

  // แท็บ 1: การ์ดของรางวัลและเรท
  cardRateTemplate: string;
  rewardTypeDigitalLabel: string;
  rewardTypePhysicalLabel: string;
  stockLeftTemplate: string;
  stockOutLabel: string;

  // แท็บ 2: คลังรางวัล & ประวัติการสุ่ม
  guestBoxTitle: string;
  guestBoxSubtitle: string;
  guestBoxButtonLabel: string;
  unclaimedBoxTitle: string;
  unclaimedBoxSubtitle: string;
  unclaimedBoxClaimBtn: string;
  unclaimedBoxCartBtn: string;
  historyBoxTitle: string;
  historyRefreshLabel: string;
  historyEmptyLabel: string;
  claimedOrderLinkTemplate: string;
  unclaimedRowBtnLabel: string;
  topupStatusBoxTitle: string;
  trialHistoryBoxTitle: string;

  // แท็บ 3: บรรทัดสรุปราคาอัตโนมัติ & หน้าพักตู้
  autoPriceRuleTemplate: string;
  closedBackShopLabel: string;

  // ป๊อปอัป: เข้าสู่ระบบ / เติมตั๋ว / แจ้งที่อยู่จัดส่ง
  authEyebrow: string;
  authLoginHeading: string;
  authRegisterHeading: string;
  authSubmitLoginLabel: string;
  authSubmitRegisterLabel: string;

  topupEyebrow: string;
  topupHeading: string;
  topupStep1Label: string;
  topupCustomPackTitle: string;
  topupCustomPackSub: string;
  topupStep2Label: string;
  topupStep3Label: string;
  topupUploadPrompt: string;
  topupNotePlaceholder: string;
  topupSubmitTemplate: string;
  topupSuccessHeading: string;
  topupSuccessBody: string;

  claimEyebrow: string;
  claimHeading: string;
  claimSelectLabel: string;
  claimCombineCartLink: string;
  claimShippingFeeLabel: string;
  claimFreeShippingText: string;
  claimNotePlaceholder: string;
  claimSubmitTemplate: string;
  claimSuccessHeading: string;
  claimSuccessBody: string;

  sceneSkipLabel: string;
  sceneCaption1: string;
  sceneCaption2: string;
  sceneCaptionSsr: string;
  sceneCaptionR: string;
  sceneCaptionN: string;

  packTopTag: string;
  packTitle: string;
  packSubtitle: string;
  packCountTemplate: string;
  packTearHint: string;
  cardOwnerPillTemplate: string;
  cardGuestPillLabel: string;
  packNextCardTemplate: string;
  packRevealAllLabel: string;
  ssrCutsceneSkipLabel: string;
}

export type GachaDrawAnimationMode = 'card_pack' | 'graveyard' | 'none';
export type GachaStageCenterpieceMode = 'card_pack' | 'orb';

export interface GachaSectionConfig {
  navLabel: string;
  eyebrow: string;
  heading: string;
  leadIdle: string;
  leadDrawing: string;
  leadRepeat: string;
  closingWhisper: string;
  machineImageUrl: string | null;
  machineWidth: number;
  showMachine: boolean;
  stageCenterpieceMode: GachaStageCenterpieceMode;
  drawAnimationMode: GachaDrawAnimationMode;
  packCoverImageUrl: string | null;
  packPrimaryColor: string;
  autoTearPack: boolean;
  enableSsrCutscene: boolean;
  ssrCutsceneVideoUrl: string | null;
  characterImageUrl: string;
  showCharacter: boolean;
  characterMoodyFilter: boolean;
  emblemImageUrl: string;
  showMagicCircle: boolean;
  stageBackgroundImageUrl: string | null;
  stageBackgroundOpacity: number;
  showChains: boolean;
  showAtmosphere: boolean;
  showGraveyardScene: boolean;
  ticketLabel: string;
  pull1Label: string;
  pull10Label: string;
  tenTicketCost: number;
  topupButtonLabel: string;
  pityLabelTemplate: string;
  stageAgeNotice: string;
  resultEyebrowSingle: string;
  resultEyebrowMulti: string;
  tabRatesLabel: string;
  tabHistoryLabel: string;
  tabRulesLabel: string;
  ratesFootnote: string;
  singlePrice: number;
  tenPrice: number;
  pityThreshold: number;
  claimShippingFee: number;
  allowTrialDraw: boolean;
  showDemoBanner: boolean;
  demoBannerText: string;
  tiers: {
    ssr: GachaTierConfig;
    r: GachaTierConfig;
    n: GachaTierConfig;
  };
  packs: GachaTicketPackConfig[];
  showAutoPriceRule: boolean;
  rules: string[];
  showWarningBox: boolean;
  warningTitle: string;
  warningBody: string;
  closedTitle: string;
  closedDescription: string;
  copy: GachaCopyConfig;
}

export interface SiteConfig {
  siteUrl: string;
  brand: {
    nameEn: string;
    nameTh: string;
    tagline: string;
    heroHeading: string;
    heroIntro: string;
    logoUrl: string | null;
    heroCharacterImageUrl: string | null;
    copyrightNotice: string;
  };
  ageGate: {
    title: string;
    badge: string;
    description: string;
    confirmText: string;
    declineText: string;
    declineNotice: string;
    /** 'session' = จำไว้ตลอดช่วงเปิดเบราว์เซอร์ | '30days' = จำไว้ใน localStorage */
    persistence: 'session' | '30days';
  };
  payment: {
    bankName: string;
    accountNumber: string;
    accountHolder: string;
    qrImageUrl: string | null;
    shippingFee: number;
    shippingNote: string;
    privacyNotice: string;
    manualVerifyNotice: string;
  };
  contact: {
    primaryChannel: string;
    primaryChannelUrl: string;
    replyHours: string;
    extraNote: string;
  };
  features: {
    enableCustomerAccounts: boolean;
    /** เปิด/ปิดโซนโหลดฟรีและแจกวอลเปเปอร์ฟรีหน้าเว็บ (ค่าเริ่มต้นปิดไว้ ให้เจ้าของเว็บติ๊กเปิดใน /admin ทีหลัง) */
    enableFreeWallpapers: boolean;
    /** เปิดปุ่มดาวน์โหลดภาพสินค้าในหน้ารายละเอียดสินค้า */
    enableProductImageDownload: boolean;
    /** เปิด/ปิดเมนูและหน้าสุ่มกาชาวิญญาณเจ้าสาว (/gacha) */
    enableGacha: boolean;
  };
  artArchive: {
    eyebrow: string;
    heading: string;
    description: string;
    termsTitle: string;
    termsBody: string;
  };
  bgm: {
    enabled: boolean;
    youtubeUrl: string;
    title: string;
    volume: number;
    startSeconds: number;
  };
  homeZones: HomeZonesSectionConfig;
  story: StorySectionConfig;
  wardrobe: WardrobeSectionConfig;
  gacha: GachaSectionConfig;
  socials: SocialLinkConfig[];
}

/**
 * ไฟล์ตั้งค่าหลักของร้าน Xevie (เซวี่ เจ้าสาวผี)
 * - อ้างอิงข้อความและ placeholder ตาม design-reference/*.dc.html และ PROMPT.md
 * - แก้ไขได้ทั้งที่นี่และในหน้าผู้ดูแลร้าน (/admin)
 */
export const DEFAULT_GACHA_COPY: GachaCopyConfig = {
  loginChipLabel: 'เข้าสู่ระบบเก็บตั๋ว',
  userGreetingTemplate: 'คุณ {name}',
  unclaimedChipTemplate: 'มีของรางวัลรอจัดส่ง {count} ชิ้น · แจ้งที่อยู่',
  railRateTemplate: 'ออกได้ {rate}%',

  pull1SubLabel: 'ใช้ 1 ตั๋ว · ฿{price} / ครั้ง',
  pull10SubLabel: 'ใช้ {tickets} ตั๋ว · ฿{price} / ชุด',
  trial1ButtonLabel: 'ลองสุ่มฟรี ×1',
  trial10ButtonLabel: 'ลองสุ่มฟรี ×10',

  trialResultNotice: 'ผลการทดลองสุ่มตัวอย่าง · ไม่หักตั๋วและไม่ได้รับของรางวัลจริง',
  prizePlaceholderLabel: 'ภาพของรางวัล',
  downloadReadyLabel: 'ดาวน์โหลดไฟล์',
  downloadPendingLabel: 'รอแอดมินอัปโหลดไฟล์',
  againRealTemplate: 'สุ่มอีก ×{count}',
  againTrialTemplate: 'ลองสุ่มอีก ×{count}',
  trialToRealButtonLabel: 'เติมตั๋วสุ่มของจริง',
  claimModalOpenButtonLabel: 'แจ้งที่อยู่จัดส่งรางวัล',
  combineCartButtonLabel: 'ส่งรวมที่หน้าตะกร้า',
  closeResultButtonLabel: 'ปิด',

  cardRateTemplate: 'อัตราการออก {rate}%',
  rewardTypeDigitalLabel: 'ไฟล์ดิจิทัล',
  rewardTypePhysicalLabel: 'สินค้าจัดส่งจริง',
  stockLeftTemplate: 'เหลือ {stock} ชิ้น',
  stockOutLabel: 'หมดแล้ว',

  guestBoxTitle: 'เข้าสู่ระบบเพื่อดูคลังของรางวัล ตั๋วสุ่ม และกดดาวน์โหลดไฟล์ดิจิทัล',
  guestBoxSubtitle: 'ของรางวัลจริงและจำนวนการันตี Pity จะผูกกับบัญชีของคุณอย่างปลอดภัย',
  guestBoxButtonLabel: 'เข้าสู่ระบบ / สมัครสมาชิก',
  unclaimedBoxTitle: 'คุณมีของรางวัลประเภทจัดส่งจริงรอแจ้งที่อยู่ {count} ชิ้น',
  unclaimedBoxSubtitle:
    'เลือกแจ้งที่อยู่จัดส่งทันที หรือนำส่งรวมกับคำสั่งซื้อในหน้าตะกร้าสินค้าโดยไม่คิดค่าส่งซ้ำ',
  unclaimedBoxClaimBtn: 'แจ้งที่อยู่จัดส่ง ({count} ชิ้น)',
  unclaimedBoxCartBtn: 'ไปส่งรวมที่หน้าตะกร้า',
  historyBoxTitle: 'ประวัติการสุ่มด้วยตั๋วจริง ({count} รายการ)',
  historyRefreshLabel: 'รีเฟรช',
  historyEmptyLabel: 'ยังไม่มีประวัติการสุ่มด้วยตั๋วจริงในบัญชีนี้',
  claimedOrderLinkTemplate: 'ออเดอร์ {code} · เช็กพัสดุ',
  unclaimedRowBtnLabel: 'แจ้งที่อยู่จัดส่ง',
  topupStatusBoxTitle: 'สถานะคำขอเติมตั๋วสุ่มของฉัน',
  trialHistoryBoxTitle: 'รายการทดลองสุ่มตัวอย่าง (ไม่ได้รับของรางวัลจริง)',

  autoPriceRuleTemplate:
    'ราคา {singlePrice} บาท ต่อ 1 ครั้ง · ชุด 10 ครั้ง (ใช้ {tickets} ตั๋ว) {tenPrice} บาท',
  closedBackShopLabel: 'กลับไปที่ร้านค้า',

  authEyebrow: 'spirit chamber account',
  authLoginHeading: 'เข้าสู่ระบบเพื่อเก็บตั๋วสุ่ม',
  authRegisterHeading: 'สมัครสมาชิกใหม่',
  authSubmitLoginLabel: 'เข้าสู่ห้องสุ่มวิญญาณ',
  authSubmitRegisterLabel: 'สมัครสมาชิก & เข้าใช้งาน',

  topupEyebrow: 'spirit tickets',
  topupHeading: 'เติมตั๋วสุ่มวิญญาณเจ้าสาว',
  topupStep1Label: '1. เลือกแพ็กตั๋วสุ่มที่ต้องการ',
  topupCustomPackTitle: 'ระบุจำนวนตั๋วเอง',
  topupCustomPackSub: 'ดวงละ ฿{price}',
  topupStep2Label: '2. โอนเงินตามยอดด้านล่าง',
  topupStep3Label: '3. แนบรูปสลิปการโอนเงิน (JPG, PNG, WebP ไม่เกิน 5 MB)',
  topupUploadPrompt: 'คลิกเพื่อเลือกรูปสลิปโอนเงิน',
  topupNotePlaceholder: 'หมายเหตุถึงแอดมิน (ไม่บังคับ)',
  topupSubmitTemplate: 'ยืนยันส่งสลิปเติมตั๋ว (+{tickets} ดวง)',
  topupSuccessHeading: 'ส่งสลิปคำขอเติมตั๋วเรียบร้อยแล้ว',
  topupSuccessBody: 'เมื่อผู้ดูแลร้านตรวจสอบสลิปแล้ว ตั๋วจะเข้าบัญชีของคุณอัตโนมัติทันที',

  claimEyebrow: 'claim spirit gifts',
  claimHeading: 'แจ้งที่อยู่จัดส่งของรางวัลกาชา',
  claimSelectLabel: 'เลือกของรางวัลที่จะให้จัดส่งรอบนี้',
  claimCombineCartLink: 'หรือไปส่งรวมกับสินค้าในตะกร้าฟรี',
  claimShippingFeeLabel: 'ค่าจัดส่งของรางวัลเหมาจ่าย',
  claimFreeShippingText: '✓ รายการของรางวัลจัดส่งฟรี ไม่มีค่าจัดส่งเพิ่มเติม',
  claimNotePlaceholder: 'หมายเหตุถึงคนแพ็กของ (ไม่บังคับ)',
  claimSubmitTemplate: 'ยืนยันรับของรางวัล ({count} ชิ้น)',
  claimSuccessHeading: 'สร้างใบจัดส่งของรางวัล ({count} ชิ้น) เรียบร้อยแล้ว!',
  claimSuccessBody:
    'ใช้รหัสออเดอร์นี้คู่กับเลขท้ายเบอร์โทร {last4} เพื่อตามเช็กเลขพัสดุที่หน้าเช็กพัสดุได้ทันที',

  sceneSkipLabel: 'ข้าม ›',
  sceneCaption1: 'ดินตรงนั้น… กำลังสั่น',
  sceneCaption2: 'มีบางสิ่งลอยขึ้นมาจากหลุม…',
  sceneCaptionSsr: 'ดวงนี้… สว่างเหลือเกิน',
  sceneCaptionR: 'เธอหยิบของฝากมาให้…',
  sceneCaptionN: 'เหลือแค่เศษความทรงจำ…',

  packTopTag: 'การ์ดสะสมเซวี่',
  packTitle: 'CARD PACK',
  packSubtitle: 'ซองสุ่มวิญญาณเจ้าสาว',
  packCountTemplate: 'บรรจุ {count} ใบ',
  packTearHint: 'ลากนิ้วหรือแตะที่รอยปะด้านบนเพื่อฉีกซอง ✂',
  cardOwnerPillTemplate: 'การ์ดของคุณ {name}',
  cardGuestPillLabel: 'การ์ดของเซวี่',
  packNextCardTemplate: 'ใบถัดไป ({current} / {total}) ›',
  packRevealAllLabel: 'ดูสรุปครบทั้ง {count} ใบ',
  ssrCutsceneSkipLabel: 'ข้ามคัทซีน ›',
};

export const DEFAULT_SITE_CONFIG: SiteConfig = {
  siteUrl: 'https://xevie.wo-nad.workers.dev',

  brand: {
    nameEn: 'Xevie',
    nameTh: 'เซวี่',
    tagline: 'เว็บไซต์ทางการสำหรับสินค้าและคอมมูนิตี้ของเซวี่ เจ้าสาวผี',
    heroHeading: 'เจ้าสาวผี ผู้ตามหาสามีใหม่',
    heroIntro:
      'รักแรกพัง วิ่งหนีงานแต่งจนสะดุดยอดหญ้าตายคาชุดเจ้าสาว แล้วตั้งปณิธานไว้ว่า “ชาตินี้ฉันจะหาคนใหม่ และต้องใหญ่กว่าคนเก่าให้ได้!”',
    logoUrl: '/art/xevie-logo.webp',
    heroCharacterImageUrl: '/art/xevie-hero-motion.mp4',
    copyrightNotice: '© Xevie · ภาพและตัวละครทั้งหมดเป็นของเจ้าของลิขสิทธิ์',
  },

  ageGate: {
    title: 'ยินดีต้อนรับสู่ห้องหอของเซวี่',
    badge: '18+',
    description:
      'เจ้าสาวผีกำลังเปิดรับสมัครสามีใหม่ (ต้องใหญ่กว่าคนเก่า!) เว็บนี้มีเนื้อหาและมุกสำหรับผู้ใหญ่ โปรดยืนยันว่าคุณอายุ 18 ปีขึ้นไป',
    confirmText: 'ฉันอายุ 18+ · เข้าห้องหอ',
    declineText: 'ยังไม่ถึงวัย · ขอออก',
    declineNotice:
      'ขออภัย เว็บไซต์นี้สำหรับผู้มีอายุ 18 ปีขึ้นไปเท่านั้น ผีหรือคนก็เข้าได้ แต่ต้องอายุครบเท่านั้น',
    persistence: '30days',
  },

  payment: {
    bankName: '[ชื่อธนาคาร]',
    accountNumber: '[เลขบัญชี]',
    accountHolder: '[ชื่อบัญชี]',
    qrImageUrl: null,
    shippingFee: 50,
    shippingNote: 'ค่าจัดส่งอัตราเดียว (แก้ไขได้ในหน้าผู้ดูแลร้าน /admin)',
    privacyNotice:
      'ข้อมูลชื่อ ที่อยู่ เบอร์โทรศัพท์ และหลักฐานการโอนเงินจะถูกจัดเก็บอย่างปลอดภัยเพื่อใช้ตรวจสอบการชำระเงินและจัดส่งสินค้าเท่านั้น',
    manualVerifyNotice:
      'หลังแนบสลิปแล้ว ผู้ดูแลร้านจะตรวจสอบยอดโอนด้วยตนเองและอัปเดตสถานะในหน้าเช็กพัสดุ',
  },

  contact: {
    primaryChannel: '',
    primaryChannelUrl: '',
    replyHours: '',
    extraNote: '',
  },

  features: {
    enableCustomerAccounts: true,
    enableFreeWallpapers: true,
    enableProductImageDownload: true,
    enableGacha: true,
  },

  artArchive: {
    eyebrow: 'official art archive',
    heading: 'คลังผลงานอาร์ตของเซวี่',
    description:
      'รวมภาพโปรโมท ตัวละคร จิบิพวงกุญแจ และกราฟิกทางการของเซวี่ คลิกที่ภาพเพื่อขยายดูขนาดเต็ม',
    termsTitle: 'ข้อตกลงการใช้ภาพ',
    termsBody:
      'ภาพและตัวละครทั้งหมดเป็นลิขสิทธิ์ของเจ้าของผลงาน ห้ามนำไปแก้ไข ดัดแปลง หรือใช้เพื่อการค้าโดยไม่ได้รับอนุญาต วอลเปเปอร์ฟรีใช้ส่วนตัวได้เท่านั้น',
  },

  bgm: {
    enabled: true,
    youtubeUrl: 'https://www.youtube.com/watch?v=9E6b3swbnWg',
    title: 'กล่องเพลงห้องหอของเซวี่',
    volume: 35,
    startSeconds: 0,
  },

  homeZones: {
    eyebrow: 'the bridal chamber',
    heading: '',
    cards: [
      {
        key: 'preorder',
        enabled: true,
        title: 'พรีออเดอร์',
        description: 'ของใหม่จากห้องหอ เปิดรับตามรอบ จองก่อนได้ก่อน',
        descriptionMobile: 'ของใหม่จากห้องหอ จองก่อนได้ก่อน',
        ctaText: 'ไปที่ร้านค้า',
        previewImageUrl: '/art/promo-pastel-feast.webp',
        previewFit: 'cover',
        iconUrl: '/art/icon-preorder.webp',
      },
      {
        key: 'wallpapers',
        enabled: true,
        title: 'แจกฟรี',
        description: 'ของแจกฟรีและวอลเปเปอร์สำหรับสาวก ตกแต่งหน้าจอให้มีเจ้าสาวผีเฝ้าอยู่',
        descriptionMobile: 'ของแจกฟรีและวอลเปเปอร์สำหรับสาวก',
        ctaText: 'ดูของแจกฟรี',
        previewImageUrl: '/art/promo-gothic-chains.webp',
        previewFit: 'cover',
        iconUrl: '/art/icon-giveaway.webp',
        targetUrl: '/shop?zone=giveaway',
      },
      {
        key: 'ready',
        enabled: true,
        title: 'พร้อมส่ง',
        description: 'สต็อกพร้อม ส่งไว มีเลขพัสดุให้ตามเช็กได้',
        descriptionMobile: 'สต็อกพร้อม ส่งไว มีเลขพัสดุ',
        ctaText: 'ดูของพร้อมส่ง',
        previewImageUrl: '/art/chibi-keychain-1.webp',
        previewFit: 'contain',
        iconUrl: '/art/icon-sale.webp',
      },
    ],
    trackBanner: {
      enabled: true,
      chibiImageUrl: '/art/chibi-track.webp',
      textDesktop: 'สั่งของไปแล้ว? ตามเช็กเลขพัสดุกับเซวี่ได้ที่นี่',
      textMobile: 'สั่งแล้ว? เช็กเลขพัสดุ',
      ctaText: 'เช็กพัสดุ',
    },
  },

  story: {
    eyebrow: 'the tale of the ghost bride',
    heading: 'ประวัติเจ้าสาวผี\n“เซวี่”',
    intro:
      'เรื่องของเจ้าสาวที่รักสุดหัวใจ ช้ำใจสุดชีวิต และตายไปทั้งที่ยังไม่ได้แต่ง กลายเป็นผีที่มีภารกิจเดียว คือหาสามีใหม่ที่ “ใหญ่กว่าคนเก่า” ให้ได้',
    heroImageUrl: '/art/promo-gothic-chains.webp',
    heroImageFit: 'cover',
    chapters: [
      {
        id: 'ch-1',
        numberLabel: '01',
        tint: '#ff6fc0',
        title: 'งานแต่งที่ไม่ได้แต่ง',
        body: 'เซวี่รักสามีเก่าสุดหัวใจ แต่ต้องช้ำใจหนักเมื่อพบว่าเขามี “ของแบบนั้น” ทั้งเล็กทั้งสั้น แถมก่อนวันแต่งงานยังแอบไปมีคนอื่น เธอจึงน้อยใจ วิ่งหนีออกจากงานแต่งสุดชีวิต',
        imageUrl: '/art/char-wedding-couple-full.webp',
        imageFit: 'cover',
      },
      {
        id: 'ch-2',
        numberLabel: '02',
        tint: '#9ad0ff',
        title: 'สะดุดยอดหญ้า',
        body: 'ซวยขั้นสุด วิ่งไปสะดุดยอดหญ้าล้มตายคาที่ ในชุดเจ้าสาวสีขาว กลายเป็นผีเจ้าสาวที่ยังไม่ยอมไปไหน',
        imageUrl: '/art/char-bride-veil.webp',
        imageFit: 'cover',
      },
      {
        id: 'ch-3',
        numberLabel: '03',
        tint: '#f0cf8a',
        title: 'คำสาปและภารกิจใหม่',
        body: 'ด้วยความแค้นฝังหุ่น เธอส่งคำสาปให้สามีเก่านกเขาไม่ขัน และตั้งปณิธานว่า “ชาตินี้ฉันจะหาคนใหม่ และต้องใหญ่กว่าคนเก่าให้ได้!” กลายเป็นโปรเจกต์รับสมัครสามีใหม่ท่ามกลางเสียงฮาและบรรยากาศสุดปั่น',
        imageUrl: '/art/promo-parlor-duo.webp',
        imageFit: 'cover',
      },
    ],
    certEyebrow: 'ใบสมัคร No. 001 · Ghost Marriage Certificate',
    certHeading: 'รับสมัครสามีใหม่ของเซวี่',
    certDescription:
      'ผีหรือคนก็สมัครได้ แต่โปรดอ่านคุณสมบัติให้ครบ แล้วดาวน์โหลดใบทะเบียนสมรสฉบับผีเจ้าสาวไปกรอกส่งเข้าห้องหอ!',
    qualifications: [
      'ต้องใหญ่กว่าสามีเก่า (ซึ่งไม่น่ายาก)',
      'ห้ามแอบไปมีคนอื่นก่อนวันงานแต่ง',
      'ห้ามปล่อยให้เจ้าสาววิ่งหนีไปสะดุดหญ้า',
      'อายุครบ 18 ปีขึ้นไปเท่านั้น',
    ],
    certPreviewImageUrl: '/art/marriage-certificate-preview.webp',
    certFullImageUrl: '/art/xevie-ghost-marriage-certificate.webp',
    allowCertDownload: true,
    certDownloadLabel: 'ดาวน์โหลดใบทะเบียนสมรส',
    certZoomLabel: 'ดูใบสมัครขนาดเต็ม',
    discordCtaLabel: 'ส่งใบสมัครที่ห้องหอ Discord',
    shopCtaLabel: 'ไปร้านค้าห้องหอ',
    teaserEyebrow: 'the tale of the ghost bride',
    teaserQuote: '“ชาตินี้ ฉันจะหาคนใหม่\nและต้องใหญ่กว่าคนเก่าให้ได้!”',
    teaserSubtitle: 'อ่านที่มาของความแค้น คำสาป และดูใบทะเบียนสมรสรับสมัครสามีใหม่ของเซวี่',
    teaserCtaLabel: 'อ่านประวัติเจ้าสาว',
    teaserImageUrl: '/art/char-wedding-couple-full.webp',
  },

  wardrobe: {
    eyebrow: 'the bridal dressing room',
    heading: 'ห้องแต่งตัวเจ้าสาวผี',
    description:
      'เปิดบานหน้าต่างห้องลองชุดเพื่อสำรวจดีไซน์ คอนเซปต์ และดีเทลแต่ละชุดของเซวี่ ทั้งชุดปัจจุบันที่ปลดล็อกแล้วและชุดปริศนาในอนาคต',
    outfits: [
      {
        id: 'outfit-1',
        unlocked: true,
        badge: 'OUTFIT 01 · ลุคพาสเทลสวีทพาทิสเซอรี',
        title: 'ชุดพาสเทลสวีทพาทิสเซอรี',
        subtitle: 'Sweet Pastel Patisserie · ลุคสาวแว่นขนมหวานซ่อนความขี้อ้อน',
        concept:
          'ลุคสาวน้อยขนมหวานโทนฟ้าไอซ์บลู–ชมพูสตรอว์เบอร์รีมิลก์ ตัดความดาร์กของผีเจ้าสาวด้วยชุดลูกไม้ระบายฟูฟ่องประดับโบว์หัวใจ จับคู่แว่นตากรอบชมพูสุดคิวท์ กิ๊บปีกนางฟ้า และปอยผมลอนยาวประดับหัวใจจิ๋ว พร้อมเสิร์ฟความหวานต้อนรับคุณสามีถึงห้องหอ',
        highlights: [
          'แว่นตากรอบชมพูทรงหวานขับดวงตาสองสี (ชมพู–ฟ้า) รูปหัวใจให้ดูซุกซนขี้อ้อน',
          'กิ๊บติดผมปีกนางฟ้าสีขาวคู่กับโบว์ชมพูใหญ่และกิ๊บไขว้ X สุดน่ารัก',
          'ชุดเดรสสั้นระบายลูกไม้ชมพูหลายชั้น แต่งโบว์หัวใจกลางอกและสายคาดเอว',
          'ถุงเท้าย่นทรงหลวม (Loose Socks) ประดับโบว์ชมพูคู่กับรองเท้าส้นตึกสีพาสเทล',
        ],
        mainImageUrl: '/media/images/1795681428042-32165378076fd234.png',
        galleryUrls: [
          '/art/promo-pastel-feast.webp',
          '/art/gallery-pastel-glasses.webp',
          '/art/gallery-cake-card.webp',
        ],
        imageFit: 'contain',
        palette: ['#ffb3de', '#9ad0ff', '#ff6fc0', '#fff0f7'],
        designerCredit: '',
        lockedHint: '',
      },
      {
        id: 'outfit-2',
        unlocked: true,
        badge: 'OUTFIT 02 · ชุดนอนกอดหมอนยามค่ำคืน',
        title: 'ชุดนอนฝันหวานกอดหมอนในห้องหอ',
        subtitle: 'Sweet Pillow Slumber · โหมดงัวเงียขี้อ้อนยามดึกของเจ้าสาวตัวน้อย',
        concept:
          'ชุดลำลองยามค่ำคืนในห้องหอที่เผยความขี้เซาและขี้อ้อนสุดหัวใจ เซวี่มาในชุดนอนลูกไม้ระบายสีชมพูพาสเทล กอดหมอนใบโปรดแนบอก พร้อมหางปีศาจปลายหัวใจ ถุงน่องลายทาง และสลิปเปอร์น้องหมีนุ่มนิ่ม ชวนให้คุณสามีอยากเข้ามาส่งเข้านอนใกล้ๆ',
        highlights: [
          'พร็อพหมอนสีขาวใบฟูกอดแนบอก สื่อถึงบรรยากาศยามดึกสุดอบอุ่นในห้องหอ',
          'ชุดนอนลูกไม้ระบายชมพูพาสเทลประดับโบว์หัวใจและหางเรียวปลายหัวใจสีชมพูเข้ม',
          'หูตั้งปุกปุยคู่กับปอยผมรูปหัวใจด้านบนและดวงตาสองสีฉ่ำเยิ้มชวนฝัน',
          'ถุงน่องยาวลายทางชมพู–ขาว จับคู่รองเท้าสลิปเปอร์หัวน้องหมีสุดนุ่มนิ่ม',
        ],
        mainImageUrl: '/media/images/1795681497684-34d0fbbb18384cd1.png',
        galleryUrls: ['/art/promo-sweet-pillow.webp', '/assets/xevie-idle-web.webp'],
        imageFit: 'contain',
        palette: ['#ffd1ea', '#9ad0ff', '#ff6fc0', '#ffffff'],
        designerCredit: '',
        lockedHint: '',
      },
      {
        id: 'outfit-3',
        unlocked: true,
        badge: 'OUTFIT 03 · ชุดหลักเจ้าสาวผี',
        title: 'ชุดวิวาห์เจ้าสาวผีต้องคำสาป',
        subtitle: 'Gothic Ghost Bride · ความงามยามราตรีที่หยุดไว้ในคืนวันแต่งงาน',
        concept:
          'ชุดเจ้าสาวลูกไม้โทนชมพูหม่น–ขาวมุกอันเป็นซิกเนเจอร์หลักที่เซวี่สวมวิ่งหนีออกจากงานแต่งก่อนสะดุดยอดหญ้าสิ้นลม ดีไซน์ผสานความโรแมนติกแบบกอธิกเข้ากับสัญลักษณ์วิญญาณเจ้าสาว ทั้งโครงกระดูกเรืองแสงกลางอก ปีกขนนกขาว และเถากุหลาบสีทองที่สื่อถึงพันธะรักครั้งใหม่',
        highlights: [
          'ผ้าคลุมศีรษะลูกไม้เจ้าสาวสีชมพู–ขาว ประดับปีกขนนกสีขาวคู่ข้างใบหู',
          'ลวดลายโครงกระดูกซี่โครงสีชมพูเรืองแสงกลางอก เอกลักษณ์ประจำตัวเจ้าสาวผี',
          'กระโปรงโครงฉลุสีทองประดับดอกกุหลาบชมพูและชายผ้าคลุมยาวพลิ้วไหว',
          'รองเท้าส้นสูงร้อยริบบิ้นไขว้ประดับดอกกุหลาบเข้าชุดตั้งแต่ปลายเท้าจรดศีรษะ',
        ],
        mainImageUrl: '/media/images/1795681514356-a82eec3cf4d5281b.png',
        galleryUrls: [
          '/art/char-bride-veil.webp',
          '/art/promo-gothic-chains.webp',
          '/art/hero-bride.webp',
        ],
        imageFit: 'contain',
        palette: ['#ff6fc0', '#9ad0ff', '#f0cf8a', '#1b0929'],
        designerCredit: '',
        lockedHint: '',
      },
      {
        id: 'outfit-4',
        unlocked: true,
        badge: 'OUTFIT 04 · ลุคน้องวัวนมชมพู',
        title: 'ชุดคลุมน้องวัวนมสตรอว์เบอร์รี',
        subtitle: 'Strawberry Milk Moo-Moo · ความนุ่มฟูสุดขี้อ้อนสไตล์สาวน้อยฟาร์มนมชมพู',
        concept:
          'เปลี่ยนมู้ดมาเป็นลุคน้องวัวนมสตรอว์เบอร์รีสุดซุกซน เกล้ามวยผมคู่สองข้างประดับเขาวัวสีขาวและหูพับลายจุดชมพูพาสเทล สวมเสื้อคลุมเปิดไหล่แต่งขอบขนปุยลายวัวนมสีชมพูตัดสายผูกสีแดงเข้ม เพิ่มความน่ารักน่าเอ็นดูแบบจัดเต็ม',
        highlights: [
          'ทรงผมมวยคู่ (Odango) ประดับเขาวัวสีขาวโค้งมนและหูพับลายจุดสีชมพู',
          'ปลอกคอประดับพู่ป้ายสีเหลืองทอง เพิ่มดีเทลคาแรกเตอร์น้องวัวประจำห้องหอ',
          'เสื้อคลุมไหล่ขอบขนปุยสีขาวแต้มลายจุดสีชมพูนมสตรอว์เบอร์รีสุดละมุน',
          'สายผูกสีแดงชาดตัดกับผิวกายและหางเรียวสีชมพู ให้ลุคขี้เล่นสะดุดตา',
        ],
        mainImageUrl: '/media/images/1795681529840-78243594529e137f.png',
        galleryUrls: [],
        imageFit: 'contain',
        palette: ['#ff9ec6', '#9ad0ff', '#f6d365', '#b8324f'],
        designerCredit: '',
        lockedHint: '',
      },
      {
        id: 'outfit-5',
        unlocked: false,
        badge: 'LOCKED · OUTFIT 05',
        title: 'ชุดปริศนาลำดับที่ 5',
        subtitle: 'Coming Soon · กำลังตัดเย็บในห้องลองชุด',
        concept: '',
        highlights: [],
        mainImageUrl: '',
        galleryUrls: [],
        imageFit: 'contain',
        palette: ['#ff6fc0', '#f0cf8a'],
        designerCredit: '',
        lockedHint: 'บานหน้าต่างที่ 5 ยังคงปิดล็อกด้วยมนตร์สะกด รอพบกับคอนเซปต์ชุดใหม่ของเซวี่เร็วๆ นี้',
      },
      {
        id: 'outfit-6',
        unlocked: false,
        badge: 'LOCKED · OUTFIT 06',
        title: 'ชุดปริศนาลำดับที่ 6',
        subtitle: 'Coming Soon · ความลับบทถัดไปของห้องหอ',
        concept: '',
        highlights: [],
        mainImageUrl: '',
        galleryUrls: [],
        imageFit: 'contain',
        palette: ['#9ad0ff', '#ff6fc0'],
        designerCredit: '',
        lockedHint: 'ชุดใหม่ลำดับที่ 6 กำลังอยู่ในระหว่างออกแบบดีเทลลับ โปรดติดตามการปลดล็อก!',
      },
      {
        id: 'outfit-7',
        unlocked: false,
        badge: 'LOCKED · OUTFIT 07',
        title: 'ชุดปริศนาลำดับที่ 7',
        subtitle: 'Coming Soon · เงาปริศนาหลังกระจกเงา',
        concept: '',
        highlights: [],
        mainImageUrl: '',
        galleryUrls: [],
        imageFit: 'contain',
        palette: ['#f0cf8a', '#9ad0ff'],
        designerCredit: '',
        lockedHint: 'ชุดพิเศษลำดับที่ 7 ยังถูกเก็บเป็นความลับไว้สำหรับโอกาสสำคัญของเซวี่',
      },
      {
        id: 'outfit-8',
        unlocked: false,
        badge: 'LOCKED · OUTFIT 08',
        title: 'ชุดปริศนาลำดับที่ 8',
        subtitle: 'Coming Soon · คอลเลกชันอนาคต',
        concept: '',
        highlights: [],
        mainImageUrl: '',
        galleryUrls: [],
        imageFit: 'contain',
        palette: ['#ff6fc0', '#1b0929'],
        designerCredit: '',
        lockedHint: 'บานหน้าต่างสุดท้ายสำหรับชุดอนาคต รอวันที่กุญแจห้องแต่งตัวจะถูกไขออกอีกครั้ง',
      },
    ],
  },

  gacha: {
    navLabel: 'สุ่มกาชา',
    eyebrow: 'spirit draw',
    heading: 'สุ่มวิญญาณเจ้าสาว',
    leadIdle:
      'ได้ยินไหม… เสียงหัวใจดวงนั้นยังเต้นอยู่ ใครเอื้อมมือไปแตะ เธอจะยื่นบางอย่างให้',
    leadDrawing: 'กำลังฟังเสียงหัวใจ… อย่าเพิ่งขยับ',
    leadRepeat: 'เธอยังอยู่ตรงนี้ ยังรออยู่ …อีกสักครั้งไหม',
    closingWhisper: '…เสียงหัวใจที่เหลืออยู่ในห้องนี้ มีแค่ของเธอ',
    machineImageUrl: null,
    machineWidth: 210,
    showMachine: true,
    stageCenterpieceMode: 'card_pack',
    drawAnimationMode: 'card_pack',
    packCoverImageUrl: null,
    packPrimaryColor: '#f48bc4',
    autoTearPack: false,
    enableSsrCutscene: true,
    ssrCutsceneVideoUrl: '/art/gacha-ssr-cutscene.mp4',
    characterImageUrl: '/art/xevie-hero-animated.webp',
    showCharacter: true,
    characterMoodyFilter: true,
    emblemImageUrl: '/art/gacha-emblem.png',
    showMagicCircle: true,
    stageBackgroundImageUrl: null,
    stageBackgroundOpacity: 35,
    showChains: true,
    showAtmosphere: true,
    showGraveyardScene: true,
    ticketLabel: 'ตั๋วสุ่ม',
    pull1Label: 'สุ่ม ×1',
    pull10Label: 'สุ่ม ×10',
    tenTicketCost: 10,
    topupButtonLabel: 'เติมตั๋วสุ่ม (โอนเงินแนบสลิป)',
    pityLabelTemplate: 'อีก {left} ครั้ง หัวใจจะเต้นแรง — การันตี R ขึ้นไป',
    stageAgeNotice: 'เนื้อหามีมุกผู้ใหญ่ · สำหรับผู้มีอายุ 18 ปีขึ้นไป',
    resultEyebrowSingle: 'one heartbeat',
    resultEyebrowMulti: 'ten heartbeats',
    tabRatesLabel: 'ของรางวัล',
    tabHistoryLabel: 'คลังรางวัล & ประวัติ',
    tabRulesLabel: 'กติกา',
    ratesFootnote:
      '* แสดงอัตราการออกของแต่ละระดับอย่างโปร่งใส และการันตีระดับ R ขึ้นไปทุกๆ การสุ่มครบ {pity} ครั้งโดยยังไม่ได้รับ R หรือ SSR',
    singlePrice: 99,
    tenPrice: 900,
    pityThreshold: 10,
    claimShippingFee: 50,
    allowTrialDraw: true,
    showDemoBanner: true,
    demoBannerText: 'โหมดตัวอย่าง · ตัวเลขและรางวัลเริ่มต้นเป็นข้อมูลสมมติ (ปรับแก้ได้ในหลังบ้าน)',
    tiers: {
      ssr: {
        label: 'SSR',
        name: 'ใจที่ยังเต้น',
        rate: 5,
        color: '#d8c183',
        resultTitle: 'ใจดวงนั้น… ยังเต้นอยู่',
        resultSubtitle: 'เธอยื่นสิ่งที่รักที่สุดมาให้',
      },
      r: {
        label: 'R',
        name: 'ของฝากจากห้องหอ',
        rate: 25,
        color: '#d9a3bb',
        resultTitle: 'เธอยื่นของฝากมาให้…',
        resultSubtitle: 'จากห้องหอที่ไม่มีใครเข้าไปนานแล้ว',
      },
      n: {
        label: 'N',
        name: 'เศษความทรงจำ',
        rate: 70,
        color: '#9fb4c9',
        resultTitle: 'เหลือแค่เศษความทรงจำ…',
        resultSubtitle: 'ลมหนาวพัดผ่าน แล้วก็เงียบไป',
      },
    },
    packs: [
      { id: 'pack-1', label: 'ตั๋วสุ่มวิญญาณ ×1 ดวง', tickets: 1, price: 99 },
      { id: 'pack-10', label: 'ชุดตั๋วสุ่มวิญญาณ ×10 ดวง', tickets: 10, price: 900, badge: 'คุ้มค่า' },
    ],
    showAutoPriceRule: true,
    rules: [
      'แสดงอัตราการออกของทุกระดับให้เห็นชัดเจนก่อนกดสุ่มทุกครั้ง',
      'การันตีของรางวัลระดับ R ขึ้นไป เมื่อสุ่มครบจำนวนการันตีโดยยังไม่ได้รับระดับ R หรือ SSR',
      'เติมตั๋วสุ่มด้วยการโอนเงินและแนบสลิป เมื่อผู้ดูแลร้านตรวจสอบยอดแล้วตั๋วจะเข้าบัญชีอัตโนมัติ',
      'ของรางวัลที่เป็นสินค้าจัดส่งจริง สามารถกดแจ้งที่อยู่จัดส่งในหน้านี้ หรือส่งรวมกับออเดอร์ในหน้าตะกร้าสินค้าได้',
      'ของรางวัลดิจิทัล สามารถกดดาวน์โหลดไฟล์ได้ทันทีในแท็บคลังรางวัลของฉันหลังสุ่มได้',
      'ไม่รับคืนหรือเปลี่ยนของรางวัลที่สุ่มได้แล้วทุกกรณี',
    ],
    showWarningBox: true,
    warningTitle: 'คำเตือน 18+',
    warningBody:
      'ของรางวัลและมุกในเว็บนี้มีเนื้อหาสำหรับผู้ใหญ่ โปรดสุ่มตามกำลังที่มี การสุ่มไม่การันตีว่าจะได้ของที่ต้องการ',
    closedTitle: 'ตู้สุ่มวิญญาณเจ้าสาวพักให้บริการชั่วคราว',
    closedDescription:
      'ขณะนี้ประตูห้องหอฝั่งตู้สุ่มปิดพักชั่วคราว สามารถแวะชมสินค้าในร้านค้าห้องหอก่อนได้นะคะ',
    copy: DEFAULT_GACHA_COPY,
  },

  socials: [
    {
      id: 'youtube',
      label: 'YouTube',
      url: 'https://www.youtube.com/@xevievtuber',
      enabled: true,
    },
    {
      id: 'discord',
      label: 'Discord',
      url: 'https://discord.gg/RVDd3bQtPQ',
      badge: '18+',
      enabled: true,
    },
    {
      id: 'gank',
      label: 'Gank',
      url: 'https://ganknow.com/xevie',
      enabled: true,
    },
    {
      id: 'fansly',
      label: 'Fansly',
      url: 'https://fansly.com/xevie',
      needsConfirmation: true,
      enabled: true,
    },
    {
      id: 'x',
      label: 'X (Twitter)',
      url: 'https://x.com/Xevierate18',
      enabled: true,
    },
    {
      id: 'facebook',
      label: 'Facebook',
      url: '',
      enabled: true,
    },
    {
      id: 'tiktok',
      label: 'TikTok',
      url: '',
      enabled: true,
    },
  ],
};
