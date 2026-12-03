import {
  DEFAULT_SITE_CONFIG,
  type GachaCopyConfig,
  type GachaSectionConfig,
  type GachaTicketPackConfig,
  type HomeZoneCardConfig,
  type HomeZonesSectionConfig,
  type SiteConfig,
  type StoryChapterConfig,
  type StorySectionConfig,
  type WardrobeOutfitSlot,
  type WardrobeSectionConfig,
} from '../src/config/site.config';
import { ART_GALLERY_ITEMS } from '../src/data/artGallery';
import { sanitizeBgmUrl } from '../src/utils/bgm';
import type {
  ArtGalleryCategory,
  ArtGalleryEntry,
  DeviceTag,
  EventCategory,
  EventEntry,
  EventStatus,
  FanNote,
  FanNoteColor,
  FanNoteSticker,
  GachaPrize,
  GachaRewardType,
  GachaTier,
  Product,
  ProductOptionGroup,
  ProductZone,
} from '../src/types';
import { hashPassword, sanitizeExternalUrl, sanitizeMediaUrl } from './security';
import type { Env } from './types';

let bootstrappedAdmin = false;
let initializedArtGallery = false;
let initializedProductDownloadCol = false;
let initializedGacha = false;
let initializedFanNotes = false;
let initializedEvents = false;

export async function ensureProductDownloadColumn(db: D1Database): Promise<void> {
  if (initializedProductDownloadCol) return;
  const cols = await db.prepare('PRAGMA table_info(products)').all<{ name: string }>();
  const hasCol = (cols.results || []).some((c) => c.name === 'allow_download');
  if (!hasCol) {
    await db
      .prepare('ALTER TABLE products ADD COLUMN allow_download INTEGER NOT NULL DEFAULT 0')
      .run();
  }
  initializedProductDownloadCol = true;
}

export async function ensureAdminBootstrapped(env: Env): Promise<void> {
  if (bootstrappedAdmin) return;
  const countRow = await env.DB.prepare('SELECT COUNT(*) as cnt FROM admin_users').first<{
    cnt: number;
  }>();
  if ((countRow?.cnt ?? 0) > 0) {
    bootstrappedAdmin = true;
    return;
  }
  const username = env.ADMIN_BOOTSTRAP_USERNAME?.trim() || 'admin';
  const password = env.ADMIN_BOOTSTRAP_PASSWORD?.trim();
  if (password && password.length >= 8) {
    const passwordHash = await hashPassword(password);
    await env.DB.prepare(
      'INSERT OR IGNORE INTO admin_users (username, password_hash) VALUES (?, ?)'
    )
      .bind(username, passwordHash)
      .run();
    bootstrappedAdmin = true;
  }
}

function mergeAndSanitizeHomeZones(
  raw: Partial<HomeZonesSectionConfig> | undefined,
  base: HomeZonesSectionConfig
): HomeZonesSectionConfig {
  const rawCards = Array.isArray(raw?.cards) ? raw.cards : [];
  const cards: HomeZoneCardConfig[] = base.cards.map((defCard) => {
    const found = rawCards.find((c) => c && c.key === defCard.key);
    if (!found) return structuredClone(defCard);
    const previewImg = sanitizeMediaUrl(found.previewImageUrl) || defCard.previewImageUrl;
    const iconImg = sanitizeMediaUrl(found.iconUrl) || defCard.iconUrl;
    const allowedTargets = new Set([
      '/shop',
      '/shop?zone=preorder',
      '/shop?zone=sale',
      '/shop?zone=giveaway',
      '/wallpapers',
      '/gacha',
      '/story',
      '/gallery',
    ]);
    const rawTarget = typeof found.targetUrl === 'string' ? found.targetUrl.trim() : '';
    const targetUrl = allowedTargets.has(rawTarget) ? rawTarget : defCard.targetUrl;
    return {
      key: defCard.key,
      enabled: found.enabled !== undefined ? Boolean(found.enabled) : defCard.enabled,
      title: String(found.title ?? defCard.title).trim().slice(0, 80) || defCard.title,
      description: String(found.description ?? defCard.description).trim().slice(0, 260),
      descriptionMobile: String(
        found.descriptionMobile ?? found.description ?? defCard.descriptionMobile
      )
        .trim()
        .slice(0, 140),
      ctaText: String(found.ctaText ?? defCard.ctaText).trim().slice(0, 60) || defCard.ctaText,
      previewImageUrl: previewImg,
      previewFit: found.previewFit === 'contain' ? 'contain' : 'cover',
      iconUrl: iconImg,
      ...(targetUrl ? { targetUrl } : {}),
    };
  });

  const tb = raw?.trackBanner;
  const defTb = base.trackBanner;
  return {
    eyebrow: String(raw?.eyebrow ?? base.eyebrow).trim().slice(0, 80) || base.eyebrow,
    heading: String(raw?.heading ?? base.heading).trim().slice(0, 140),
    cards,
    trackBanner: {
      enabled: tb?.enabled !== undefined ? Boolean(tb.enabled) : defTb.enabled,
      chibiImageUrl: sanitizeMediaUrl(tb?.chibiImageUrl) || defTb.chibiImageUrl,
      textDesktop:
        String(tb?.textDesktop ?? defTb.textDesktop).trim().slice(0, 200) || defTb.textDesktop,
      textMobile:
        String(tb?.textMobile ?? defTb.textMobile).trim().slice(0, 100) || defTb.textMobile,
      ctaText: String(tb?.ctaText ?? defTb.ctaText).trim().slice(0, 60) || defTb.ctaText,
    },
  };
}

function mergeAndSanitizeStory(
  raw: Partial<StorySectionConfig> | undefined,
  base: StorySectionConfig
): StorySectionConfig {
  const rawChapters =
    Array.isArray(raw?.chapters) && raw.chapters.length > 0 ? raw.chapters : base.chapters;
  const chapters: StoryChapterConfig[] = rawChapters.slice(0, 16).map((ch, idx) => {
    const fb = base.chapters[idx] || base.chapters[base.chapters.length - 1];
    const tint =
      typeof ch?.tint === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(ch.tint.trim())
        ? ch.tint.trim()
        : fb.tint;
    return {
      id: String(ch?.id || `ch-${idx + 1}`).trim().slice(0, 36),
      numberLabel:
        String(ch?.numberLabel ?? String(idx + 1).padStart(2, '0'))
          .trim()
          .slice(0, 10) || String(idx + 1).padStart(2, '0'),
      tint,
      title: String(ch?.title ?? fb.title).trim().slice(0, 140) || `บทที่ ${idx + 1}`,
      body: String(ch?.body ?? fb.body).trim().slice(0, 1600),
      imageUrl: sanitizeMediaUrl(ch?.imageUrl) || fb.imageUrl,
      imageFit: ch?.imageFit === 'contain' ? 'contain' : 'cover',
    };
  });

  const rawQuals = Array.isArray(raw?.qualifications) ? raw.qualifications : base.qualifications;
  const qualifications = rawQuals
    .map((q) => String(q || '').trim().slice(0, 260))
    .filter(Boolean)
    .slice(0, 16);

  return {
    eyebrow: String(raw?.eyebrow ?? base.eyebrow).trim().slice(0, 80) || base.eyebrow,
    heading: String(raw?.heading ?? base.heading).trim().slice(0, 160) || base.heading,
    intro: String(raw?.intro ?? base.intro).trim().slice(0, 800),
    heroImageUrl: sanitizeMediaUrl(raw?.heroImageUrl) || base.heroImageUrl,
    heroImageFit: raw?.heroImageFit === 'contain' ? 'contain' : 'cover',
    chapters,
    certEyebrow:
      String(raw?.certEyebrow ?? base.certEyebrow).trim().slice(0, 100) || base.certEyebrow,
    certHeading:
      String(raw?.certHeading ?? base.certHeading).trim().slice(0, 140) || base.certHeading,
    certDescription: String(raw?.certDescription ?? base.certDescription).trim().slice(0, 600),
    qualifications: Array.isArray(raw?.qualifications) ? qualifications : base.qualifications,
    certPreviewImageUrl:
      sanitizeMediaUrl(raw?.certPreviewImageUrl) || base.certPreviewImageUrl,
    certFullImageUrl: sanitizeMediaUrl(raw?.certFullImageUrl) || base.certFullImageUrl,
    allowCertDownload:
      raw?.allowCertDownload !== undefined
        ? Boolean(raw.allowCertDownload)
        : base.allowCertDownload,
    certDownloadLabel:
      String(raw?.certDownloadLabel ?? base.certDownloadLabel).trim().slice(0, 80) ||
      base.certDownloadLabel,
    certZoomLabel:
      String(raw?.certZoomLabel ?? base.certZoomLabel).trim().slice(0, 80) || base.certZoomLabel,
    discordCtaLabel:
      String(raw?.discordCtaLabel ?? base.discordCtaLabel).trim().slice(0, 90) ||
      base.discordCtaLabel,
    shopCtaLabel:
      String(raw?.shopCtaLabel ?? base.shopCtaLabel).trim().slice(0, 80) || base.shopCtaLabel,
    teaserEyebrow:
      String(raw?.teaserEyebrow ?? base.teaserEyebrow).trim().slice(0, 80) || base.teaserEyebrow,
    teaserQuote:
      String(raw?.teaserQuote ?? base.teaserQuote).trim().slice(0, 260) || base.teaserQuote,
    teaserSubtitle:
      String(raw?.teaserSubtitle ?? base.teaserSubtitle).trim().slice(0, 320) || base.teaserSubtitle,
    teaserCtaLabel:
      String(raw?.teaserCtaLabel ?? base.teaserCtaLabel).trim().slice(0, 80) || base.teaserCtaLabel,
    teaserImageUrl: sanitizeMediaUrl(raw?.teaserImageUrl) || base.teaserImageUrl,
  };
}

function mergeAndSanitizeWardrobe(
  raw: Partial<WardrobeSectionConfig> | undefined,
  base: WardrobeSectionConfig
): WardrobeSectionConfig {
  const rawOutfits =
    Array.isArray(raw?.outfits) && raw.outfits.length > 0 ? raw.outfits : base.outfits;

  const outfits: WardrobeOutfitSlot[] = rawOutfits.slice(0, 24).map((slot, idx) => {
    const fallback = base.outfits[idx] || base.outfits[base.outfits.length - 1];
    const unlocked = slot?.unlocked !== undefined ? Boolean(slot.unlocked) : fallback.unlocked;
    const rawMain = typeof slot?.mainImageUrl === 'string' ? slot.mainImageUrl.trim() : '';
    const mainImageUrl = rawMain
      ? sanitizeMediaUrl(rawMain) || (unlocked ? fallback.mainImageUrl : '')
      : unlocked && !slot
        ? fallback.mainImageUrl
        : '';

    const galleryUrls = Array.isArray(slot?.galleryUrls)
      ? slot.galleryUrls
          .map((u) => sanitizeMediaUrl(String(u || '').trim()))
          .filter((u): u is string => Boolean(u))
          .slice(0, 12)
      : [];

    const highlights = Array.isArray(slot?.highlights)
      ? slot.highlights
          .map((h) => String(h || '').trim().slice(0, 240))
          .filter(Boolean)
          .slice(0, 12)
      : [];

    const palette = Array.isArray(slot?.palette)
      ? slot.palette
          .map((c) => String(c || '').trim())
          .filter((c) => /^#[0-9a-fA-F]{3,8}$/.test(c))
          .slice(0, 6)
      : fallback.palette;

    return {
      id: String(slot?.id || `outfit-${idx + 1}`).trim().slice(0, 48),
      unlocked,
      badge:
        String(slot?.badge ?? fallback.badge).trim().slice(0, 80) ||
        (unlocked ? `OUTFIT ${String(idx + 1).padStart(2, '0')}` : `LOCKED · OUTFIT ${String(idx + 1).padStart(2, '0')}`),
      title: String(slot?.title ?? fallback.title).trim().slice(0, 120) || `ชุดลำดับที่ ${idx + 1}`,
      subtitle: String(slot?.subtitle ?? '').trim().slice(0, 180),
      concept: String(slot?.concept ?? '').trim().slice(0, 1500),
      highlights,
      mainImageUrl,
      galleryUrls,
      imageFit: slot?.imageFit === 'cover' ? 'cover' : 'contain',
      palette,
      designerCredit: String(slot?.designerCredit ?? '').trim().slice(0, 160),
      lockedHint:
        String(slot?.lockedHint ?? fallback.lockedHint ?? '').trim().slice(0, 300) ||
        'กำลังอยู่ในขั้นตอนตัดเย็บในห้องหอ โปรดรอติดตามการปลดล็อกเร็วๆ นี้',
    };
  });

  return {
    eyebrow: String(raw?.eyebrow ?? base.eyebrow).trim().slice(0, 80) || base.eyebrow,
    heading: String(raw?.heading ?? base.heading).trim().slice(0, 140) || base.heading,
    description: String(raw?.description ?? base.description).trim().slice(0, 400),
    outfits,
  };
}

function sanitizeHexColor(raw: unknown, fallback: string): string {
  if (typeof raw !== 'string') return fallback;
  const trimmed = raw.trim();
  return /^#[0-9a-fA-F]{3,8}$/.test(trimmed) ? trimmed : fallback;
}

function sanitizeGachaCopy(
  raw: Partial<GachaCopyConfig> | undefined,
  base: GachaCopyConfig
): GachaCopyConfig {
  const out = { ...base };
  if (!raw || typeof raw !== 'object') return out;
  for (const key of Object.keys(base) as Array<keyof GachaCopyConfig>) {
    const val = raw[key];
    if (typeof val === 'string') {
      const trimmed = val.trim().slice(0, 320);
      out[key] = trimmed || base[key];
    }
  }
  return out;
}

function mergeAndSanitizeGacha(
  raw: Partial<GachaSectionConfig> | undefined,
  base: GachaSectionConfig
): GachaSectionConfig {
  const singlePrice = Math.max(0, Math.min(100000, Math.floor(Number(raw?.singlePrice ?? base.singlePrice) || 0)));
  const tenPrice = Math.max(0, Math.min(1000000, Math.floor(Number(raw?.tenPrice ?? base.tenPrice) || 0)));
  const tenTicketCost = Math.max(1, Math.min(100, Math.floor(Number(raw?.tenTicketCost ?? base.tenTicketCost) || 10)));
  const pityThreshold = Math.max(1, Math.min(200, Math.floor(Number(raw?.pityThreshold ?? base.pityThreshold) || 10)));
  const claimShippingFee = Math.max(0, Math.min(5000, Math.floor(Number(raw?.claimShippingFee ?? base.claimShippingFee) || 0)));

  const ssrRate = Math.max(0, Math.min(100, Number(raw?.tiers?.ssr?.rate ?? base.tiers.ssr.rate) || 0));
  const rRate = Math.max(0, Math.min(100, Number(raw?.tiers?.r?.rate ?? base.tiers.r.rate) || 0));
  const nRate = Math.max(0, Math.min(100, Number(raw?.tiers?.n?.rate ?? base.tiers.n.rate) || 0));

  const rawPacks = Array.isArray(raw?.packs) && raw.packs.length > 0 ? raw.packs : base.packs;
  const packs: GachaTicketPackConfig[] = rawPacks.slice(0, 12).map((p, idx) => ({
    id: String(p?.id || `pack-${idx + 1}`).trim().slice(0, 36),
    label:
      String(p?.label || `แพ็กตั๋วที่ ${idx + 1}`).trim().slice(0, 80) || `แพ็กตั๋วที่ ${idx + 1}`,
    tickets: Math.max(1, Math.min(500, Math.floor(Number(p?.tickets) || 1))),
    price: Math.max(0, Math.min(1000000, Math.floor(Number(p?.price) || 0))),
    badge: p?.badge ? String(p.badge).trim().slice(0, 24) : undefined,
  }));

  const rawRules = Array.isArray(raw?.rules) ? raw.rules : base.rules;
  const rules = rawRules
    .map((r) => String(r || '').trim().slice(0, 350))
    .filter(Boolean)
    .slice(0, 20);

  return {
    navLabel: String(raw?.navLabel ?? base.navLabel).trim().slice(0, 40) || base.navLabel,
    eyebrow: String(raw?.eyebrow ?? base.eyebrow).trim().slice(0, 80) || base.eyebrow,
    heading: String(raw?.heading ?? base.heading).trim().slice(0, 140) || base.heading,
    leadIdle: String(raw?.leadIdle ?? base.leadIdle).trim().slice(0, 350) || base.leadIdle,
    leadDrawing: String(raw?.leadDrawing ?? base.leadDrawing).trim().slice(0, 240) || base.leadDrawing,
    leadRepeat: String(raw?.leadRepeat ?? base.leadRepeat).trim().slice(0, 350) || base.leadRepeat,
    closingWhisper:
      String(raw?.closingWhisper ?? base.closingWhisper).trim().slice(0, 240),
    machineImageUrl: raw?.machineImageUrl ? sanitizeMediaUrl(raw.machineImageUrl) : null,
    machineWidth: Math.max(
      120,
      Math.min(560, Math.floor(Number(raw?.machineWidth ?? base.machineWidth) || 210))
    ),
    showMachine: raw?.showMachine !== undefined ? Boolean(raw.showMachine) : base.showMachine,
    stageCenterpieceMode:
      raw?.stageCenterpieceMode === 'orb' ? 'orb' : 'card_pack',
    drawAnimationMode:
      raw?.drawAnimationMode === 'graveyard'
        ? 'graveyard'
        : raw?.drawAnimationMode === 'none'
          ? 'none'
          : 'card_pack',
    packCoverImageUrl: raw?.packCoverImageUrl ? sanitizeMediaUrl(raw.packCoverImageUrl) : null,
    packPrimaryColor: sanitizeHexColor(raw?.packPrimaryColor, base.packPrimaryColor),
    autoTearPack: raw?.autoTearPack !== undefined ? Boolean(raw.autoTearPack) : base.autoTearPack,
    enableSsrCutscene:
      raw?.enableSsrCutscene !== undefined
        ? Boolean(raw.enableSsrCutscene)
        : base.enableSsrCutscene,
    ssrCutsceneVideoUrl:
      raw?.ssrCutsceneVideoUrl === null
        ? null
        : sanitizeMediaUrl(raw?.ssrCutsceneVideoUrl) || base.ssrCutsceneVideoUrl,
    characterImageUrl:
      sanitizeMediaUrl(raw?.characterImageUrl) || base.characterImageUrl,
    showCharacter:
      raw?.showCharacter !== undefined ? Boolean(raw.showCharacter) : base.showCharacter,
    characterMoodyFilter:
      raw?.characterMoodyFilter !== undefined
        ? Boolean(raw.characterMoodyFilter)
        : base.characterMoodyFilter,
    emblemImageUrl:
      sanitizeMediaUrl(raw?.emblemImageUrl) || base.emblemImageUrl,
    showMagicCircle:
      raw?.showMagicCircle !== undefined ? Boolean(raw.showMagicCircle) : base.showMagicCircle,
    stageBackgroundImageUrl: raw?.stageBackgroundImageUrl
      ? sanitizeMediaUrl(raw.stageBackgroundImageUrl)
      : null,
    stageBackgroundOpacity: Math.max(
      5,
      Math.min(100, Math.round(Number(raw?.stageBackgroundOpacity ?? base.stageBackgroundOpacity) || 35))
    ),
    showChains: raw?.showChains !== undefined ? Boolean(raw.showChains) : base.showChains,
    showAtmosphere:
      raw?.showAtmosphere !== undefined ? Boolean(raw.showAtmosphere) : base.showAtmosphere,
    showGraveyardScene:
      raw?.showGraveyardScene !== undefined
        ? Boolean(raw.showGraveyardScene)
        : base.showGraveyardScene,
    ticketLabel:
      String(raw?.ticketLabel ?? base.ticketLabel).trim().slice(0, 40) || base.ticketLabel,
    pull1Label:
      String(raw?.pull1Label ?? base.pull1Label).trim().slice(0, 40) || base.pull1Label,
    pull10Label:
      String(raw?.pull10Label ?? base.pull10Label).trim().slice(0, 40) || base.pull10Label,
    tenTicketCost,
    topupButtonLabel:
      String(raw?.topupButtonLabel ?? base.topupButtonLabel).trim().slice(0, 80) ||
      base.topupButtonLabel,
    pityLabelTemplate:
      String(raw?.pityLabelTemplate ?? base.pityLabelTemplate).trim().slice(0, 180) ||
      base.pityLabelTemplate,
    stageAgeNotice:
      String(raw?.stageAgeNotice ?? base.stageAgeNotice).trim().slice(0, 180),
    resultEyebrowSingle:
      String(raw?.resultEyebrowSingle ?? base.resultEyebrowSingle).trim().slice(0, 60) ||
      base.resultEyebrowSingle,
    resultEyebrowMulti:
      String(raw?.resultEyebrowMulti ?? base.resultEyebrowMulti).trim().slice(0, 60) ||
      base.resultEyebrowMulti,
    tabRatesLabel:
      String(raw?.tabRatesLabel ?? base.tabRatesLabel).trim().slice(0, 50) || base.tabRatesLabel,
    tabHistoryLabel:
      String(raw?.tabHistoryLabel ?? base.tabHistoryLabel).trim().slice(0, 50) ||
      base.tabHistoryLabel,
    tabRulesLabel:
      String(raw?.tabRulesLabel ?? base.tabRulesLabel).trim().slice(0, 50) || base.tabRulesLabel,
    ratesFootnote:
      String(raw?.ratesFootnote ?? base.ratesFootnote).trim().slice(0, 350),
    singlePrice,
    tenPrice,
    pityThreshold,
    claimShippingFee,
    allowTrialDraw:
      raw?.allowTrialDraw !== undefined ? Boolean(raw.allowTrialDraw) : base.allowTrialDraw,
    showDemoBanner:
      raw?.showDemoBanner !== undefined ? Boolean(raw.showDemoBanner) : base.showDemoBanner,
    demoBannerText:
      String(raw?.demoBannerText ?? base.demoBannerText).trim().slice(0, 240) || base.demoBannerText,
    tiers: {
      ssr: {
        label: String(raw?.tiers?.ssr?.label ?? base.tiers.ssr.label).trim().slice(0, 12) || 'SSR',
        name: String(raw?.tiers?.ssr?.name ?? base.tiers.ssr.name).trim().slice(0, 80) || base.tiers.ssr.name,
        rate: Math.round(ssrRate * 100) / 100,
        color: sanitizeHexColor(raw?.tiers?.ssr?.color, base.tiers.ssr.color),
        resultTitle:
          String(raw?.tiers?.ssr?.resultTitle ?? base.tiers.ssr.resultTitle).trim().slice(0, 140) ||
          base.tiers.ssr.resultTitle,
        resultSubtitle:
          String(raw?.tiers?.ssr?.resultSubtitle ?? base.tiers.ssr.resultSubtitle)
            .trim()
            .slice(0, 200) || base.tiers.ssr.resultSubtitle,
      },
      r: {
        label: String(raw?.tiers?.r?.label ?? base.tiers.r.label).trim().slice(0, 12) || 'R',
        name: String(raw?.tiers?.r?.name ?? base.tiers.r.name).trim().slice(0, 80) || base.tiers.r.name,
        rate: Math.round(rRate * 100) / 100,
        color: sanitizeHexColor(raw?.tiers?.r?.color, base.tiers.r.color),
        resultTitle:
          String(raw?.tiers?.r?.resultTitle ?? base.tiers.r.resultTitle).trim().slice(0, 140) ||
          base.tiers.r.resultTitle,
        resultSubtitle:
          String(raw?.tiers?.r?.resultSubtitle ?? base.tiers.r.resultSubtitle)
            .trim()
            .slice(0, 200) || base.tiers.r.resultSubtitle,
      },
      n: {
        label: String(raw?.tiers?.n?.label ?? base.tiers.n.label).trim().slice(0, 12) || 'N',
        name: String(raw?.tiers?.n?.name ?? base.tiers.n.name).trim().slice(0, 80) || base.tiers.n.name,
        rate: Math.round(nRate * 100) / 100,
        color: sanitizeHexColor(raw?.tiers?.n?.color, base.tiers.n.color),
        resultTitle:
          String(raw?.tiers?.n?.resultTitle ?? base.tiers.n.resultTitle).trim().slice(0, 140) ||
          base.tiers.n.resultTitle,
        resultSubtitle:
          String(raw?.tiers?.n?.resultSubtitle ?? base.tiers.n.resultSubtitle)
            .trim()
            .slice(0, 200) || base.tiers.n.resultSubtitle,
      },
    },
    packs: packs.length > 0 ? packs : base.packs,
    showAutoPriceRule:
      raw?.showAutoPriceRule !== undefined ? Boolean(raw.showAutoPriceRule) : base.showAutoPriceRule,
    rules: Array.isArray(raw?.rules) ? rules : base.rules,
    showWarningBox:
      raw?.showWarningBox !== undefined ? Boolean(raw.showWarningBox) : base.showWarningBox,
    warningTitle:
      String(raw?.warningTitle ?? base.warningTitle).trim().slice(0, 80) || base.warningTitle,
    warningBody:
      String(raw?.warningBody ?? base.warningBody).trim().slice(0, 450) || base.warningBody,
    closedTitle:
      String(raw?.closedTitle ?? base.closedTitle).trim().slice(0, 140) || base.closedTitle,
    closedDescription:
      String(raw?.closedDescription ?? base.closedDescription).trim().slice(0, 350) ||
      base.closedDescription,
    copy: sanitizeGachaCopy(raw?.copy, base.copy),
  };
}

export async function getMergedSiteConfig(db: D1Database, envSiteUrl?: string): Promise<SiteConfig> {
  const base: SiteConfig = structuredClone(DEFAULT_SITE_CONFIG);
  if (envSiteUrl && !envSiteUrl.includes('localhost')) {
    base.siteUrl = envSiteUrl;
  }

  try {
    const row = await db
      .prepare("SELECT value FROM site_settings WHERE key = 'site_config'")
      .first<{ value: string }>();
    if (!row?.value) return base;

    const overrides = JSON.parse(row.value) as Partial<SiteConfig>;
    const rawSocials =
      Array.isArray(overrides.socials) && overrides.socials.length > 0
        ? overrides.socials
        : base.socials;
    return {
      siteUrl:
        overrides.siteUrl && !overrides.siteUrl.includes('localhost')
          ? overrides.siteUrl
          : base.siteUrl,
      brand: { ...base.brand, ...(overrides.brand || {}) },
      ageGate: { ...base.ageGate, ...(overrides.ageGate || {}) },
      payment: { ...base.payment, ...(overrides.payment || {}) },
      contact: { ...base.contact, ...(overrides.contact || {}) },
      features: { ...base.features, ...(overrides.features || {}) },
      artArchive: { ...base.artArchive, ...(overrides.artArchive || {}) },
      bgm: { ...base.bgm, ...(overrides.bgm || {}) },
      homeZones: mergeAndSanitizeHomeZones(overrides.homeZones, base.homeZones),
      story: mergeAndSanitizeStory(overrides.story, base.story),
      wardrobe: mergeAndSanitizeWardrobe(overrides.wardrobe, base.wardrobe),
      gacha: mergeAndSanitizeGacha(overrides.gacha, base.gacha),
      socials: rawSocials.map((s) => ({
        ...s,
        url: s.url === '#' ? '' : s.url || '',
      })),
    };
  } catch {
    return base;
  }
}

export async function saveSiteConfigOverrides(
  db: D1Database,
  config: Partial<SiteConfig>
): Promise<void> {
  const base = await getMergedSiteConfig(db);
  const sanitized: SiteConfig = {
    siteUrl: typeof config.siteUrl === 'string' ? config.siteUrl : base.siteUrl,
    brand: { ...base.brand, ...(config.brand || {}) },
    ageGate: { ...base.ageGate, ...(config.ageGate || {}) },
    payment: { ...base.payment, ...(config.payment || {}) },
    contact: { ...base.contact, ...(config.contact || {}) },
    features: { ...base.features, ...(config.features || {}) },
    artArchive: {
      eyebrow:
        String(config.artArchive?.eyebrow ?? base.artArchive.eyebrow).trim().slice(0, 80) ||
        base.artArchive.eyebrow,
      heading:
        String(config.artArchive?.heading ?? base.artArchive.heading).trim().slice(0, 140) ||
        base.artArchive.heading,
      description: String(config.artArchive?.description ?? base.artArchive.description)
        .trim()
        .slice(0, 400),
      termsTitle:
        String(config.artArchive?.termsTitle ?? base.artArchive.termsTitle).trim().slice(0, 120) ||
        base.artArchive.termsTitle,
      termsBody: String(config.artArchive?.termsBody ?? base.artArchive.termsBody)
        .trim()
        .slice(0, 600),
    },
    bgm: {
      enabled: config.bgm?.enabled !== undefined ? Boolean(config.bgm.enabled) : base.bgm.enabled,
      youtubeUrl: sanitizeBgmUrl(config.bgm?.youtubeUrl ?? base.bgm.youtubeUrl),
      title:
        String(config.bgm?.title ?? base.bgm.title).trim().slice(0, 120) || base.bgm.title,
      volume: Math.max(0, Math.min(100, Math.round(Number(config.bgm?.volume ?? base.bgm.volume) || 35))),
      startSeconds: Math.max(
        0,
        Math.min(86400, Math.floor(Number(config.bgm?.startSeconds ?? base.bgm.startSeconds) || 0))
      ),
    },
    homeZones: config.homeZones
      ? mergeAndSanitizeHomeZones(config.homeZones, base.homeZones)
      : base.homeZones,
    story: config.story ? mergeAndSanitizeStory(config.story, base.story) : base.story,
    wardrobe: config.wardrobe
      ? mergeAndSanitizeWardrobe(config.wardrobe, base.wardrobe)
      : base.wardrobe,
    gacha: config.gacha ? mergeAndSanitizeGacha(config.gacha, base.gacha) : base.gacha,
    socials: Array.isArray(config.socials) ? structuredClone(config.socials) : base.socials,
  };
  const safeSiteUrl = sanitizeExternalUrl(sanitized.siteUrl);
  if (!safeSiteUrl || safeSiteUrl.includes('localhost')) {
    sanitized.siteUrl = DEFAULT_SITE_CONFIG.siteUrl;
  } else {
    sanitized.siteUrl = safeSiteUrl.replace(/\/+$/, '');
  }
  sanitized.brand.logoUrl = sanitizeMediaUrl(sanitized.brand.logoUrl);
  sanitized.brand.heroCharacterImageUrl = sanitizeMediaUrl(sanitized.brand.heroCharacterImageUrl);
  sanitized.payment.qrImageUrl = sanitizeMediaUrl(sanitized.payment.qrImageUrl);
  sanitized.contact.primaryChannelUrl = sanitizeExternalUrl(sanitized.contact.primaryChannelUrl);
  sanitized.payment.shippingFee = Math.max(0, Math.floor(Number(sanitized.payment.shippingFee) || 0));
  sanitized.ageGate.persistence =
    sanitized.ageGate.persistence === 'session' ? 'session' : '30days';
  if (Array.isArray(sanitized.socials)) {
    sanitized.socials = sanitized.socials.map((s) => ({
      ...s,
      url: sanitizeExternalUrl(s.url),
    }));
  }
  await db
    .prepare(
      `INSERT INTO site_settings (key, value, updated_at)
       VALUES ('site_config', ?, datetime('now'))
       ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')`
    )
    .bind(JSON.stringify(sanitized))
    .run();
}

export interface ProductDbRow {
  id: number;
  slug: string;
  name: string;
  zone: string;
  category_id: number | null;
  category_name: string | null;
  price: number;
  images_json: string;
  description: string;
  options_json: string;
  stock: number | null;
  preorder_close_at: string | null;
  estimated_ship_at: string | null;
  download_file_key: string | null;
  download_filename: string | null;
  device_tag: string | null;
  allow_download?: number;
  is_featured: number;
  is_active: number;
  is_demo: number;
  created_at: string;
  updated_at: string;
}

export function mapProductRow(row: ProductDbRow): Product {
  let images: string[] = [];
  let options: ProductOptionGroup[] = [];
  try {
    const parsed = JSON.parse(row.images_json);
    if (Array.isArray(parsed)) images = parsed;
  } catch {
    images = [];
  }
  try {
    const parsed = JSON.parse(row.options_json);
    if (Array.isArray(parsed)) options = parsed;
  } catch {
    options = [];
  }

  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    zone: row.zone as ProductZone,
    category_id: row.category_id,
    category_name: row.category_name || 'ไม่ระบุประเภท',
    price: Number(row.price) || 0,
    images,
    description: row.description || '',
    options,
    stock: row.stock === null || row.stock === undefined ? null : Number(row.stock),
    preorder_close_at: row.preorder_close_at || null,
    estimated_ship_at: row.estimated_ship_at || null,
    download_file_key: row.download_file_key || null,
    download_filename: row.download_filename || null,
    device_tag: (row.device_tag as DeviceTag) || null,
    allow_download: Boolean(row.allow_download),
    is_featured: Boolean(row.is_featured),
    is_active: Boolean(row.is_active),
    is_demo: Boolean(row.is_demo),
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export function isPreorderClosed(preorderCloseAt: string | null): boolean {
  if (!preorderCloseAt) return false;
  const closeMs = Date.parse(preorderCloseAt);
  if (Number.isNaN(closeMs)) return false;
  return Date.now() > closeMs;
}

export interface ArtGalleryDbRow {
  id: number;
  slug: string | null;
  title: string;
  category: string;
  image_url: string;
  fit: string;
  download_url: string | null;
  allow_download?: number;
  sort_order: number;
  is_active: number;
}

export function mapArtGalleryRow(row: ArtGalleryDbRow): ArtGalleryEntry {
  const validCategories = new Set<ArtGalleryCategory>(['promo', 'character', 'chibi', 'community']);
  const category = validCategories.has(row.category as ArtGalleryCategory)
    ? (row.category as ArtGalleryCategory)
    : 'promo';
  return {
    id: Number(row.id),
    slug: row.slug || null,
    title: String(row.title || ''),
    category,
    image_url: String(row.image_url || ''),
    fit: row.fit === 'contain' ? 'contain' : 'cover',
    download_url: row.download_url ? String(row.download_url) : null,
    allow_download: Boolean(row.allow_download),
    sort_order: Number(row.sort_order) || 0,
    is_active: Boolean(row.is_active),
  };
}

export async function ensureArtGalleryInitialized(db: D1Database): Promise<void> {
  if (initializedArtGallery) return;

  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS art_gallery_items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        slug TEXT UNIQUE,
        title TEXT NOT NULL,
        category TEXT NOT NULL DEFAULT 'promo' CHECK (category IN ('promo', 'character', 'chibi', 'community')),
        image_url TEXT NOT NULL,
        fit TEXT NOT NULL DEFAULT 'cover' CHECK (fit IN ('cover', 'contain')),
        download_url TEXT,
        allow_download INTEGER NOT NULL DEFAULT 0,
        sort_order INTEGER NOT NULL DEFAULT 0,
        is_active INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
      )`
    )
    .run();

  const cols = await db.prepare('PRAGMA table_info(art_gallery_items)').all<{ name: string }>();
  const hasAllowDownload = (cols.results || []).some((c) => c.name === 'allow_download');
  if (!hasAllowDownload) {
    await db
      .prepare(
        'ALTER TABLE art_gallery_items ADD COLUMN allow_download INTEGER NOT NULL DEFAULT 0'
      )
      .run();
  }

  await db
    .prepare(
      'CREATE INDEX IF NOT EXISTS idx_art_gallery_sort ON art_gallery_items(is_active, category, sort_order, id)'
    )
    .run();

  const seededFlag = await db
    .prepare("SELECT value FROM site_settings WHERE key = 'art_gallery_seeded'")
    .first<{ value: string }>();

  if (seededFlag?.value !== '1') {
    const countRow = await db
      .prepare('SELECT COUNT(*) as cnt FROM art_gallery_items')
      .first<{ cnt: number }>();

    if ((countRow?.cnt ?? 0) === 0 && ART_GALLERY_ITEMS.length > 0) {
      const statements = ART_GALLERY_ITEMS.map((item, idx) =>
        db
          .prepare(
            `INSERT OR IGNORE INTO art_gallery_items (
              slug, title, category, image_url, fit, download_url, sort_order, is_active
            ) VALUES (?, ?, ?, ?, ?, ?, ?, 1)`
          )
          .bind(
            item.id,
            item.title,
            item.category,
            item.src,
            item.fit,
            item.downloadUrl || null,
            idx + 1
          )
      );
      await db.batch(statements);
    }

    await db
      .prepare(
        `INSERT INTO site_settings (key, value, updated_at)
         VALUES ('art_gallery_seeded', '1', datetime('now'))
         ON CONFLICT(key) DO UPDATE SET value = '1', updated_at = datetime('now')`
      )
      .run();
  }

  initializedArtGallery = true;
}

export async function seedMissingDefaultArtGallery(db: D1Database): Promise<number> {
  await ensureArtGalleryInitialized(db);
  const beforeRow = await db
    .prepare('SELECT COUNT(*) as cnt FROM art_gallery_items')
    .first<{ cnt: number }>();
  const maxOrderRow = await db
    .prepare('SELECT COALESCE(MAX(sort_order), 0) as max_sort FROM art_gallery_items')
    .first<{ max_sort: number }>();
  const baseSort = Number(maxOrderRow?.max_sort) || 0;

  const statements = ART_GALLERY_ITEMS.map((item, idx) =>
    db
      .prepare(
        `INSERT OR IGNORE INTO art_gallery_items (
          slug, title, category, image_url, fit, download_url, sort_order, is_active
        ) VALUES (?, ?, ?, ?, ?, ?, ?, 1)`
      )
      .bind(
        item.id,
        item.title,
        item.category,
        item.src,
        item.fit,
        item.downloadUrl || null,
        baseSort + idx + 1
      )
  );
  if (statements.length > 0) {
    await db.batch(statements);
  }

  const afterRow = await db
    .prepare('SELECT COUNT(*) as cnt FROM art_gallery_items')
    .first<{ cnt: number }>();
  return Math.max(0, (afterRow?.cnt ?? 0) - (beforeRow?.cnt ?? 0));
}

export interface GachaPrizeDbRow {
  id: number;
  tier: string;
  name: string;
  description: string;
  image_url: string;
  reward_type: string;
  digital_file_key: string | null;
  digital_filename: string | null;
  weight: number;
  stock: number | null;
  sort_order: number;
  is_active: number;
  is_demo: number;
}

export function mapGachaPrizeRow(row: GachaPrizeDbRow, includeAdminKey = false): GachaPrize {
  const validTiers = new Set<GachaTier>(['ssr', 'r', 'n']);
  const tier: GachaTier = validTiers.has(row.tier as GachaTier) ? (row.tier as GachaTier) : 'n';
  const rewardType: GachaRewardType = row.reward_type === 'digital' ? 'digital' : 'physical';
  const mapped: GachaPrize = {
    id: Number(row.id),
    tier,
    name: String(row.name || ''),
    description: String(row.description || ''),
    image_url: String(row.image_url || ''),
    reward_type: rewardType,
    digital_filename: row.digital_filename ? String(row.digital_filename) : null,
    has_digital_file: Boolean(row.digital_file_key),
    weight: Math.max(1, Number(row.weight) || 100),
    stock: row.stock === null || row.stock === undefined ? null : Math.max(0, Number(row.stock)),
    sort_order: Number(row.sort_order) || 0,
    is_active: Boolean(row.is_active),
    is_demo: Boolean(row.is_demo),
  };
  if (includeAdminKey) {
    mapped.digital_file_key = row.digital_file_key ? String(row.digital_file_key) : null;
  }
  return mapped;
}

const DEFAULT_GACHA_PRIZES_SEED: Array<{
  tier: GachaTier;
  name: string;
  description: string;
  image_url: string;
  reward_type: GachaRewardType;
  weight: number;
  stock: number | null;
  sort_order: number;
}> = [
  {
    tier: 'ssr',
    name: 'สแตนดี้เซวี่ [รุ่นลิมิเต็ด]',
    description: 'สแตนดี้อะคริลิกเจ้าสาวผีรุ่นลิมิเต็ดเฉพาะตู้สุ่มวิญญาณ',
    image_url: '/art/chibi-standee.webp',
    reward_type: 'physical',
    weight: 60,
    stock: 10,
    sort_order: 1,
  },
  {
    tier: 'ssr',
    name: 'ภาพวาดเซ็นมือ [ชิ้นเดียว]',
    description: 'ภาพอาร์ตพร้อมลายเซ็นมือจากเซวี่ มีเพียงชิ้นเดียวในห้องหอ',
    image_url: '/art/promo-gothic-chains.webp',
    reward_type: 'physical',
    weight: 40,
    stock: 1,
    sort_order: 2,
  },
  {
    tier: 'r',
    name: 'พวงกุญแจกุหลาบ [ลายลับ]',
    description: 'พวงกุญแจอะคริลิกลายลับเฉพาะผู้ที่หัวใจเต้นตรงจังหวะ',
    image_url: '/art/chibi-keychain-1.webp',
    reward_type: 'physical',
    weight: 35,
    stock: null,
    sort_order: 3,
  },
  {
    tier: 'r',
    name: 'มูสแพด [ลายพิเศษ]',
    description: 'แผ่นรองเมาส์ลายพิเศษจากห้องหอเจ้าสาวผี',
    image_url: '/art/demo-mousepad.webp',
    reward_type: 'physical',
    weight: 30,
    stock: null,
    sort_order: 4,
  },
  {
    tier: 'r',
    name: 'ชุดสติกเกอร์ [ชุด B]',
    description: 'เซ็ตสติกเกอร์ไดคัทเซวี่ ชุด B สำหรับติดของสะสม',
    image_url: '/art/chibi-hearts.webp',
    reward_type: 'physical',
    weight: 35,
    stock: null,
    sort_order: 5,
  },
  {
    tier: 'n',
    name: 'วอลเปเปอร์ลับ [ชุด A]',
    description: 'ไฟล์วอลเปเปอร์ดิจิทัลความละเอียดสูง ดาวน์โหลดได้ทันทีหลังสุ่มได้',
    image_url: '/art/demo-wallpaper-desktop.webp',
    reward_type: 'digital',
    weight: 34,
    stock: null,
    sort_order: 6,
  },
  {
    tier: 'n',
    name: 'โปสการ์ดดิจิทัล [ใบที่ 1]',
    description: 'โปสการ์ดดิจิทัลที่ระลึกจากห้องหอ ดาวน์โหลดเก็บสะสมได้ทันที',
    image_url: '/art/gallery-cake-card.webp',
    reward_type: 'digital',
    weight: 33,
    stock: null,
    sort_order: 7,
  },
  {
    tier: 'n',
    name: 'ไอคอนโปรไฟล์ [ลายผี]',
    description: 'ไฟล์ภาพโปรไฟล์กรอบวิญญาณเจ้าสาวสำหรับใช้บนโซเชียล',
    image_url: '/art/chibi-bride-profile.webp',
    reward_type: 'digital',
    weight: 33,
    stock: null,
    sort_order: 8,
  },
];

export async function ensureGachaInitialized(db: D1Database): Promise<void> {
  if (initializedGacha) return;

  await db.batch([
    db.prepare(
      `CREATE TABLE IF NOT EXISTS gacha_prizes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        tier TEXT NOT NULL CHECK (tier IN ('ssr', 'r', 'n')),
        name TEXT NOT NULL,
        description TEXT NOT NULL DEFAULT '',
        image_url TEXT NOT NULL DEFAULT '',
        reward_type TEXT NOT NULL DEFAULT 'physical' CHECK (reward_type IN ('physical', 'digital')),
        digital_file_key TEXT,
        digital_filename TEXT,
        weight INTEGER NOT NULL DEFAULT 100,
        stock INTEGER,
        sort_order INTEGER NOT NULL DEFAULT 0,
        is_active INTEGER NOT NULL DEFAULT 1,
        is_demo INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
      )`
    ),
    db.prepare(
      'CREATE INDEX IF NOT EXISTS idx_gacha_prizes_tier_active ON gacha_prizes(tier, is_active, sort_order, id)'
    ),
    db.prepare(
      `CREATE TABLE IF NOT EXISTS gacha_wallets (
        customer_id INTEGER PRIMARY KEY REFERENCES customers(id) ON DELETE CASCADE,
        tickets INTEGER NOT NULL DEFAULT 0,
        pity_count INTEGER NOT NULL DEFAULT 0,
        total_pulls INTEGER NOT NULL DEFAULT 0,
        last_daily_free_date TEXT,
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
      )`
    ),
    db.prepare(
      `CREATE TABLE IF NOT EXISTS gacha_ticket_orders (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        topup_code TEXT NOT NULL UNIQUE,
        customer_id INTEGER NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
        pack_label TEXT NOT NULL,
        tickets_count INTEGER NOT NULL,
        amount INTEGER NOT NULL DEFAULT 0,
        slip_file_key TEXT NOT NULL,
        customer_note TEXT,
        status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
        admin_note TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
      )`
    ),
    db.prepare(
      'CREATE INDEX IF NOT EXISTS idx_gacha_ticket_orders_customer ON gacha_ticket_orders(customer_id, created_at DESC)'
    ),
    db.prepare(
      'CREATE INDEX IF NOT EXISTS idx_gacha_ticket_orders_status ON gacha_ticket_orders(status, created_at DESC)'
    ),
    db.prepare(
      `CREATE TABLE IF NOT EXISTS gacha_draws (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        customer_id INTEGER NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
        prize_id INTEGER REFERENCES gacha_prizes(id) ON DELETE SET NULL,
        tier TEXT NOT NULL CHECK (tier IN ('ssr', 'r', 'n')),
        prize_name TEXT NOT NULL,
        prize_image_url TEXT NOT NULL DEFAULT '',
        reward_type TEXT NOT NULL DEFAULT 'physical' CHECK (reward_type IN ('physical', 'digital')),
        digital_file_key TEXT,
        digital_filename TEXT,
        claim_status TEXT NOT NULL DEFAULT 'unclaimed' CHECK (claim_status IN ('unclaimed', 'claimed', 'digital_ready')),
        claimed_order_code TEXT,
        pull_batch_id TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      )`
    ),
    db.prepare('CREATE INDEX IF NOT EXISTS idx_gacha_draws_customer ON gacha_draws(customer_id, id DESC)'),
    db.prepare('CREATE INDEX IF NOT EXISTS idx_gacha_draws_claim ON gacha_draws(customer_id, claim_status)'),
  ]);

  const walletCols = await db.prepare('PRAGMA table_info(gacha_wallets)').all<{ name: string }>();
  const hasDailyFreeCol = (walletCols.results || []).some((c) => c.name === 'last_daily_free_date');
  if (!hasDailyFreeCol) {
    await db.prepare('ALTER TABLE gacha_wallets ADD COLUMN last_daily_free_date TEXT').run();
  }

  const seededFlag = await db
    .prepare("SELECT value FROM site_settings WHERE key = 'gacha_prizes_seeded'")
    .first<{ value: string }>();

  if (seededFlag?.value !== '1') {
    const cntRow = await db
      .prepare('SELECT COUNT(*) as cnt FROM gacha_prizes')
      .first<{ cnt: number }>();

    if ((cntRow?.cnt ?? 0) === 0) {
      await seedDefaultGachaPrizes(db);
    }

    await db
      .prepare(
        `INSERT INTO site_settings (key, value, updated_at)
         VALUES ('gacha_prizes_seeded', '1', datetime('now'))
         ON CONFLICT(key) DO UPDATE SET value = '1', updated_at = datetime('now')`
      )
      .run();
  }

  initializedGacha = true;
}

export async function seedDefaultGachaPrizes(db: D1Database): Promise<number> {
  const existing = await db.prepare('SELECT name FROM gacha_prizes').all<{ name: string }>();
  const existingNames = new Set((existing.results || []).map((r) => r.name));
  const missing = DEFAULT_GACHA_PRIZES_SEED.filter((p) => !existingNames.has(p.name));
  if (missing.length === 0) return 0;

  const stmts = missing.map((p) =>
    db
      .prepare(
        `INSERT INTO gacha_prizes (
          tier, name, description, image_url, reward_type, weight, stock, sort_order, is_active, is_demo
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, 1)`
      )
      .bind(p.tier, p.name, p.description, p.image_url, p.reward_type, p.weight, p.stock, p.sort_order)
  );
  await db.batch(stmts);
  return missing.length;
}

export const VALID_FAN_NOTE_COLORS = new Set<FanNoteColor>([
  'pink',
  'cream',
  'blue',
  'lavender',
  'gold',
]);

export const VALID_FAN_NOTE_STICKERS = new Set<FanNoteSticker>([
  'rose',
  'butterfly',
  'heart',
  'skull',
  'sparkle',
  'ghost',
  'ring',
  'flame',
]);

export interface FanNoteDbRow {
  id: number;
  author_name: string;
  message: string;
  color: string;
  sticker: string;
  rotation: number;
  likes_count: number;
  is_pinned: number;
  is_hidden: number;
  xevie_reply: string | null;
  created_at: string;
}

export function mapFanNoteRow(row: FanNoteDbRow, includeHidden = false): FanNote {
  const color: FanNoteColor = VALID_FAN_NOTE_COLORS.has(row.color as FanNoteColor)
    ? (row.color as FanNoteColor)
    : 'pink';
  const sticker: FanNoteSticker = VALID_FAN_NOTE_STICKERS.has(row.sticker as FanNoteSticker)
    ? (row.sticker as FanNoteSticker)
    : 'rose';
  const note: FanNote = {
    id: Number(row.id),
    author_name: String(row.author_name || ''),
    message: String(row.message || ''),
    color,
    sticker,
    rotation: Number.isFinite(Number(row.rotation)) ? Number(row.rotation) : 0,
    likes_count: Math.max(0, Number(row.likes_count) || 0),
    is_pinned: Boolean(row.is_pinned),
    xevie_reply: row.xevie_reply ? String(row.xevie_reply) : null,
    created_at: String(row.created_at || ''),
  };
  if (includeHidden) {
    note.is_hidden = Boolean(row.is_hidden);
  }
  return note;
}

export async function ensureFanNotesInitialized(db: D1Database): Promise<void> {
  if (initializedFanNotes) return;

  await db.batch([
    db.prepare(
      `CREATE TABLE IF NOT EXISTS fan_notes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        author_name TEXT NOT NULL,
        message TEXT NOT NULL,
        color TEXT NOT NULL DEFAULT 'pink' CHECK (color IN ('pink', 'cream', 'blue', 'lavender', 'gold')),
        sticker TEXT NOT NULL DEFAULT 'rose' CHECK (sticker IN ('rose', 'butterfly', 'heart', 'skull', 'sparkle', 'ghost', 'ring', 'flame')),
        rotation REAL NOT NULL DEFAULT 0,
        likes_count INTEGER NOT NULL DEFAULT 0,
        is_pinned INTEGER NOT NULL DEFAULT 0,
        is_hidden INTEGER NOT NULL DEFAULT 0,
        xevie_reply TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      )`
    ),
    db.prepare(
      'CREATE INDEX IF NOT EXISTS idx_fan_notes_visible ON fan_notes(is_hidden, is_pinned DESC, id DESC)'
    ),
  ]);

  const seededFlag = await db
    .prepare("SELECT value FROM site_settings WHERE key = 'fan_notes_seeded'")
    .first<{ value: string }>();

  if (seededFlag?.value !== '1') {
    const cntRow = await db
      .prepare('SELECT COUNT(*) as cnt FROM fan_notes')
      .first<{ cnt: number }>();

    if ((cntRow?.cnt ?? 0) === 0) {
      await db
        .prepare(
          `INSERT INTO fan_notes (author_name, message, color, sticker, rotation, likes_count, is_pinned, is_hidden, xevie_reply)
           VALUES (?, ?, ?, ?, ?, ?, ?, 0, NULL)`
        )
        .bind(
          'เซวี่ (Xevie)',
          'ยินดีต้อนรับเข้าสู่บอร์ดโน้ตห้องหอค่า~ ใครแวะมาเยี่ยมเยียน เขียนข้อความหรือฝากกำลังใจแปะไว้ให้เซวี่อ่านได้เลยน้า จะแอบมาเปิดอ่านทุกคืนเลย 🕯️💗',
          'pink',
          'rose',
          -1.4,
          1,
          1
        )
        .run();
    }

    await db
      .prepare(
        `INSERT INTO site_settings (key, value, updated_at)
         VALUES ('fan_notes_seeded', '1', datetime('now'))
         ON CONFLICT(key) DO UPDATE SET value = '1', updated_at = datetime('now')`
      )
      .run();
  }

  initializedFanNotes = true;
}

export const VALID_EVENT_CATEGORIES = new Set<EventCategory>([
  'giveaway',
  'clip',
  'event',
  'announcement',
]);

export const VALID_EVENT_STATUSES = new Set<EventStatus>(['active', 'upcoming', 'ended']);

export interface EventDbRow {
  id: number;
  title: string;
  category: string;
  status: string;
  description: string;
  media_url: string | null;
  video_embed_url: string | null;
  external_url: string | null;
  external_label: string | null;
  event_date_label: string | null;
  is_pinned: number;
  is_active: number;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export function mapEventRow(row: EventDbRow): EventEntry {
  const category: EventCategory = VALID_EVENT_CATEGORIES.has(row.category as EventCategory)
    ? (row.category as EventCategory)
    : 'giveaway';
  const status: EventStatus = VALID_EVENT_STATUSES.has(row.status as EventStatus)
    ? (row.status as EventStatus)
    : 'active';

  return {
    id: Number(row.id),
    title: String(row.title || ''),
    category,
    status,
    description: String(row.description || ''),
    media_url: row.media_url ? String(row.media_url) : null,
    video_embed_url: row.video_embed_url ? String(row.video_embed_url) : null,
    external_url: row.external_url ? String(row.external_url) : null,
    external_label: row.external_label ? String(row.external_label) : null,
    event_date_label: row.event_date_label ? String(row.event_date_label) : null,
    is_pinned: Boolean(row.is_pinned),
    is_active: Boolean(row.is_active),
    sort_order: Number(row.sort_order) || 0,
    created_at: String(row.created_at || ''),
    updated_at: String(row.updated_at || ''),
  };
}

export async function ensureEventsInitialized(db: D1Database): Promise<void> {
  if (initializedEvents) return;

  await db.batch([
    db.prepare(
      `CREATE TABLE IF NOT EXISTS events (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        category TEXT NOT NULL DEFAULT 'giveaway' CHECK (category IN ('giveaway', 'clip', 'event', 'announcement')),
        status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'upcoming', 'ended')),
        description TEXT NOT NULL DEFAULT '',
        media_url TEXT,
        video_embed_url TEXT,
        external_url TEXT,
        external_label TEXT,
        event_date_label TEXT,
        is_pinned INTEGER NOT NULL DEFAULT 0,
        is_active INTEGER NOT NULL DEFAULT 1,
        sort_order INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
      )`
    ),
    db.prepare(
      'CREATE INDEX IF NOT EXISTS idx_events_active_sort ON events(is_active, is_pinned DESC, sort_order ASC, id DESC)'
    ),
  ]);

  const seededFlag = await db
    .prepare("SELECT value FROM site_settings WHERE key = 'events_seeded'")
    .first<{ value: string }>();

  if (seededFlag?.value !== '1') {
    const cntRow = await db
      .prepare('SELECT COUNT(*) as cnt FROM events')
      .first<{ cnt: number }>();

    if ((cntRow?.cnt ?? 0) === 0) {
      await db
        .prepare(
          `INSERT INTO events (
            title, category, status, description, media_url, video_embed_url, external_url, external_label, event_date_label, is_pinned, is_active, sort_order
          ) VALUES (?, ?, ?, ?, ?, NULL, NULL, ?, ?, 1, 1, 1)`
        )
        .bind(
          'กิจกรรมคืนยอดโดเนท · สุ่มแจกของรางวัลจากห้องหอเซวี่',
          'giveaway',
          'active',
          'ขอบคุณทุกกำลังใจและยอดโดเนทจากทุกคนนะคะ! เซวี่จัดกิจกรรมสุ่มแจกของรางวัลคืนกำไรให้แฟนคลับเป็นประจำ สามารถติดตามกติกา ลิงก์ร่วมสนุก และคลิปประกาศผลได้ที่โซนอีเว้นท์นี้เลยค่ะ 🕯️🎁 (แก้ไขหรือเพิ่มอีเว้นท์ใหม่ได้ในหน้า /admin)',
          '/art/promo-gothic-chains.webp',
          'เข้าร่วมกิจกรรม',
          'จัดเป็นประจำทุกเดือน'
        )
        .run();
    }

    await db
      .prepare(
        `INSERT INTO site_settings (key, value, updated_at)
         VALUES ('events_seeded', '1', datetime('now'))
         ON CONFLICT(key) DO UPDATE SET value = '1', updated_at = datetime('now')`
      )
      .run();
  }

  initializedEvents = true;
}
