import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  Copy,
  Download,
  Gift,
  Loader2,
  LogIn,
  Package,
  RefreshCw,
  Ticket,
  Upload,
  UserPlus,
  X,
} from 'lucide-react';
import { useSite } from '@/context/SiteContext';
import { useAuth } from '@/context/AuthContext';
import { DEFAULT_GACHA_COPY } from '@/config/site.config';
import { GachaGraveyardScene } from '@/components/gacha/GachaGraveyardScene';
import {
  GachaBoosterPackGraphic,
  GachaCardPackModal,
  GachaSsrCutsceneOverlay,
} from '@/components/gacha/GachaCardPackModal';
import {
  GACHA_TOPUP_STATUS_LABELS,
  type GachaDrawRecord,
  type GachaPrize,
  type GachaTier,
  type GachaTopupPublicView,
  type GachaWallet,
  type SavedAddress,
} from '@/types';

const TIER_ORDER: GachaTier[] = ['ssr', 'r', 'n'];

const FALLBACK_TIER_COLORS: Record<GachaTier, string> = {
  ssr: '#d8c183',
  r: '#d9a3bb',
  n: '#9fb4c9',
};

const ASH_PARTICLES = Array.from({ length: 16 }, (_, i) => ({
  x: (i * 37 + 11) % 100,
  s: 3 + ((i * 5) % 5),
  dur: 16 + ((i * 7) % 14),
  delay: -((i * 3) % 17),
}));

const MAX_SLIP_BYTES = 5 * 1024 * 1024;

type PanelTab = 'rates' | 'history' | 'rules';

interface DisplayResultItem {
  id: number;
  tier: GachaTier;
  name: string;
  image_url: string;
  reward_type: 'physical' | 'digital';
  has_digital_file: boolean;
  isTrial: boolean;
}

function isVideoMedia(url: string): boolean {
  return /\.(mp4|webm|mov)(\?.*)?$/i.test(url || '');
}

function fmt(tpl: string, vars: Record<string, string | number>): string {
  let out = tpl || '';
  for (const [k, v] of Object.entries(vars)) {
    out = out.split(`{${k}}`).join(String(v));
  }
  return out;
}

export function GachaPage() {
  const { config } = useSite();
  const { customer, csrfToken, refreshAuth } = useAuth();
  const g = config.gacha;
  const cp = { ...DEFAULT_GACHA_COPY, ...(g.copy || {}) };

  // ข้อมูลจากเซิร์ฟเวอร์
  const [prizes, setPrizes] = useState<GachaPrize[]>([]);
  const [wallet, setWallet] = useState<GachaWallet>({ tickets: 0, pity_count: 0, total_pulls: 0 });
  const [myDraws, setMyDraws] = useState<GachaDrawRecord[]>([]);
  const [myTopups, setMyTopups] = useState<GachaTopupPublicView[]>([]);
  const [loadingPool, setLoadingPool] = useState(true);

  // สถานะการสุ่ม ซองการ์ด/ฉากสุสาน คัทซีน SSR และหน้าจอแสดงผลลัพธ์
  const [phase, setPhase] = useState<
    'idle' | 'drawing' | 'card_pack' | 'scene' | 'ssr_cutscene' | 'result'
  >('idle');
  const [lastCount, setLastCount] = useState<1 | 10>(1);
  const [lastMode, setLastMode] = useState<'real' | 'trial'>('real');
  const [activeResults, setActiveResults] = useState<DisplayResultItem[]>([]);
  const [trialPity, setTrialPity] = useState(0);
  const [trialHistory, setTrialHistory] = useState<
    Array<{ tier: GachaTier; name: string; when: string }>
  >(() => {
    try {
      const saved = localStorage.getItem('xevie_gacha_trial_history_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed.slice(0, 12);
      }
    } catch {
      // ignore
    }
    return [
      { tier: 'r', name: 'พวงกุญแจกุหลาบ [ลายลับ]', when: 'ตัวอย่าง' },
      { tier: 'n', name: 'วอลเปเปอร์ลับ [ชุด A]', when: 'ตัวอย่าง' },
      { tier: 'n', name: 'โปสการ์ดดิจิทัล [ใบที่ 1]', when: 'ตัวอย่าง' },
    ];
  });
  const [panelTab, setPanelTab] = useState<PanelTab>('rates');
  const [pageBannerMsg, setPageBannerMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );
  const lastTriggerRef = useRef<HTMLElement | null>(null);
  const againBtnRef = useRef<HTMLButtonElement | null>(null);

  // Modals: Auth, Top-up, Claim Shipment
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [authEmail, setAuthEmail] = useState('');
  const [authName, setAuthName] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const pendingActionAfterAuth = useRef<'topup' | 'daily_free' | null>(null);

  const [topupModalOpen, setTopupModalOpen] = useState(false);
  const [selectedPackId, setSelectedPackId] = useState<string>('');
  const [customTickets, setCustomTickets] = useState('1');
  const [topupNote, setTopupNote] = useState('');
  const [topupSlip, setTopupSlip] = useState<File | null>(null);
  const [topupSlipPreview, setTopupSlipPreview] = useState<string | null>(null);
  const [topupSubmitting, setTopupSubmitting] = useState(false);
  const [topupError, setTopupError] = useState<string | null>(null);
  const [topupSuccess, setTopupSuccess] = useState<{
    topup_code: string;
    tickets_count: number;
    amount: number;
  } | null>(null);
  const [copiedBank, setCopiedBank] = useState(false);

  const [claimModalOpen, setClaimModalOpen] = useState(false);
  const [selectedDrawIds, setSelectedDrawIds] = useState<number[]>([]);
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);
  const [shipName, setShipName] = useState('');
  const [shipPhone, setShipPhone] = useState('');
  const [shipAddress, setShipAddress] = useState('');
  const [shipProvince, setShipProvince] = useState('');
  const [shipPostal, setShipPostal] = useState('');
  const [shipNote, setShipNote] = useState('');
  const [claimSlip, setClaimSlip] = useState<File | null>(null);
  const [claimSlipPreview, setClaimSlipPreview] = useState<string | null>(null);
  const [claimSubmitting, setClaimSubmitting] = useState(false);
  const [claimError, setClaimError] = useState<string | null>(null);
  const [claimSuccessOrder, setClaimSuccessOrder] = useState<{
    order_code: string;
    phone_last4: string;
    claimed_count: number;
  } | null>(null);

  const drawTimerRef = useRef<number | null>(null);

  const getTierColor = (tk: GachaTier) => g.tiers[tk]?.color || FALLBACK_TIER_COLORS[tk];

  useEffect(() => {
    return () => {
      if (drawTimerRef.current) window.clearTimeout(drawTimerRef.current);
      if (topupSlipPreview) URL.revokeObjectURL(topupSlipPreview);
      if (claimSlipPreview) URL.revokeObjectURL(claimSlipPreview);
    };
  }, [topupSlipPreview, claimSlipPreview]);

  const loadPoolAndWallet = useCallback(async () => {
    try {
      const res = await fetch('/api/gacha/pool');
      if (!res.ok) return;
      const data = await res.json();
      setPrizes(Array.isArray(data.prizes) ? data.prizes : []);
      if (data.authenticated && data.wallet) {
        setWallet(data.wallet);
        setMyDraws(Array.isArray(data.myDraws) ? data.myDraws : []);
        setMyTopups(Array.isArray(data.myTopups) ? data.myTopups : []);
      } else {
        setWallet({ tickets: 0, pity_count: 0, total_pulls: 0 });
        setMyDraws([]);
        setMyTopups([]);
      }
    } finally {
      setLoadingPool(false);
    }
  }, []);

  useEffect(() => {
    loadPoolAndWallet();
  }, [loadPoolAndWallet, customer?.id]);

  useEffect(() => {
    if (!selectedPackId && g.packs.length > 0) {
      setSelectedPackId(g.packs[0].id);
    }
  }, [g.packs, selectedPackId]);

  const unclaimedPhysicalDraws = useMemo(
    () => myDraws.filter((d) => d.reward_type === 'physical' && d.claim_status === 'unclaimed'),
    [myDraws]
  );

  useEffect(() => {
    if (!claimModalOpen || !customer) return;
    fetch('/api/account/addresses')
      .then((r) => (r.ok ? r.json() : { addresses: [] }))
      .then((d) => {
        if (Array.isArray(d.addresses)) {
          setSavedAddresses(d.addresses);
          const def = d.addresses.find((a: SavedAddress) => a.is_default) || d.addresses[0];
          if (def && !shipName && !shipAddress) {
            setShipName(def.recipient_name);
            setShipPhone(def.phone);
            setShipAddress(def.address_line);
            setShipProvince(def.province);
            setShipPostal(def.postal_code);
          }
        }
      })
      .catch(() => {});
  }, [claimModalOpen, customer, shipName, shipAddress]);

  const scrollToPanelTab = (tab: PanelTab) => {
    setPanelTab(tab);
    try {
      document.getElementById('gacha-panel')?.scrollIntoView({ behavior: 'smooth' });
    } catch {
      // ignore
    }
  };

  const openTopupFlow = (preferredCount?: 1 | 10) => {
    if (!customer) {
      pendingActionAfterAuth.current = 'topup';
      setAuthError(null);
      setAuthModalOpen(true);
      return;
    }
    if (preferredCount) {
      const wantTickets = preferredCount === 10 ? Math.max(1, g.tenTicketCost || 10) : 1;
      const matching =
        g.packs.find((p) => p.tickets === wantTickets) ||
        g.packs.find((p) => p.tickets >= wantTickets);
      if (matching) setSelectedPackId(matching.id);
    }
    setTopupError(null);
    setTopupSuccess(null);
    setTopupModalOpen(true);
  };

  const openClaimFlow = () => {
    if (!customer) {
      setAuthModalOpen(true);
      return;
    }
    setSelectedDrawIds(unclaimedPhysicalDraws.map((d) => d.id));
    setClaimError(null);
    setClaimSuccessOrder(null);
    setClaimModalOpen(true);
  };

  const tenTicketCost = Math.max(1, g.tenTicketCost || 10);

  const rememberFocusTrigger = () => {
    if (document.activeElement instanceof HTMLElement) {
      lastTriggerRef.current = document.activeElement;
    }
  };

  const closeResultOverlay = useCallback(() => {
    setPhase('idle');
    window.setTimeout(() => {
      try {
        lastTriggerRef.current?.focus();
      } catch {
        // ignore
      }
    }, 0);
  }, []);

  useEffect(() => {
    if (phase !== 'result') return;
    try {
      againBtnRef.current?.focus({ preventScroll: true });
    } catch {
      // ignore
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeResultOverlay();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, closeResultOverlay]);

  const presentDrawOutcome = (items: DisplayResultItem[]) => {
    setActiveResults(items);
    let prefersReduced = false;
    try {
      prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch {
      // ignore
    }

    const animMode =
      g.drawAnimationMode ||
      (g.showGraveyardScene === false ? 'none' : 'card_pack');

    const hasSsr = items.some((it) => it.tier === 'ssr');
    const playSsrVideo =
      hasSsr &&
      g.enableSsrCutscene !== false &&
      Boolean(g.ssrCutsceneVideoUrl || '/art/gacha-ssr-cutscene.mp4');

    if (animMode === 'card_pack') {
      setPhase('card_pack');
      return;
    }

    if (prefersReduced || animMode === 'none') {
      drawTimerRef.current = window.setTimeout(() => {
        setPhase(playSsrVideo ? 'ssr_cutscene' : 'result');
      }, 650);
    } else {
      setPhase('scene');
    }
  };

  // ==================== การสุ่มจริงผ่านเซิร์ฟเวอร์ (D1 + CSPRNG -> ฉีกซองการ์ดโฮโลแกรม) ====================
  const handleRealDraw = async (count: 1 | 10, useDailyFree = false) => {
    if (
      phase === 'drawing' ||
      phase === 'scene' ||
      phase === 'card_pack' ||
      phase === 'ssr_cutscene'
    )
      return;
    rememberFocusTrigger();
    setPageBannerMsg(null);

    if (!customer) {
      pendingActionAfterAuth.current = useDailyFree ? 'daily_free' : 'topup';
      setAuthError(
        useDailyFree
          ? 'กรุณาเข้าสู่ระบบหรือสมัครสมาชิกฟรี เพื่อรับสิทธิ์สุ่มฟรีวันละ 1 ครั้ง และเก็บของรางวัลไว้ในคลังของคุณ'
          : 'กรุณาเข้าสู่ระบบหรือสมัครสมาชิกก่อนสุ่มด้วยตั๋วจริง เพื่อเก็บรักษาตั๋วและของรางวัลของคุณ'
      );
      setAuthModalOpen(true);
      return;
    }

    if (useDailyFree) {
      if (wallet.daily_free_available === false) {
        setPageBannerMsg({
          type: 'err',
          text: 'วันนี้คุณใช้สิทธิ์สุ่มฟรีรายวันไปแล้ว (รีเซ็ต 00:00 น.) สามารถใช้ตั๋วสุ่มต่อได้เลยค่ะ',
        });
        return;
      }
    } else {
      const neededTickets = count === 10 ? tenTicketCost : 1;
      if (wallet.tickets < neededTickets) {
        openTopupFlow(count);
        setTopupError(
          `ตั๋วสุ่มของคุณมี ${wallet.tickets} ดวง (ต้องการ ${neededTickets} ดวง) กรุณาเติมตั๋วสุ่มก่อนกดสุ่ม`
        );
        return;
      }
    }

    setLastCount(useDailyFree ? 1 : count);
    setLastMode('real');
    setPhase('drawing');

    try {
      const res = await fetch('/api/gacha/draw', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(csrfToken ? { 'X-CSRF-Token': csrfToken } : {}),
        },
        body: JSON.stringify({ count: useDailyFree ? 1 : count, use_daily_free: useDailyFree }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setPhase('idle');
        if (data.code === 'NO_TICKETS') {
          openTopupFlow(count);
          setTopupError(data.error || 'ตั๋วสุ่มไม่เพียงพอ');
        } else {
          setPageBannerMsg({ type: 'err', text: data.error || 'ไม่สามารถสุ่มได้ในขณะนี้' });
        }
        return;
      }

      if (data.wallet) setWallet(data.wallet);
      if (Array.isArray(data.myDraws)) setMyDraws(data.myDraws);
      if (Array.isArray(data.prizes)) setPrizes(data.prizes);

      const drawn: GachaDrawRecord[] = Array.isArray(data.results) ? data.results : [];
      const mapped: DisplayResultItem[] = drawn.map((d) => ({
        id: d.id,
        tier: d.tier,
        name: d.prize_name,
        image_url: d.prize_image_url,
        reward_type: d.reward_type,
        has_digital_file: d.has_digital_file,
        isTrial: false,
      }));
      presentDrawOutcome(mapped);
    } catch {
      setPhase('idle');
      setPageBannerMsg({
        type: 'err',
        text: 'การเชื่อมต่อขัดข้อง กรุณาตรวจสอบอินเทอร์เน็ตแล้วลองใหม่อีกครั้ง',
      });
    }
  };

  // ==================== โหมดทดลองสุ่มฟรี (ไม่เสียตั๋ว -> ฉีกซองการ์ดโฮโลแกรมได้ทันที) ====================
  const handleTrialDraw = (count: 1 | 10) => {
    if (phase === 'drawing' || phase === 'scene' || phase === 'card_pack') return;
    rememberFocusTrigger();
    setPageBannerMsg(null);
    setLastCount(count);
    setLastMode('trial');

    const poolSource: Array<{
      tier: GachaTier;
      name: string;
      image_url: string;
      reward_type: 'physical' | 'digital';
    }> =
      prizes.length > 0
        ? prizes.map((p) => ({
            tier: p.tier,
            name: p.name,
            image_url: p.image_url,
            reward_type: p.reward_type,
          }))
        : [
            { tier: 'ssr', name: 'สแตนดี้เซวี่ [รุ่นลิมิเต็ด]', image_url: '', reward_type: 'physical' },
            { tier: 'r', name: 'พวงกุญแจกุหลาบ [ลายลับ]', image_url: '', reward_type: 'physical' },
            { tier: 'n', name: 'วอลเปเปอร์ลับ [ชุด A]', image_url: '', reward_type: 'digital' },
          ];

    let pity = trialPity;
    const ssrRate = g.tiers.ssr.rate || 5;
    const rRate = g.tiers.r.rate || 25;
    const nRate = g.tiers.n.rate || 70;
    const totalRate = ssrRate + rRate + nRate || 100;
    const threshold = Math.max(1, g.pityThreshold || 10);

    const out: DisplayResultItem[] = [];
    for (let i = 0; i < count; i++) {
      const roll = Math.random() * totalRate;
      let tier: GachaTier = roll < ssrRate ? 'ssr' : roll < ssrRate + rRate ? 'r' : 'n';
      if (tier === 'n' && pity + 1 >= threshold) tier = 'r';
      const candidates = poolSource.filter((p) => p.tier === tier);
      const finalPool = candidates.length > 0 ? candidates : poolSource;
      const picked = finalPool[Math.floor(Math.random() * finalPool.length)];
      pity = picked.tier === 'n' ? pity + 1 : 0;
      out.push({
        id: -(Date.now() + i),
        tier: picked.tier,
        name: picked.name,
        image_url: picked.image_url,
        reward_type: picked.reward_type,
        has_digital_file: false,
        isTrial: true,
      });
    }

    setTrialPity(pity);
    setTrialHistory((prev) => {
      const next = out
        .slice()
        .reverse()
        .map((r) => ({ tier: r.tier, name: r.name, when: 'เมื่อครู่' }))
        .concat(prev)
        .slice(0, 12);
      try {
        localStorage.setItem('xevie_gacha_trial_history_v1', JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });

    setPhase('drawing');
    presentDrawOutcome(out);
  };

  // ==================== สมัครสมาชิก / เข้าสู่ระบบด่วนในหน้าสุ่ม ====================
  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthSubmitting(true);
    try {
      const endpoint = authMode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const payload =
        authMode === 'login'
          ? { email: authEmail.trim(), password: authPassword }
          : {
              email: authEmail.trim(),
              display_name: authName.trim(),
              password: authPassword,
            };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setAuthError(data.error || 'ไม่สามารถดำเนินการได้');
        return;
      }

      await refreshAuth();
      await loadPoolAndWallet();
      setAuthModalOpen(false);
      setAuthPassword('');

      if (pendingActionAfterAuth.current === 'topup') {
        pendingActionAfterAuth.current = null;
        setTopupModalOpen(true);
      } else if (pendingActionAfterAuth.current === 'daily_free') {
        pendingActionAfterAuth.current = null;
        setPageBannerMsg({
          type: 'ok',
          text: 'เข้าสู่ระบบเรียบร้อย! กดปุ่ม "สุ่มฟรีรายวัน ×1" เพื่อรับของรางวัลได้เลยค่ะ 🎁',
        });
      }
    } catch {
      setAuthError('เชื่อมต่อเซิร์ฟเวอร์ไม่สำเร็จ กรุณาลองใหม่');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleSlipSelect = (
    e: React.ChangeEvent<HTMLInputElement>,
    kind: 'topup' | 'claim'
  ) => {
    const file = e.target.files?.[0] || null;
    e.target.value = '';
    if (!file) return;

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      const msg = 'รองรับเฉพาะไฟล์ภาพสลิป JPG, PNG หรือ WebP เท่านั้น';
      if (kind === 'topup') setTopupError(msg);
      else setClaimError(msg);
      return;
    }
    if (file.size > MAX_SLIP_BYTES) {
      const msg = 'ไฟล์สลิปต้องมีขนาดไม่เกิน 5 MB';
      if (kind === 'topup') setTopupError(msg);
      else setClaimError(msg);
      return;
    }

    if (kind === 'topup') {
      if (topupSlipPreview) URL.revokeObjectURL(topupSlipPreview);
      setTopupError(null);
      setTopupSlip(file);
      setTopupSlipPreview(URL.createObjectURL(file));
    } else {
      if (claimSlipPreview) URL.revokeObjectURL(claimSlipPreview);
      setClaimError(null);
      setClaimSlip(file);
      setClaimSlipPreview(URL.createObjectURL(file));
    }
  };

  const handleTopupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topupSlip) {
      setTopupError('กรุณาแนบรูปสลิปการโอนเงินก่อนยืนยัน');
      return;
    }

    setTopupSubmitting(true);
    setTopupError(null);
    try {
      const fd = new FormData();
      fd.append(
        'payload',
        JSON.stringify({
          pack_id: selectedPackId,
          custom_tickets: selectedPackId === 'custom' ? Number(customTickets) || 1 : undefined,
          note: topupNote.trim(),
        })
      );
      fd.append('slip', topupSlip);

      const res = await fetch('/api/gacha/topups', {
        method: 'POST',
        headers: csrfToken ? { 'X-CSRF-Token': csrfToken } : {},
        body: fd,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setTopupError(data.error || 'ส่งคำขอเติมตั๋วไม่สำเร็จ');
        return;
      }

      setTopupSuccess({
        topup_code: data.topup_code,
        tickets_count: data.tickets_count,
        amount: data.amount,
      });
      setTopupSlip(null);
      if (topupSlipPreview) {
        URL.revokeObjectURL(topupSlipPreview);
        setTopupSlipPreview(null);
      }
      setTopupNote('');
      await loadPoolAndWallet();
    } catch {
      setTopupError('เกิดข้อผิดพลาดในการเชื่อมต่อ กรุณาลองใหม่อีกครั้ง');
    } finally {
      setTopupSubmitting(false);
    }
  };

  const handleClaimSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedDrawIds.length === 0) {
      setClaimError('กรุณาเลือกของรางวัลอย่างน้อย 1 ชิ้น');
      return;
    }
    if (g.claimShippingFee > 0 && !claimSlip) {
      setClaimError(`กรุณาแนบสลิปค่าจัดส่ง (${g.claimShippingFee} บาท) ก่อนยืนยัน`);
      return;
    }

    setClaimSubmitting(true);
    setClaimError(null);
    try {
      const fd = new FormData();
      fd.append(
        'payload',
        JSON.stringify({
          draw_ids: selectedDrawIds,
          customer_name: shipName.trim(),
          phone: shipPhone.trim(),
          address_line: shipAddress.trim(),
          province: shipProvince.trim(),
          postal_code: shipPostal.trim(),
          note: shipNote.trim(),
        })
      );
      if (claimSlip) {
        fd.append('slip', claimSlip);
      }

      const res = await fetch('/api/gacha/claim-shipment', {
        method: 'POST',
        headers: csrfToken ? { 'X-CSRF-Token': csrfToken } : {},
        body: fd,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setClaimError(data.error || 'แจ้งจัดส่งของรางวัลไม่สำเร็จ');
        return;
      }

      if (Array.isArray(data.myDraws)) {
        setMyDraws(data.myDraws);
      } else {
        await loadPoolAndWallet();
      }
      setClaimSlip(null);
      if (claimSlipPreview) {
        URL.revokeObjectURL(claimSlipPreview);
        setClaimSlipPreview(null);
      }
      setClaimSuccessOrder({
        order_code: data.order_code,
        phone_last4: data.phone_last4,
        claimed_count: data.claimed_count,
      });
    } catch {
      setClaimError('เกิดข้อผิดพลาดในการเชื่อมต่อเซิร์ฟเวอร์');
    } finally {
      setClaimSubmitting(false);
    }
  };

  const copyBankAccount = async () => {
    try {
      await navigator.clipboard.writeText(config.payment.accountNumber);
      setCopiedBank(true);
      window.setTimeout(() => setCopiedBank(false), 2000);
    } catch {
      // ignore
    }
  };

  if (!config.features.enableGacha) {
    return (
      <div className="gacha-chamber py-24 px-6 text-center max-w-xl mx-auto space-y-5">
        <div className="font-serif italic text-xl" style={{ color: 'var(--g-gold)' }}>
          {g.eyebrow}
        </div>
        <h1 className="text-3xl font-light m-0">
          {g.closedTitle || 'ตู้สุ่มวิญญาณเจ้าสาวพักให้บริการชั่วคราว'}
        </h1>
        <p className="text-sm leading-relaxed" style={{ color: 'var(--g-muted)' }}>
          {g.closedDescription ||
            'ขณะนี้ประตูห้องหอฝั่งตู้สุ่มปิดพักชั่วคราว สามารถแวะชมสินค้าในร้านค้าห้องหอก่อนได้นะคะ'}
        </p>
        <Link to="/shop" className="gacha-btn-s">
          {cp.closedBackShopLabel}
        </Link>
      </div>
    );
  }

  const busy =
    phase === 'drawing' ||
    phase === 'scene' ||
    phase === 'card_pack' ||
    phase === 'ssr_cutscene';
  const activePity = customer ? wallet.pity_count : trialPity;
  const pityMax = Math.max(1, g.pityThreshold || 10);
  const pityLeft = Math.max(0, pityMax - activePity);
  const pityPct = Math.min(100, Math.round((activePity / pityMax) * 100));
  const pityDisplayText = (
    g.pityLabelTemplate || 'อีก {left} ครั้ง หัวใจจะเต้นแรง — การันตี R ขึ้นไป'
  )
    .replace(/\{left\}/g, String(pityLeft))
    .replace(/\{max\}/g, String(pityMax));

  const totalPullsDone = customer ? wallet.total_pulls : trialHistory.length;
  const leadText = busy ? g.leadDrawing : totalPullsDone > 0 ? g.leadRepeat : g.leadIdle;

  const bestTier: GachaTier = activeResults.reduce<GachaTier>(
    (best, item) =>
      TIER_ORDER.indexOf(item.tier) < TIER_ORDER.indexOf(best) ? item.tier : best,
    'n'
  );
  const isSingleResult = activeResults.length === 1;
  const hasPhysicalInResult =
    lastMode === 'real' && activeResults.some((r) => r.reward_type === 'physical');

  const activePack =
    selectedPackId === 'custom'
      ? {
          label: `ตั๋วสุ่มวิญญาณ ×${Math.max(1, Number(customTickets) || 1)} ดวง`,
          tickets: Math.max(1, Number(customTickets) || 1),
          price: Math.max(1, Number(customTickets) || 1) * g.singlePrice,
        }
      : g.packs.find((p) => p.id === selectedPackId) || g.packs[0];

  const charMediaSrc = g.characterImageUrl || '/art/xevie-hero-animated.webp';
  const charStyle: React.CSSProperties = {
    position: 'absolute',
    left: '50%',
    top: 16,
    transform: 'translateX(-50%)',
    filter:
      g.characterMoodyFilter !== false
        ? 'saturate(0.55) brightness(0.88) contrast(1.06) hue-rotate(-6deg)'
        : undefined,
    WebkitMaskImage: 'linear-gradient(#000 66%, transparent 98%)',
    maskImage: 'linear-gradient(#000 66%, transparent 98%)',
  };

  const tabRatesLabel = g.tabRatesLabel || 'ของรางวัล';
  const tabHistoryBase = g.tabHistoryLabel || 'คลังรางวัล & ประวัติ';
  const tabRulesLabel = g.tabRulesLabel || 'กติกา';
  const ratesFootnoteText = (g.ratesFootnote || '').replace(/\{pity\}/g, String(pityMax));

  return (
    <div
      className="gacha-chamber relative w-full overflow-hidden"
      style={{
        background:
          'radial-gradient(900px 600px at 50% 18%, rgba(159, 180, 201, 0.1), transparent 70%), var(--g-bg)',
      }}
    >
      {/* SVG Defs & Symbols อ้างอิง Gacha.dc.html 100% */}
      <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
        <defs>
          <radialGradient id="gFlame" cx="50%" cy="65%" r="55%">
            <stop offset="0" stopColor="#ffffff" />
            <stop offset=".5" stopColor="#cfe2f5" />
            <stop offset="1" stopColor="#8aa0c4" />
          </radialGradient>
          <radialGradient id="gFlameRose" cx="50%" cy="65%" r="55%">
            <stop offset="0" stopColor="#ffffff" />
            <stop offset=".5" stopColor="#f1cfdd" />
            <stop offset="1" stopColor="#b9809b" />
          </radialGradient>
          <radialGradient id="gOrb" cx="38%" cy="30%" r="75%">
            <stop offset="0" stopColor="#e6f0fa" stopOpacity=".32" />
            <stop offset=".55" stopColor="#9fb4c9" stopOpacity=".1" />
            <stop offset="1" stopColor="#06040a" stopOpacity=".55" />
          </radialGradient>
          <pattern id="pChain" width="40" height="64" patternUnits="userSpaceOnUse">
            <ellipse cx="20" cy="20" rx="11" ry="17" fill="none" stroke="#9fb4c9" strokeWidth="4" />
            <ellipse cx="20" cy="48" rx="4.5" ry="13" fill="none" stroke="#9fb4c9" strokeWidth="4" />
          </pattern>
        </defs>
        <symbol id="gacha-flame" viewBox="0 0 40 60">
          <path
            d="M20 2 C22 14 36 22 36 38 C36 50 28 58 20 58 C12 58 4 50 4 38 C4 30 9 26 12 20 C13 26 16 28 18 28 C16 20 16 10 20 2 Z"
            fill="url(#gFlame)"
          />
        </symbol>
        <symbol id="gacha-flame-rose" viewBox="0 0 40 60">
          <path
            d="M20 2 C22 14 36 22 36 38 C36 50 28 58 20 58 C12 58 4 50 4 38 C4 30 9 26 12 20 C13 26 16 28 18 28 C16 20 16 10 20 2 Z"
            fill="url(#gFlameRose)"
          />
        </symbol>
        <symbol id="gacha-spark" viewBox="0 0 24 24">
          <path
            d="M12 0 C13 8 16 11 24 12 C16 13 13 16 12 24 C11 16 8 13 0 12 C8 11 11 8 12 0Z"
            fill="#d8c183"
          />
        </symbol>
        <symbol id="gacha-i-cart" viewBox="0 0 24 24">
          <path d="M3 4h2l2.2 10.2a1 1 0 0 0 1 .8h8.6a1 1 0 0 0 1-.78L19.5 8H6" />
          <circle cx="9" cy="19" r="1.3" />
          <circle cx="17" cy="19" r="1.3" />
        </symbol>
        <symbol id="gacha-i-list" viewBox="0 0 24 24">
          <path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01" />
        </symbol>
        <symbol id="gacha-i-clock" viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="8.5" />
          <path d="M12 7v5.2l3.2 2" />
        </symbol>
        <symbol id="gacha-i-book" viewBox="0 0 24 24">
          <path d="M5 4.5h10a3 3 0 0 1 3 3V20H8a3 3 0 0 1-3-3V4.5z" />
          <path d="M5 17a3 3 0 0 1 3-3h10" />
        </symbol>
        <symbol id="gacha-i-plus" viewBox="0 0 24 24">
          <path d="M12 6v12M6 12h12" />
        </symbol>
      </svg>

      {/* หมอกลอยบรรยากาศ (เปิด/ปิดได้ในหลังบ้าน) */}
      {g.showAtmosphere !== false && (
        <>
          <div
            className="gacha-fog"
            style={{ width: 760, height: 520, left: -140, top: 360 }}
            aria-hidden="true"
          />
          <div
            className="gacha-fog"
            style={{
              width: 880,
              height: 560,
              right: -220,
              top: 80,
              animationDuration: '34s',
              animationDirection: 'alternate-reverse',
            }}
            aria-hidden="true"
          />
          <div
            className="gacha-fog"
            style={{ width: 900, height: 420, left: 260, top: 1060, animationDuration: '40s' }}
            aria-hidden="true"
          />
        </>
      )}

      {/* ============ STAGE ============ */}
      <section
        aria-label="ตู้สุ่มวิญญาณ"
        className="relative z-[2] max-w-[1240px] mx-auto min-h-[860px] lg:min-h-[940px] overflow-hidden pt-2"
      >
        {/* รูปหรือวิดีโอพื้นหลังเวทีตู้สุ่ม (เมื่ออัปโหลดจากหลังบ้าน) */}
        {g.stageBackgroundImageUrl &&
          (isVideoMedia(g.stageBackgroundImageUrl) ? (
            <video
              src={g.stageBackgroundImageUrl}
              autoPlay
              loop
              muted
              playsInline
              aria-hidden="true"
              className="absolute inset-0 w-full h-full object-cover pointer-events-none select-none"
              style={{ opacity: Math.max(0.05, Math.min(1, (g.stageBackgroundOpacity ?? 35) / 100)) }}
            />
          ) : (
            <img
              src={g.stageBackgroundImageUrl}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 w-full h-full object-cover pointer-events-none select-none"
              style={{ opacity: Math.max(0.05, Math.min(1, (g.stageBackgroundOpacity ?? 35) / 100)) }}
            />
          ))}

        <div className="gacha-vig" aria-hidden="true" />

        {/* เถ้าธุลีปลิวร่วง */}
        {g.showAtmosphere !== false &&
          ASH_PARTICLES.map((a, idx) => (
            <span
              key={idx}
              className="gacha-ash"
              style={{
                left: `${a.x}%`,
                width: `${a.s}px`,
                height: `${a.s}px`,
                animationDuration: `${a.dur}s`,
                animationDelay: `${a.delay}s`,
              }}
              aria-hidden="true"
            />
          ))}

        {/* โซ่ห้อยจากเพดานห้องหอ (เปิด/ปิดได้ในหลังบ้าน) */}
        {g.showChains !== false && (
          <>
            <svg
              width="40"
              height="170"
              className="hidden sm:block pointer-events-none"
              style={{ position: 'absolute', left: 'calc(50% - 300px)', top: 0, opacity: 0.3 }}
              aria-hidden="true"
            >
              <rect width="40" height="170" fill="url(#pChain)" />
            </svg>
            <svg
              width="40"
              height="110"
              className="hidden sm:block pointer-events-none"
              style={{ position: 'absolute', left: 'calc(50% + 262px)', top: 0, opacity: 0.22 }}
              aria-hidden="true"
            >
              <rect width="40" height="110" fill="url(#pChain)" />
            </svg>
          </>
        )}

        {/* แถบด้านบน: ป้ายโหมดตัวอย่าง / รางวัลรอเคลม (ซ้าย) + ตั๋วสุ่ม (ขวา) */}
        <div className="relative z-[6] px-4 sm:px-6 pt-2 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {g.showDemoBanner && (
              <div
                style={{
                  padding: '5px 14px',
                  borderRadius: 999,
                  border: '1px dashed rgba(216, 193, 131, 0.5)',
                  fontSize: 13,
                  color: 'var(--g-gold)',
                  background: 'rgba(14, 10, 20, 0.65)',
                }}
              >
                {g.demoBannerText}
              </div>
            )}

            {unclaimedPhysicalDraws.length > 0 && (
              <button
                type="button"
                onClick={openClaimFlow}
                className="cursor-pointer inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-[13px] font-medium transition-colors"
                style={{
                  border: '1px solid rgba(217, 163, 187, 0.65)',
                  background: 'rgba(217, 163, 187, 0.14)',
                  color: 'var(--g-bone)',
                }}
              >
                <Package className="w-3.5 h-3.5" style={{ color: 'var(--g-rose)' }} />
                <span>
                  {fmt(cp.unclaimedChipTemplate, { count: unclaimedPhysicalDraws.length })}
                </span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2.5 ml-auto">
            {customer ? (
              <Link
                to="/account"
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12.5px]"
                style={{
                  border: '1px solid var(--g-line)',
                  background: 'rgba(14, 10, 20, 0.72)',
                  color: 'var(--g-muted)',
                }}
              >
                <span>{fmt(cp.userGreetingTemplate, { name: customer.display_name })}</span>
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => {
                  pendingActionAfterAuth.current = null;
                  setAuthError(null);
                  setAuthModalOpen(true);
                }}
                className="cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[13px]"
                style={{
                  border: '1px solid var(--g-line)',
                  background: 'rgba(14, 10, 20, 0.78)',
                  color: 'var(--g-ash)',
                }}
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>{cp.loginChipLabel}</span>
              </button>
            )}

            {/* แสดงสถานะสิทธิ์สุ่มฟรีรายวัน */}
            <div
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12.5px] font-medium"
              style={{
                border:
                  !customer || wallet.daily_free_available !== false
                    ? '1px solid rgba(217, 163, 187, 0.55)'
                    : '1px solid rgba(255, 255, 255, 0.14)',
                background:
                  !customer || wallet.daily_free_available !== false
                    ? 'rgba(217, 163, 187, 0.14)'
                    : 'rgba(14, 10, 20, 0.72)',
                color:
                  !customer || wallet.daily_free_available !== false
                    ? '#ffd6eb'
                    : 'var(--g-muted)',
              }}
              title="สุ่มฟรีได้วันละ 1 ครั้ง (รีเซ็ตทุกวัน 00:00 น. เวลาไทย)"
            >
              <Gift className="w-3.5 h-3.5" style={{ color: 'var(--g-gold)' }} />
              <span>
                {!customer
                  ? 'สุ่มฟรีวันละ 1 ครั้ง'
                  : wallet.daily_free_available !== false
                    ? 'สุ่มฟรีวันนี้: 1/1'
                    : 'สุ่มฟรีวันนี้: ใช้แล้ว'}
              </span>
            </div>

            {/* เม็ดแคปซูลตั๋วสุ่ม */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '6px 8px 6px 14px',
                borderRadius: 999,
                border: '1px solid var(--g-line)',
                background: 'rgba(14, 10, 20, 0.84)',
                fontSize: 14,
              }}
            >
              <span style={{ color: 'var(--g-muted)' }}>{g.ticketLabel || 'ตั๋วสุ่ม'}</span>
              <span
                style={{
                  fontFamily: "'Cormorant Garamond', serif",
                  fontStyle: 'italic',
                  fontSize: 22,
                  fontWeight: 700,
                  color: 'var(--g-gold)',
                  minWidth: 18,
                  textAlign: 'center',
                }}
              >
                {loadingPool ? '…' : wallet.tickets}
              </span>
              <button
                type="button"
                onClick={() => openTopupFlow()}
                aria-label="เติมตั๋วสุ่ม"
                title={g.topupButtonLabel || 'เติมตั๋วสุ่ม'}
                className="cursor-pointer transition-transform hover:scale-105"
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: '50%',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  border: '1px solid rgba(216, 193, 131, 0.55)',
                  background: 'rgba(216, 193, 131, 0.1)',
                  color: 'var(--g-gold)',
                }}
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <use href="#gacha-i-plus" />
                </svg>
              </button>
            </div>
          </div>
        </div>

        {pageBannerMsg && (
          <div className="relative z-[6] max-w-lg mx-auto mt-3 px-4">
            <div
              className="px-4 py-2.5 rounded-full text-center text-xs sm:text-sm border"
              style={{
                background:
                  pageBannerMsg.type === 'ok'
                    ? 'rgba(38, 122, 88, 0.25)'
                    : 'rgba(180, 36, 78, 0.28)',
                borderColor:
                  pageBannerMsg.type === 'ok'
                    ? 'rgba(116, 218, 172, 0.5)'
                    : 'rgba(217, 163, 187, 0.55)',
                color: 'var(--g-bone)',
              }}
            >
              {pageBannerMsg.text}
            </div>
          </div>
        )}

        {/* Left Rail: ระดับความแรร์ (จอใหญ่) */}
        <div
          className="hidden lg:flex flex-col gap-[30px]"
          style={{ position: 'absolute', left: 40, top: 150, zIndex: 5 }}
        >
          <div
            style={{
              position: 'absolute',
              left: 29,
              top: 30,
              bottom: 30,
              width: 1,
              background:
                'linear-gradient(180deg, rgba(216, 193, 131, 0.5), rgba(159, 180, 201, 0.5))',
              opacity: 0.5,
            }}
            aria-hidden="true"
          />
          {TIER_ORDER.map((tk) => {
            const tColor = getTierColor(tk);
            return (
              <button
                key={tk}
                type="button"
                className="gacha-rail"
                onClick={() => scrollToPanelTab('rates')}
                aria-label={`ดูของรางวัลระดับ ${g.tiers[tk].label}`}
              >
                <span className="gacha-medal" style={{ color: tColor }}>
                  <span
                    style={{
                      fontFamily: "'Cormorant Garamond', serif",
                      fontStyle: 'italic',
                      fontSize: 22,
                      fontWeight: 700,
                    }}
                  >
                    {g.tiers[tk].label}
                  </span>
                </span>
                <span className="flex flex-col gap-0.5">
                  <span className="text-[15px] font-medium" style={{ color: 'var(--g-bone)' }}>
                    {g.tiers[tk].name}
                  </span>
                  <span className="text-[13px]" style={{ color: 'var(--g-muted)' }}>
                    {fmt(cp.railRateTemplate, { rate: g.tiers[tk].rate })}
                  </span>
                </span>
              </button>
            );
          })}
        </div>

        {/* Right Rail: เมนูลัดลงพาเนลด้านล่าง (จอใหญ่) */}
        <div
          className="hidden lg:flex flex-col items-end gap-[30px]"
          style={{ position: 'absolute', right: 40, top: 150, zIndex: 5 }}
        >
          {[
            { id: 'rates' as const, label: tabRatesLabel, icon: '#gacha-i-list' },
            {
              id: 'history' as const,
              label:
                unclaimedPhysicalDraws.length > 0
                  ? `${tabHistoryBase} (${unclaimedPhysicalDraws.length})`
                  : tabHistoryBase,
              icon: '#gacha-i-clock',
            },
            { id: 'rules' as const, label: tabRulesLabel, icon: '#gacha-i-book' },
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              className="gacha-rail"
              onClick={() => scrollToPanelTab(m.id)}
              style={{ flexDirection: 'row-reverse', textAlign: 'right' }}
            >
              <span className="gacha-medal" style={{ color: 'var(--g-ash)' }}>
                <svg
                  width="26"
                  height="26"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <use href={m.icon} />
                </svg>
              </span>
              <span className="text-[15px] font-medium">{m.label}</span>
            </button>
          ))}
        </div>

        {/* Art Area: ตราเวทย์หมุนช้าๆ + ตัวละครหลังตู้สุ่ม + รูปตู้สุ่มกาชา / ตะเกียงวิญญาณ */}
        <div className="relative h-[470px] sm:h-[560px] lg:h-[610px] mt-3 sm:mt-6">
          {g.showMagicCircle !== false && (
            <>
              <img
                src={g.emblemImageUrl || '/art/gacha-emblem.png'}
                alt=""
                className="gacha-slow pointer-events-none select-none w-[340px] sm:w-[460px] lg:w-[520px]"
                style={{
                  position: 'absolute',
                  left: '50%',
                  top: 30,
                  transform: 'translateX(-50%)',
                  marginLeft: -260,
                  opacity: 0.07,
                }}
              />

              <svg
                viewBox="0 0 560 560"
                className="pointer-events-none w-[360px] h-[360px] sm:w-[480px] sm:h-[480px] lg:w-[560px] lg:h-[560px]"
                style={{
                  position: 'absolute',
                  left: '50%',
                  top: 20,
                  transform: 'translateX(-50%)',
                  opacity: 0.35,
                }}
                aria-hidden="true"
              >
                <circle
                  cx="280"
                  cy="280"
                  r="272"
                  fill="none"
                  stroke="#9fb4c9"
                  strokeWidth="1"
                  strokeDasharray="2 9"
                />
                <circle
                  cx="280"
                  cy="280"
                  r="228"
                  fill="none"
                  stroke="#d9a3bb"
                  strokeWidth=".8"
                  opacity=".6"
                />
              </svg>
            </>
          )}

          {g.showCharacter !== false &&
            (isVideoMedia(charMediaSrc) ? (
              <video
                src={charMediaSrc}
                autoPlay
                loop
                muted
                playsInline
                className="pointer-events-none select-none h-[430px] sm:h-[520px] lg:h-[590px] w-auto max-w-none"
                style={charStyle}
              />
            ) : (
              <img
                src={charMediaSrc}
                alt={g.heading || 'เซวี่ เจ้าสาวผี'}
                className="pointer-events-none select-none h-[430px] sm:h-[520px] lg:h-[590px] w-auto max-w-none"
                style={charStyle}
              />
            ))}

          {/* เปลวไฟวิญญาณลอยรอบตัว */}
          {g.showAtmosphere !== false && (
            <>
              <svg
                className="gacha-flame hidden sm:block"
                width="26"
                height="40"
                style={{ position: 'absolute', left: 'calc(50% - 340px)', top: 210 }}
                aria-hidden="true"
              >
                <use href="#gacha-flame" />
              </svg>
              <svg
                className="gacha-flame hidden sm:block"
                width="18"
                height="28"
                style={{
                  position: 'absolute',
                  left: 'calc(50% - 280px)',
                  top: 330,
                  animationDelay: '-2s',
                }}
                aria-hidden="true"
              >
                <use href="#gacha-flame-rose" />
              </svg>
              <svg
                className="gacha-flame hidden sm:block"
                width="30"
                height="46"
                style={{
                  position: 'absolute',
                  left: 'calc(50% + 310px)',
                  top: 250,
                  animationDelay: '-4s',
                }}
                aria-hidden="true"
              >
                <use href="#gacha-flame" />
              </svg>
              <svg
                className="gacha-flame hidden sm:block"
                width="20"
                height="30"
                style={{
                  position: 'absolute',
                  left: 'calc(50% + 260px)',
                  top: 380,
                  animationDelay: '-1s',
                }}
                aria-hidden="true"
              >
                <use href="#gacha-flame-rose" />
              </svg>
            </>
          )}

          {/* รูปตู้สุ่มกาชา (เมื่ออัปโหลดเอง) หรือ ตะเกียงดวงวิญญาณต้นแบบ */}
          {g.showMachine !== false &&
            (() => {
              const mw = Math.max(120, Math.min(560, g.machineWidth || 210));
              const mh = Math.round(mw * (250 / 210));
              const standaloneCenter = g.showCharacter === false;
              return (
                <div
                  style={
                    standaloneCenter
                      ? {
                          position: 'absolute',
                          left: '50%',
                          top: '50%',
                          transform: 'translate(-50%, -50%)',
                          zIndex: 3,
                          maxWidth: '90vw',
                        }
                      : {
                          position: 'absolute',
                          left: '50%',
                          bottom: -28,
                          transform: 'translateX(-50%)',
                          zIndex: 3,
                          maxWidth: '90vw',
                        }
                  }
                >
                  <div className={busy ? 'gacha-shake' : 'gacha-float'}>
                    {g.machineImageUrl ? (
                      isVideoMedia(g.machineImageUrl) ? (
                        <video
                          src={g.machineImageUrl}
                          autoPlay
                          loop
                          muted
                          playsInline
                          style={{
                            width: mw,
                            maxWidth: '88vw',
                            height: 'auto',
                            display: 'block',
                            filter: busy
                              ? 'drop-shadow(0 0 36px rgba(217, 163, 187, 0.72))'
                              : 'drop-shadow(0 12px 30px rgba(0, 0, 0, 0.78))',
                          }}
                        />
                      ) : (
                        <img
                          src={g.machineImageUrl}
                          alt="ตู้สุ่มกาชา"
                          style={{
                            width: mw,
                            maxWidth: '88vw',
                            height: 'auto',
                            display: 'block',
                            filter: busy
                              ? 'drop-shadow(0 0 36px rgba(217, 163, 187, 0.72))'
                              : 'drop-shadow(0 12px 30px rgba(0, 0, 0, 0.78))',
                          }}
                        />
                      )
                    ) : g.stageCenterpieceMode !== 'orb' ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => {
                          if (customer && wallet.tickets >= 1) {
                            handleRealDraw(1);
                          } else if (customer && wallet.daily_free_available !== false) {
                            handleRealDraw(1, true);
                          } else if (g.allowTrialDraw) {
                            handleTrialDraw(1);
                          } else {
                            handleRealDraw(1);
                          }
                        }}
                        title="แตะที่ซองการ์ดเพื่อสุ่ม"
                        className="bg-transparent border-0 p-0 cursor-pointer transition-transform duration-300 hover:scale-[1.05] focus-visible:outline-2 focus-visible:outline-[#9fb4c9] rounded-xl"
                      >
                        <GachaBoosterPackGraphic
                          primaryColor={g.packPrimaryColor || '#f48bc4'}
                          coverImageUrl={g.packCoverImageUrl}
                          emblemUrl={g.emblemImageUrl}
                          topTag={cp.packTopTag}
                          title={cp.packTitle}
                          subtitle={cp.packSubtitle}
                          countText={fmt(cp.packCountTemplate, { count: 1 })}
                          width={Math.max(196, Math.min(340, Math.round(mw * 0.98)))}
                          interactiveTilt
                        />
                      </button>
                    ) : (
                      <svg
                        viewBox="0 0 210 250"
                        width={mw}
                        height={mh}
                        aria-hidden="true"
                        style={{ overflow: 'visible', maxWidth: '88vw', height: 'auto' }}
                      >
                        <ellipse
                          className="gacha-beat"
                          cx="105"
                          cy="120"
                          rx="118"
                          ry="118"
                          fill="none"
                          stroke={busy ? '#d9a3bb' : '#9fb4c9'}
                          strokeWidth="1"
                          opacity=".5"
                        />
                        <circle
                          cx="105"
                          cy="115"
                          r="92"
                          fill="url(#gOrb)"
                          stroke="#9fb4c9"
                          strokeWidth="1.4"
                          strokeOpacity=".7"
                        />
                        <path
                          d="M52 78 A62 62 0 0 1 96 36"
                          fill="none"
                          stroke="#fff"
                          strokeOpacity=".5"
                          strokeWidth="3"
                          strokeLinecap="round"
                        />
                        <use
                          className="gacha-flame"
                          href="#gacha-flame"
                          x="78"
                          y="76"
                          width="34"
                          height="52"
                          style={{ animationDuration: busy ? '0.9s' : '6s' }}
                        />
                        <use
                          className="gacha-flame"
                          href="#gacha-flame-rose"
                          x="112"
                          y="104"
                          width="22"
                          height="34"
                          style={{
                            animationDelay: '-2s',
                            animationDuration: busy ? '0.9s' : '6s',
                          }}
                        />
                        <use
                          className="gacha-flame"
                          href="#gacha-flame"
                          x="62"
                          y="118"
                          width="18"
                          height="28"
                          style={{
                            animationDelay: '-3s',
                            animationDuration: busy ? '0.9s' : '6s',
                          }}
                        />
                        <path
                          d="M60 196 Q105 214 150 196 L142 220 Q105 236 68 220 Z"
                          fill="#14101c"
                          stroke="#9fb4c9"
                          strokeOpacity=".6"
                          strokeWidth="1.2"
                        />
                        <circle
                          cx="105"
                          cy="20"
                          r="5"
                          fill="none"
                          stroke="#9fb4c9"
                          strokeWidth="1.6"
                          opacity=".8"
                        />
                      </svg>
                    )}
                  </div>
                </div>
              );
            })()}
        </div>

        {/* แถบสรุปเรทแบบย่อสำหรับจอมือถือ */}
        <div className="lg:hidden relative z-[4] mt-8 px-4 flex flex-wrap justify-center gap-2">
          {TIER_ORDER.map((tk) => {
            const tColor = getTierColor(tk);
            return (
              <button
                key={tk}
                type="button"
                onClick={() => scrollToPanelTab('rates')}
                className="px-3 py-1 rounded-full text-xs flex items-center gap-1.5 cursor-pointer"
                style={{
                  border: `1px solid ${tColor}66`,
                  background: 'rgba(14, 10, 20, 0.78)',
                  color: 'var(--g-bone)',
                }}
              >
                <span className="font-serif italic font-bold" style={{ color: tColor }}>
                  {g.tiers[tk].label}
                </span>
                <span style={{ color: 'var(--g-muted)' }}>{g.tiers[tk].rate}%</span>
              </button>
            );
          })}
        </div>

        {/* Title + Pull Controls + Pity + ECG */}
        <div className="relative z-[4] flex flex-col items-center text-center px-6 pt-4 lg:pt-2 pb-14">
          <div
            style={{
              fontFamily: "'Cormorant Garamond', 'Prompt', serif",
              fontStyle: 'italic',
              fontSize: 21,
              color: 'var(--g-gold)',
              letterSpacing: '.06em',
            }}
          >
            {g.eyebrow}
          </div>
          <h1 className="my-1 mb-2.5 text-[32px] sm:text-[42px] lg:text-[46px] font-light leading-[1.25] tracking-[0.04em]">
            {g.heading}
          </h1>
          <p
            className="m-0 max-w-[520px] min-h-[54px] text-[15.5px] sm:text-[17px] font-light leading-[1.85]"
            style={{ color: 'var(--g-muted)' }}
          >
            {leadText}
          </p>

          {/* ปุ่มสุ่มหลัก (สุ่มฟรีรายวัน + สุ่ม ×1 + สุ่ม ×10) */}
          <div className="flex flex-wrap justify-center gap-[14px] sm:gap-[18px] mt-[26px]">
            <button
              type="button"
              className="gacha-pull"
              disabled={busy || (Boolean(customer) && wallet.daily_free_available === false)}
              onClick={() => handleRealDraw(1, true)}
              style={
                !customer || wallet.daily_free_available !== false
                  ? {
                      borderColor: 'rgba(216, 193, 131, 0.78)',
                      background:
                        'linear-gradient(150deg, rgba(217, 163, 187, 0.2), rgba(216, 193, 131, 0.12))',
                      boxShadow: '0 0 26px rgba(216, 193, 131, 0.22)',
                    }
                  : { opacity: 0.55, cursor: 'not-allowed' }
              }
            >
              <span className="inline-flex items-center gap-1.5">
                <Gift className="w-4 h-4" style={{ color: 'var(--g-gold)' }} />
                <span>
                  {customer && wallet.daily_free_available === false
                    ? 'ใช้สิทธิ์ฟรีวันนี้แล้ว'
                    : 'สุ่มฟรีรายวัน ×1'}
                </span>
              </span>
              <small>
                {customer && wallet.daily_free_available === false
                  ? 'รีเซ็ต 00:00 น. · ใช้ตั๋วสุ่มต่อได้'
                  : 'ฟรีวันละ 1 ครั้ง · ไม่ต้องเติมเงิน'}
              </small>
            </button>

            <button
              type="button"
              className="gacha-pull"
              disabled={busy}
              onClick={() => handleRealDraw(1)}
            >
              <span>{g.pull1Label || 'สุ่ม ×1'}</span>
              <small>{fmt(cp.pull1SubLabel, { price: g.singlePrice.toLocaleString() })}</small>
            </button>

            <button
              type="button"
              className="gacha-pull main"
              disabled={busy}
              onClick={() => handleRealDraw(10)}
            >
              <span>{g.pull10Label || 'สุ่ม ×10'}</span>
              <small>
                {fmt(cp.pull10SubLabel, {
                  tickets: tenTicketCost,
                  price: g.tenPrice.toLocaleString(),
                })}
              </small>
            </button>
          </div>

          {/* ปุ่มทางลัดเติมตั๋ว และปุ่มทดลองสุ่มตัวอย่างฟรี */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-3 text-[13px]">
            <button
              type="button"
              disabled={busy}
              onClick={() => openTopupFlow()}
              className="cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full transition-colors hover:bg-white/5"
              style={{
                border: '1px solid rgba(216, 193, 131, 0.45)',
                color: 'var(--g-gold)',
              }}
            >
              <Ticket className="w-3.5 h-3.5" />
              <span>{g.topupButtonLabel || 'เติมตั๋วสุ่ม (โอนเงินแนบสลิป)'}</span>
            </button>

            {g.allowTrialDraw && (
              <>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleTrialDraw(1)}
                  className="cursor-pointer px-3 py-1.5 rounded-full transition-colors hover:bg-white/5"
                  style={{
                    border: '1px dashed rgba(159, 180, 201, 0.35)',
                    color: 'var(--g-muted)',
                  }}
                >
                  {cp.trial1ButtonLabel}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleTrialDraw(10)}
                  className="cursor-pointer px-3 py-1.5 rounded-full transition-colors hover:bg-white/5"
                  style={{
                    border: '1px dashed rgba(159, 180, 201, 0.35)',
                    color: 'var(--g-muted)',
                  }}
                >
                  {cp.trial10ButtonLabel}
                </button>
              </>
            )}
          </div>

          {/* แถบความคืบหน้าการันตี Pity */}
          <div className="w-full max-w-[440px] mt-7">
            <div
              className="flex justify-between gap-2 text-[13px] mb-2"
              style={{ color: 'var(--g-muted)' }}
            >
              <span className="text-left">{pityDisplayText}</span>
              <span className="shrink-0">
                {activePity} / {pityMax}
              </span>
            </div>
            <div
              role="progressbar"
              aria-label="ความคืบหน้าการันตี"
              aria-valuemin={0}
              aria-valuemax={pityMax}
              aria-valuenow={activePity}
              style={{
                height: 4,
                borderRadius: 4,
                background: 'rgba(159, 180, 201, 0.16)',
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  height: '100%',
                  width: `${pityPct}%`,
                  background: 'linear-gradient(90deg, #9fb4c9, #d9a3bb)',
                  transition: 'width 0.6s ease',
                }}
              />
            </div>
          </div>

          {/* เส้นชีพจรหัวใจ ECG */}
          <svg
            viewBox="0 0 600 40"
            className="w-full max-w-[440px] h-[30px] mt-[22px] opacity-50"
            aria-hidden="true"
          >
            <path
              className="gacha-ecg"
              d="M0 20 H230 L246 20 L256 6 L268 34 L278 14 L286 20 H600"
              pathLength={100}
              fill="none"
              stroke="#9fb4c9"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          {g.stageAgeNotice && (
            <div className="text-[13px] mt-1 font-light" style={{ color: 'var(--g-muted)' }}>
              {g.stageAgeNotice}
            </div>
          )}
        </div>

        {/* ============ CARD PACK TEAR & 3D HOLOGRAPHIC CARD REVEAL ============ */}
        {phase === 'card_pack' && (
          <GachaCardPackModal
            results={activeResults}
            isTrial={lastMode === 'trial'}
            lastCount={lastCount}
            hasPhysicalInResult={hasPhysicalInResult}
            customerName={customer?.display_name || null}
            emblemUrl={g.emblemImageUrl}
            packCoverImageUrl={g.packCoverImageUrl}
            packPrimaryColor={g.packPrimaryColor || '#f48bc4'}
            autoTearPack={Boolean(g.autoTearPack)}
            enableSsrCutscene={g.enableSsrCutscene !== false}
            ssrCutsceneVideoUrl={g.ssrCutsceneVideoUrl || '/art/gacha-ssr-cutscene.mp4'}
            skipTearScene={(() => {
              try {
                return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
              } catch {
                return false;
              }
            })()}
            tiers={g.tiers}
            copy={cp}
            onDrawAgain={() => {
              setPhase('idle');
              if (lastMode === 'trial') handleTrialDraw(lastCount);
              else handleRealDraw(lastCount);
            }}
            onOpenTopup={() => {
              setPhase('idle');
              openTopupFlow(lastCount);
            }}
            onOpenClaim={() => {
              setPhase('idle');
              openClaimFlow();
            }}
            onClose={closeResultOverlay}
          />
        )}

        {/* ============ GRAVEYARD SPIRITS RISING SCENE (Canvas 2D เต็มจอ) ============ */}
        {phase === 'scene' && (
          <GachaGraveyardScene
            results={activeResults}
            tierColors={{
              ssr: getTierColor('ssr'),
              r: getTierColor('r'),
              n: getTierColor('n'),
            }}
            skipLabel={cp.sceneSkipLabel}
            captions={{
              shaking: cp.sceneCaption1,
              rising: cp.sceneCaption2,
              ssr: cp.sceneCaptionSsr,
              r: cp.sceneCaptionR,
              n: cp.sceneCaptionN,
            }}
            onDone={() => {
              const hasSsr = activeResults.some((it) => it.tier === 'ssr');
              const playSsrVideo =
                hasSsr &&
                g.enableSsrCutscene !== false &&
                Boolean(g.ssrCutsceneVideoUrl || '/art/gacha-ssr-cutscene.mp4');
              setPhase(playSsrVideo ? 'ssr_cutscene' : 'result');
            }}
          />
        )}

        {/* คัทซีนวิดีโอ SSR (กรณีเลือกโหมดฉากสุสานหรือปิดฉากแรก) */}
        {phase === 'ssr_cutscene' && (
          <GachaSsrCutsceneOverlay
            videoUrl={g.ssrCutsceneVideoUrl || '/art/gacha-ssr-cutscene.mp4'}
            muted={false}
            skipLabel={cp.ssrCutsceneSkipLabel || cp.sceneSkipLabel}
            onDone={() => setPhase('result')}
          />
        )}

        {/* ============ RESULT OVERLAY ============ */}
        {phase === 'result' && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="gacha-ov-title"
            className="fixed inset-0 z-[70] overflow-y-auto flex items-center justify-center p-4 sm:p-6"
            style={{
              background:
                'radial-gradient(ellipse at 50% 45%, rgba(14, 10, 20, 0.94), rgba(4, 3, 8, 0.98))',
            }}
          >
            <div className="w-full max-w-[1000px] my-auto py-6 flex flex-col items-center text-center">
              {lastMode === 'trial' && (
                <div
                  className="mb-2 px-3.5 py-1 rounded-full text-xs"
                  style={{
                    border: '1px dashed rgba(216, 193, 131, 0.55)',
                    color: 'var(--g-gold)',
                  }}
                >
                  {cp.trialResultNotice}
                </div>
              )}

              <div
                style={{
                  fontFamily: "'Cormorant Garamond', 'Prompt', serif",
                  fontStyle: 'italic',
                  fontSize: 20,
                  color: 'var(--g-gold)',
                  letterSpacing: '.06em',
                }}
              >
                {isSingleResult
                  ? g.resultEyebrowSingle || 'one heartbeat'
                  : g.resultEyebrowMulti || 'ten heartbeats'}
              </div>
              <h2
                id="gacha-ov-title"
                className="mt-1 mb-1.5 text-[28px] sm:text-[34px] font-light tracking-[0.04em]"
              >
                {g.tiers[bestTier].resultTitle}
              </h2>
              <p className="m-0 mb-7 text-[15px] sm:text-[16px]" style={{ color: 'var(--g-muted)' }}>
                {g.tiers[bestTier].resultSubtitle}
              </p>

              <div
                className={
                  isSingleResult
                    ? 'grid w-full max-w-[300px] grid-cols-1 gap-4 justify-center'
                    : 'grid w-full max-w-[960px] grid-cols-2 sm:grid-cols-5 gap-3.5 sm:gap-4 justify-center'
                }
              >
                {activeResults.map((r, idx) => {
                  const color = getTierColor(r.tier);
                  const tierMeta = g.tiers[r.tier];
                  const glow = r.tier === 'ssr' ? 40 : r.tier === 'r' ? 18 : 0;
                  const delaySec = (idx * 0.14 + (r.tier === 'ssr' ? 0.3 : 0)).toFixed(2);
                  return (
                    <article
                      key={`${r.id}-${idx}`}
                      className={r.tier === 'ssr' ? 'gacha-ssr-glow' : 'gacha-reveal'}
                      style={{
                        minWidth: 0,
                        borderRadius: 18,
                        background: 'var(--g-card)',
                        border: `1px solid ${color}`,
                        overflow: 'hidden',
                        animationDelay: `${delaySec}s`,
                        boxShadow: glow > 0 ? `0 0 ${glow}px ${color}44` : undefined,
                      }}
                    >
                      <div
                        style={{
                          position: 'relative',
                          aspectRatio: '1 / 1',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          background:
                            'repeating-linear-gradient(135deg, rgba(255,255,255,.035) 0 10px, rgba(255,255,255,0) 10px 20px), linear-gradient(160deg, #1a1424, #0e0a14)',
                        }}
                      >
                        {r.image_url ? (
                          <img
                            src={r.image_url}
                            alt={r.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <>
                            <svg
                              width={isSingleResult ? 72 : 40}
                              height={isSingleResult ? 72 : 40}
                              aria-hidden="true"
                              style={{ opacity: 0.8 }}
                            >
                              <use href="#gacha-spark" />
                            </svg>
                            <span
                              style={{
                                position: 'absolute',
                                left: 0,
                                right: 0,
                                bottom: 8,
                                fontSize: 11,
                                color: 'var(--g-muted)',
                                fontFamily: 'ui-monospace, monospace',
                              }}
                            >
                              {cp.prizePlaceholderLabel}
                            </span>
                          </>
                        )}

                        <span
                          style={{
                            position: 'absolute',
                            left: 10,
                            top: 10,
                            width: 30,
                            height: 30,
                            borderRadius: '50%',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            border: `1px solid ${color}`,
                            color,
                            fontFamily: "'Cormorant Garamond', serif",
                            fontStyle: 'italic',
                            fontWeight: 700,
                            fontSize: 14,
                            background: 'rgba(6, 4, 10, 0.78)',
                          }}
                        >
                          {tierMeta.label}
                        </span>
                      </div>

                      <div className="p-3 pb-3.5 space-y-1.5">
                        <div
                          style={{
                            fontSize: isSingleResult ? 17 : 13.5,
                            fontWeight: 500,
                            lineHeight: 1.4,
                            color: 'var(--g-bone)',
                          }}
                        >
                          {r.name}
                        </div>
                        <div style={{ fontSize: 12, color }}>{tierMeta.name}</div>

                        {!r.isTrial && r.reward_type === 'digital' && r.id > 0 && (
                          <a
                            href={`/api/gacha/draws/${r.id}/download`}
                            className="mt-1 inline-flex items-center justify-center gap-1.5 w-full py-1.5 rounded-full text-xs border transition-colors hover:bg-white/10"
                            style={{
                              borderColor: 'rgba(159, 180, 201, 0.45)',
                              color: 'var(--g-ash)',
                            }}
                          >
                            <Download className="w-3 h-3" />
                            <span>
                              {r.has_digital_file
                                ? cp.downloadReadyLabel
                                : cp.downloadPendingLabel}
                            </span>
                          </a>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>

              <div className="flex flex-wrap justify-center gap-3.5 mt-8">
                <button
                  ref={againBtnRef}
                  type="button"
                  className="gacha-pull main"
                  style={{ minWidth: 180, minHeight: 52, fontSize: 17 }}
                  onClick={() => {
                    setPhase('idle');
                    if (lastMode === 'trial') handleTrialDraw(lastCount);
                    else handleRealDraw(lastCount);
                  }}
                >
                  {lastMode === 'trial'
                    ? fmt(cp.againTrialTemplate, { count: lastCount })
                    : fmt(cp.againRealTemplate, { count: lastCount })}
                </button>

                {lastMode === 'trial' ? (
                  <button
                    type="button"
                    className="gacha-btn-s"
                    style={{ minHeight: 52, padding: '0 26px' }}
                    onClick={() => {
                      setPhase('idle');
                      openTopupFlow(lastCount);
                    }}
                  >
                    <Ticket className="w-4 h-4" />
                    <span>{cp.trialToRealButtonLabel}</span>
                  </button>
                ) : (
                  hasPhysicalInResult && (
                    <>
                      <button
                        type="button"
                        className="gacha-btn-s"
                        style={{ minHeight: 52, padding: '0 24px' }}
                        onClick={() => {
                          setPhase('idle');
                          openClaimFlow();
                        }}
                      >
                        <Package className="w-4 h-4" />
                        <span>{cp.claimModalOpenButtonLabel}</span>
                      </button>
                      <Link
                        to="/cart"
                        className="gacha-btn-s"
                        style={{
                          minHeight: 52,
                          padding: '0 24px',
                          color: 'var(--g-ash)',
                          borderColor: 'rgba(159, 180, 201, 0.5)',
                        }}
                      >
                        <svg
                          width="18"
                          height="18"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.6"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <use href="#gacha-i-cart" />
                        </svg>
                        <span>{cp.combineCartButtonLabel}</span>
                      </Link>
                    </>
                  )
                )}

                <button
                  type="button"
                  className="gacha-btn-s"
                  style={{
                    minHeight: 52,
                    padding: '0 26px',
                    color: 'var(--g-ash)',
                    borderColor: 'rgba(159, 180, 201, 0.5)',
                  }}
                  onClick={closeResultOverlay}
                >
                  {cp.closeResultButtonLabel}
                </button>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* ============ PANELS (ของรางวัล / ประวัติ & คลังรางวัล / กติกา) ============ */}
      <section
        id="gacha-panel"
        className="relative z-[2] max-w-[1240px] mx-auto px-5 sm:px-6 pt-6 pb-20"
      >
        <div className="flex items-center gap-4 mb-6">
          <div role="tablist" aria-label="รายละเอียดการสุ่ม" className="flex flex-wrap gap-2.5">
            {(
              [
                ['rates', tabRatesLabel],
                [
                  'history',
                  unclaimedPhysicalDraws.length > 0
                    ? `${tabHistoryBase} (${unclaimedPhysicalDraws.length})`
                    : tabHistoryBase,
                ],
                ['rules', tabRulesLabel],
              ] as const
            ).map(([id, label]) => {
              const on = panelTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={on}
                  className="gacha-tab"
                  onClick={() => setPanelTab(id)}
                  style={{
                    background: on ? 'rgba(159, 180, 201, 0.16)' : 'transparent',
                    color: on ? '#ece4da' : '#9fb4c9',
                    border: `1px solid ${on ? '#9fb4c9' : 'rgba(159, 180, 201, 0.25)'}`,
                  }}
                >
                  {label}
                </button>
              );
            })}
          </div>
          <div
            className="hidden sm:block flex-1 h-px"
            style={{ background: 'linear-gradient(90deg, var(--g-line), transparent)' }}
          />
        </div>

        {/* 1. แท็บของรางวัลและอัตราการออก */}
        {panelTab === 'rates' && (
          <div>
            <div className="flex flex-wrap gap-5">
              {TIER_ORDER.map((tk) => {
                const tierMeta = g.tiers[tk];
                const color = getTierColor(tk);
                const items = prizes.filter((p) => p.tier === tk);
                return (
                  <article
                    key={tk}
                    style={{
                      flex: '1 1 300px',
                      minWidth: 0,
                      padding: 26,
                      borderRadius: 20,
                      background: 'var(--g-card)',
                      border:
                        tk === 'ssr'
                          ? `1px solid ${color}80`
                          : '1px solid rgba(159, 180, 201, 0.2)',
                      boxShadow: tk === 'ssr' ? `0 0 30px ${color}22` : 'none',
                    }}
                  >
                    <div className="flex items-center gap-3.5">
                      <span className="gacha-medal" style={{ color }}>
                        <span
                          style={{
                            fontFamily: "'Cormorant Garamond', serif",
                            fontStyle: 'italic',
                            fontSize: 22,
                            fontWeight: 700,
                          }}
                        >
                          {tierMeta.label}
                        </span>
                      </span>
                      <div className="flex-1 min-w-0">
                        <div className="text-[19px] font-medium" style={{ color: 'var(--g-bone)' }}>
                          {tierMeta.name}
                        </div>
                        <div className="text-[14px]" style={{ color: 'var(--g-muted)' }}>
                          {fmt(cp.cardRateTemplate, { rate: tierMeta.rate })}
                        </div>
                      </div>
                    </div>

                    <ul className="mt-[18px] mb-0 p-0 list-none flex flex-col gap-3">
                      {items.map((it) => (
                        <li
                          key={it.id}
                          className="flex items-center gap-3 text-[15px] leading-[1.5]"
                          style={{ color: 'var(--g-bone)' }}
                        >
                          {it.image_url ? (
                            <img
                              src={it.image_url}
                              alt=""
                              className="w-10 h-10 rounded-lg object-cover border border-white/10 shrink-0"
                            />
                          ) : (
                            <svg
                              width="10"
                              height="10"
                              aria-hidden="true"
                              className="shrink-0"
                            >
                              <use href="#gacha-spark" />
                            </svg>
                          )}
                          <div className="min-w-0 flex-1">
                            <div className="truncate">{it.name}</div>
                            <div
                              className="text-[12px] flex flex-wrap gap-2"
                              style={{ color: 'var(--g-muted)' }}
                            >
                              <span>
                                {it.reward_type === 'digital'
                                  ? cp.rewardTypeDigitalLabel
                                  : cp.rewardTypePhysicalLabel}
                              </span>
                              {it.stock !== null && (
                                <span style={{ color: it.stock > 0 ? 'var(--g-gold)' : 'var(--g-rose)' }}>
                                  ·{' '}
                                  {it.stock > 0
                                    ? fmt(cp.stockLeftTemplate, { stock: it.stock })
                                    : cp.stockOutLabel}
                                </span>
                              )}
                            </div>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </article>
                );
              })}
            </div>
            {ratesFootnoteText && (
              <p className="mt-[18px] mb-0 text-[14px]" style={{ color: 'var(--g-muted)' }}>
                {ratesFootnoteText}
              </p>
            )}
          </div>
        )}

        {/* 2. แท็บคลังรางวัลของฉัน & ประวัติการสุ่ม / เติมตั๋ว */}
        {panelTab === 'history' && (
          <div className="space-y-6">
            {!customer ? (
              <div
                className="p-6 rounded-[20px] flex flex-wrap items-center justify-between gap-4"
                style={{
                  background: 'var(--g-card)',
                  border: '1px solid var(--g-line)',
                }}
              >
                <div className="space-y-1">
                  <div className="text-base font-medium">{cp.guestBoxTitle}</div>
                  <div className="text-sm" style={{ color: 'var(--g-muted)' }}>
                    {cp.guestBoxSubtitle}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    pendingActionAfterAuth.current = null;
                    setAuthModalOpen(true);
                  }}
                  className="gacha-btn-s"
                >
                  <LogIn className="w-4 h-4" />
                  <span>{cp.guestBoxButtonLabel}</span>
                </button>
              </div>
            ) : (
              <>
                {unclaimedPhysicalDraws.length > 0 && (
                  <div
                    className="p-5 rounded-[20px] flex flex-wrap items-center justify-between gap-4"
                    style={{
                      background: 'rgba(217, 163, 187, 0.08)',
                      border: '1px solid rgba(217, 163, 187, 0.45)',
                    }}
                  >
                    <div>
                      <div className="text-base font-medium">
                        {fmt(cp.unclaimedBoxTitle, { count: unclaimedPhysicalDraws.length })}
                      </div>
                      <div className="text-xs sm:text-sm mt-0.5" style={{ color: 'var(--g-muted)' }}>
                        {cp.unclaimedBoxSubtitle}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2.5">
                      <button type="button" onClick={openClaimFlow} className="gacha-btn-s">
                        <Package className="w-4 h-4" />
                        <span>
                          {fmt(cp.unclaimedBoxClaimBtn, { count: unclaimedPhysicalDraws.length })}
                        </span>
                      </button>
                      <Link
                        to="/cart"
                        className="gacha-btn-s"
                        style={{
                          color: 'var(--g-ash)',
                          borderColor: 'rgba(159, 180, 201, 0.45)',
                        }}
                      >
                        <span>{cp.unclaimedBoxCartBtn}</span>
                      </Link>
                    </div>
                  </div>
                )}

                <div
                  style={{
                    borderRadius: 20,
                    background: 'var(--g-card)',
                    border: '1px solid var(--g-line)',
                    padding: '12px 24px',
                  }}
                >
                  <div className="flex items-center justify-between py-2 border-b border-white/10">
                    <span className="text-sm font-medium" style={{ color: 'var(--g-ash)' }}>
                      {fmt(cp.historyBoxTitle, { count: myDraws.length })}
                    </span>
                    <button
                      type="button"
                      onClick={loadPoolAndWallet}
                      className="text-xs inline-flex items-center gap-1 cursor-pointer opacity-75 hover:opacity-100"
                      style={{ color: 'var(--g-muted)' }}
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>{cp.historyRefreshLabel}</span>
                    </button>
                  </div>

                  {myDraws.length === 0 ? (
                    <p className="py-8 text-center text-sm m-0" style={{ color: 'var(--g-muted)' }}>
                      {cp.historyEmptyLabel}
                    </p>
                  ) : (
                    myDraws.map((d) => {
                      const color = getTierColor(d.tier);
                      return (
                        <div
                          key={d.id}
                          className="flex flex-wrap items-center gap-3.5 py-4 border-b last:border-b-0"
                          style={{ borderColor: 'rgba(159, 180, 201, 0.12)' }}
                        >
                          <span
                            style={{
                              width: 36,
                              height: 36,
                              borderRadius: '50%',
                              flex: 'none',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              border: `1px solid ${color}`,
                              color,
                              fontFamily: "'Cormorant Garamond', serif",
                              fontStyle: 'italic',
                              fontWeight: 700,
                              fontSize: 15,
                            }}
                          >
                            {g.tiers[d.tier].label}
                          </span>

                          <div className="flex-1 min-w-[160px]">
                            <div className="text-[15.5px]" style={{ color: 'var(--g-bone)' }}>
                              {d.prize_name}
                            </div>
                            <div className="text-[12px]" style={{ color: 'var(--g-muted)' }}>
                              {d.created_at}
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            {d.reward_type === 'digital' ? (
                              <a
                                href={`/api/gacha/draws/${d.id}/download`}
                                className="px-3.5 py-1.5 rounded-full text-xs border inline-flex items-center gap-1.5 hover:bg-white/10"
                                style={{
                                  borderColor: 'rgba(159, 180, 201, 0.45)',
                                  color: 'var(--g-ash)',
                                }}
                              >
                                <Download className="w-3.5 h-3.5" />
                                <span>
                                  {d.has_digital_file
                                    ? cp.downloadReadyLabel
                                    : cp.downloadPendingLabel}
                                </span>
                              </a>
                            ) : d.claim_status === 'claimed' && d.claimed_order_code ? (
                              <Link
                                to="/track"
                                className="px-3.5 py-1.5 rounded-full text-xs border font-mono"
                                style={{
                                  borderColor: 'rgba(216, 193, 131, 0.45)',
                                  color: 'var(--g-gold)',
                                }}
                              >
                                {fmt(cp.claimedOrderLinkTemplate, { code: d.claimed_order_code })}
                              </Link>
                            ) : (
                              <button
                                type="button"
                                onClick={openClaimFlow}
                                className="px-3.5 py-1.5 rounded-full text-xs border cursor-pointer hover:bg-white/10"
                                style={{
                                  borderColor: 'rgba(217, 163, 187, 0.55)',
                                  color: 'var(--g-rose)',
                                }}
                              >
                                {cp.unclaimedRowBtnLabel}
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {myTopups.length > 0 && (
                  <div
                    style={{
                      borderRadius: 20,
                      background: 'var(--g-card)',
                      border: '1px solid var(--g-line)',
                      padding: '16px 24px',
                    }}
                  >
                    <div className="text-sm font-medium mb-3" style={{ color: 'var(--g-gold)' }}>
                      {cp.topupStatusBoxTitle}
                    </div>
                    <div className="space-y-2.5">
                      {myTopups.map((t) => (
                        <div
                          key={t.id}
                          className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm py-2 border-b last:border-b-0"
                          style={{ borderColor: 'rgba(159, 180, 201, 0.1)' }}
                        >
                          <div>
                            <span className="font-mono text-[var(--g-gold)] mr-2">
                              {t.topup_code}
                            </span>
                            <span>
                              {t.pack_label} (+{t.tickets_count} ตั๋ว · ฿
                              {t.amount.toLocaleString()})
                            </span>
                            {t.admin_note && (
                              <div className="text-xs text-rose-300 mt-0.5">
                                หมายเหตุร้านค้า: {t.admin_note}
                              </div>
                            )}
                          </div>
                          <span
                            className="px-2.5 py-0.5 rounded-full text-xs border"
                            style={{
                              borderColor:
                                t.status === 'approved'
                                  ? 'rgba(116, 218, 172, 0.5)'
                                  : t.status === 'rejected'
                                    ? 'rgba(255, 128, 168, 0.5)'
                                    : 'rgba(216, 193, 131, 0.5)',
                              color:
                                t.status === 'approved'
                                  ? '#cbf7e2'
                                  : t.status === 'rejected'
                                    ? '#ffd6e2'
                                    : 'var(--g-gold)',
                            }}
                          >
                            {GACHA_TOPUP_STATUS_LABELS[t.status]}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}

            {trialHistory.length > 0 && (
              <div
                style={{
                  borderRadius: 20,
                  background: 'var(--g-card)',
                  border: '1px dashed rgba(159, 180, 201, 0.25)',
                  padding: '12px 24px',
                }}
              >
                <div className="text-xs py-2" style={{ color: 'var(--g-muted)' }}>
                  {cp.trialHistoryBoxTitle}
                </div>
                {trialHistory.map((h, idx) => {
                  const color = getTierColor(h.tier);
                  return (
                    <div
                      key={idx}
                      className="flex items-center gap-3.5 py-3 border-t"
                      style={{ borderColor: 'rgba(159, 180, 201, 0.1)' }}
                    >
                      <span
                        style={{
                          width: 32,
                          height: 32,
                          borderRadius: '50%',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          border: `1px solid ${color}`,
                          color,
                          fontFamily: "'Cormorant Garamond', serif",
                          fontStyle: 'italic',
                          fontWeight: 700,
                          fontSize: 13,
                        }}
                      >
                        {g.tiers[h.tier].label}
                      </span>
                      <span className="flex-1 text-sm">{h.name}</span>
                      <span className="text-xs" style={{ color: 'var(--g-muted)' }}>
                        {h.when}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* 3. แท็บกติกาและคำเตือน 18+ */}
        {panelTab === 'rules' && (
          <div className="flex flex-wrap gap-5">
            <div
              style={{
                flex: '2 1 460px',
                minWidth: 0,
                padding: '26px 30px',
                borderRadius: 20,
                background: 'var(--g-card)',
                border: '1px solid var(--g-line)',
              }}
            >
              <ul className="m-0 p-0 list-none flex flex-col gap-3.5 text-[15.5px] leading-[1.7]">
                {g.showAutoPriceRule !== false && (
                  <li className="flex gap-3 items-baseline">
                    <svg width="10" height="10" aria-hidden="true" className="shrink-0">
                      <use href="#gacha-spark" />
                    </svg>
                    <span>
                      {fmt(cp.autoPriceRuleTemplate, {
                        singlePrice: g.singlePrice.toLocaleString(),
                        tickets: tenTicketCost,
                        tenPrice: g.tenPrice.toLocaleString(),
                      })}
                    </span>
                  </li>
                )}
                {g.rules.map((ru, i) => (
                  <li key={i} className="flex gap-3 items-baseline">
                    <svg width="10" height="10" aria-hidden="true" className="shrink-0">
                      <use href="#gacha-spark" />
                    </svg>
                    <span>{ru}</span>
                  </li>
                ))}
              </ul>
            </div>

            {g.showWarningBox !== false && (
              <div
                style={{
                  flex: '1 1 280px',
                  minWidth: 0,
                  padding: '26px 28px',
                  borderRadius: 20,
                  border: '1px dashed rgba(216, 193, 131, 0.55)',
                  background: 'rgba(216, 193, 131, 0.05)',
                }}
              >
                <div className="text-[18px] font-medium" style={{ color: 'var(--g-gold)' }}>
                  {g.warningTitle}
                </div>
                <p
                  className="mt-2.5 mb-0 text-[15px] leading-[1.8]"
                  style={{ color: 'var(--g-muted)' }}
                >
                  {g.warningBody}
                </p>
              </div>
            )}
          </div>
        )}

        {/* เสียงกระซิบปิดท้าย */}
        {g.closingWhisper && (
          <div className="mt-[72px] flex flex-col items-center gap-2.5 text-center">
            <svg
              viewBox="0 0 600 40"
              className="w-full max-w-[520px] h-[34px] opacity-45"
              aria-hidden="true"
            >
              <path d="M0 20 H600" stroke="#9fb4c9" strokeWidth="1.4" strokeLinecap="round" />
            </svg>
            <div className="text-[15px] tracking-[0.04em]" style={{ color: 'var(--g-muted)' }}>
              {g.closingWhisper}
            </div>
          </div>
        )}
      </section>

      <div className="gacha-grain" aria-hidden="true" />

      {/* ==================== MODAL A: เข้าสู่ระบบ / สมัครสมาชิกด่วน ==================== */}
      {authModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="เข้าสู่ระบบสำหรับสุ่มกาชา"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
          onClick={() => setAuthModalOpen(false)}
        >
          <div
            className="w-full max-w-md p-6 sm:p-7 rounded-[24px] space-y-5"
            style={{
              background: '#0e0a14',
              border: '1px solid rgba(159, 180, 201, 0.35)',
              boxShadow: '0 24px 60px rgba(0,0,0,0.85)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="font-serif italic text-lg" style={{ color: 'var(--g-gold)' }}>
                  {cp.authEyebrow}
                </div>
                <h2 className="m-0 text-xl font-medium">
                  {authMode === 'login' ? cp.authLoginHeading : cp.authRegisterHeading}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setAuthModalOpen(false)}
                className="w-9 h-9 rounded-full border border-white/15 inline-flex items-center justify-center cursor-pointer"
                style={{ color: 'var(--g-muted)' }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setAuthMode('login');
                  setAuthError(null);
                }}
                className="py-2 rounded-full text-xs sm:text-sm font-medium cursor-pointer border"
                style={{
                  background:
                    authMode === 'login' ? 'rgba(159, 180, 201, 0.18)' : 'transparent',
                  borderColor:
                    authMode === 'login' ? 'var(--g-ash)' : 'rgba(159, 180, 201, 0.25)',
                  color: 'var(--g-bone)',
                }}
              >
                <LogIn className="w-3.5 h-3.5 inline mr-1.5" />
                เข้าสู่ระบบ
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode('register');
                  setAuthError(null);
                }}
                className="py-2 rounded-full text-xs sm:text-sm font-medium cursor-pointer border"
                style={{
                  background:
                    authMode === 'register' ? 'rgba(217, 163, 187, 0.18)' : 'transparent',
                  borderColor:
                    authMode === 'register' ? 'var(--g-rose)' : 'rgba(159, 180, 201, 0.25)',
                  color: 'var(--g-bone)',
                }}
              >
                <UserPlus className="w-3.5 h-3.5 inline mr-1.5" />
                สมัครสมาชิก
              </button>
            </div>

            <form onSubmit={handleAuthSubmit} className="space-y-3.5">
              {authMode === 'register' && (
                <div>
                  <label className="block text-xs mb-1" style={{ color: 'var(--g-muted)' }}>
                    ชื่อที่แสดง
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={authName}
                    onChange={(e) => setAuthName(e.target.value)}
                    placeholder="ชื่อเล่นของคุณ"
                    className="gacha-field"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs mb-1" style={{ color: 'var(--g-muted)' }}>
                  อีเมล
                </label>
                <input
                  type="email"
                  required
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="gacha-field"
                />
              </div>

              <div>
                <label className="block text-xs mb-1" style={{ color: 'var(--g-muted)' }}>
                  รหัสผ่าน (อย่างน้อย 8 ตัวอักษร)
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  placeholder="••••••••"
                  className="gacha-field"
                />
              </div>

              {authError && (
                <div className="p-3 rounded-xl text-xs border border-rose-400/40 bg-rose-950/40 text-rose-200">
                  {authError}
                </div>
              )}

              <button
                type="submit"
                disabled={authSubmitting}
                className="gacha-pull main w-full !min-h-[50px] !text-base"
              >
                {authSubmitting
                  ? 'กำลังดำเนินการ...'
                  : authMode === 'login'
                    ? cp.authSubmitLoginLabel
                    : cp.authSubmitRegisterLabel}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ==================== MODAL B: ซื้อตั๋วสุ่ม (โอนเงินแนบสลิป) ==================== */}
      {topupModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={cp.topupHeading}
          className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
          onClick={() => setTopupModalOpen(false)}
        >
          <div
            className="w-full max-w-lg my-auto p-6 sm:p-7 rounded-[24px] space-y-5"
            style={{
              background: '#0e0a14',
              border: '1px solid rgba(216, 193, 131, 0.4)',
              boxShadow: '0 24px 60px rgba(0,0,0,0.85)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="font-serif italic text-lg" style={{ color: 'var(--g-gold)' }}>
                  {cp.topupEyebrow}
                </div>
                <h2 className="m-0 text-xl font-medium">{cp.topupHeading}</h2>
              </div>
              <button
                type="button"
                onClick={() => setTopupModalOpen(false)}
                className="w-9 h-9 rounded-full border border-white/15 inline-flex items-center justify-center cursor-pointer"
                style={{ color: 'var(--g-muted)' }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {topupSuccess ? (
              <div className="space-y-4 text-center py-3">
                <div
                  className="w-12 h-12 mx-auto rounded-full flex items-center justify-center border"
                  style={{
                    borderColor: 'var(--g-gold)',
                    color: 'var(--g-gold)',
                    background: 'rgba(216, 193, 131, 0.12)',
                  }}
                >
                  <Check className="w-6 h-6" />
                </div>
                <h3 className="m-0 text-lg font-medium">{cp.topupSuccessHeading}</h3>
                <p className="m-0 text-sm leading-relaxed" style={{ color: 'var(--g-muted)' }}>
                  รหัสอ้างอิง{' '}
                  <strong className="font-mono text-[var(--g-gold)]">
                    {topupSuccess.topup_code}
                  </strong>{' '}
                  (+{topupSuccess.tickets_count} ตั๋ว · ฿{topupSuccess.amount.toLocaleString()}){' '}
                  {cp.topupSuccessBody}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setTopupSuccess(null);
                    setTopupModalOpen(false);
                  }}
                  className="gacha-btn-s"
                >
                  {cp.closeResultButtonLabel}
                </button>
              </div>
            ) : (
              <form onSubmit={handleTopupSubmit} className="space-y-4">
                <div className="space-y-2">
                  <label className="block text-xs font-medium" style={{ color: 'var(--g-muted)' }}>
                    {cp.topupStep1Label}
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {g.packs.map((pk) => {
                      const active = selectedPackId === pk.id;
                      return (
                        <button
                          key={pk.id}
                          type="button"
                          onClick={() => setSelectedPackId(pk.id)}
                          className="p-3.5 rounded-2xl text-left cursor-pointer border transition-colors"
                          style={{
                            background: active ? 'rgba(216, 193, 131, 0.12)' : 'rgba(6, 4, 10, 0.6)',
                            borderColor: active ? 'var(--g-gold)' : 'rgba(159, 180, 201, 0.22)',
                          }}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-medium text-sm">{pk.label}</span>
                            {pk.badge && (
                              <span
                                className="text-[11px] px-2 py-0.5 rounded-full"
                                style={{
                                  background: 'rgba(217, 163, 187, 0.2)',
                                  color: 'var(--g-rose)',
                                }}
                              >
                                {pk.badge}
                              </span>
                            )}
                          </div>
                          <div className="mt-1 text-base font-medium" style={{ color: 'var(--g-gold)' }}>
                            ฿{pk.price.toLocaleString()}
                          </div>
                        </button>
                      );
                    })}

                    <button
                      type="button"
                      onClick={() => setSelectedPackId('custom')}
                      className="p-3.5 rounded-2xl text-left cursor-pointer border transition-colors"
                      style={{
                        background:
                          selectedPackId === 'custom'
                            ? 'rgba(159, 180, 201, 0.14)'
                            : 'rgba(6, 4, 10, 0.6)',
                        borderColor:
                          selectedPackId === 'custom'
                            ? 'var(--g-ash)'
                            : 'rgba(159, 180, 201, 0.22)',
                      }}
                    >
                      <div className="font-medium text-sm">{cp.topupCustomPackTitle}</div>
                      <div className="mt-1 text-xs" style={{ color: 'var(--g-muted)' }}>
                        {fmt(cp.topupCustomPackSub, { price: g.singlePrice.toLocaleString() })}
                      </div>
                    </button>
                  </div>

                  {selectedPackId === 'custom' && (
                    <div className="pt-1">
                      <input
                        type="number"
                        min={1}
                        max={200}
                        value={customTickets}
                        onChange={(e) => setCustomTickets(e.target.value)}
                        className="gacha-field"
                        placeholder="จำนวนตั๋วที่ต้องการ (1-200)"
                      />
                    </div>
                  )}
                </div>

                <div
                  className="p-4 rounded-2xl space-y-2.5"
                  style={{
                    background: 'rgba(6, 4, 10, 0.72)',
                    border: '1px solid var(--g-line)',
                  }}
                >
                  <div className="flex items-center justify-between text-xs" style={{ color: 'var(--g-muted)' }}>
                    <span>{cp.topupStep2Label}</span>
                    <strong className="text-base" style={{ color: 'var(--g-gold)' }}>
                      ยอดโอน ฿{(activePack?.price || 0).toLocaleString()}
                    </strong>
                  </div>

                  {config.payment.qrImageUrl && (
                    <img
                      src={config.payment.qrImageUrl}
                      alt="QR ชำระเงิน"
                      className="w-40 h-40 mx-auto rounded-xl object-contain bg-white p-1.5"
                    />
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
                    <div>
                      <div>{config.payment.bankName}</div>
                      <div className="font-mono font-medium" style={{ color: 'var(--g-bone)' }}>
                        {config.payment.accountNumber}
                      </div>
                      <div style={{ color: 'var(--g-muted)' }}>{config.payment.accountHolder}</div>
                    </div>
                    <button
                      type="button"
                      onClick={copyBankAccount}
                      className="px-3 py-1.5 rounded-full text-xs border cursor-pointer inline-flex items-center gap-1.5"
                      style={{
                        borderColor: 'rgba(159, 180, 201, 0.35)',
                        color: 'var(--g-ash)',
                      }}
                    >
                      {copiedBank ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedBank ? 'คัดลอกแล้ว' : 'คัดลอกเลขบัญชี'}</span>
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-medium" style={{ color: 'var(--g-muted)' }}>
                    {cp.topupStep3Label}
                  </label>
                  <label
                    className="flex flex-col items-center justify-center gap-2 p-4 rounded-2xl border border-dashed cursor-pointer hover:bg-white/5"
                    style={{ borderColor: 'rgba(217, 163, 187, 0.5)' }}
                  >
                    {topupSlipPreview ? (
                      <img
                        src={topupSlipPreview}
                        alt="ตัวอย่างสลิป"
                        className="max-h-40 rounded-xl object-contain"
                      />
                    ) : (
                      <>
                        <Upload className="w-5 h-5" style={{ color: 'var(--g-rose)' }} />
                        <span className="text-xs sm:text-sm" style={{ color: 'var(--g-rose)' }}>
                          {cp.topupUploadPrompt}
                        </span>
                      </>
                    )}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="sr-only"
                      onChange={(e) => handleSlipSelect(e, 'topup')}
                    />
                  </label>
                </div>

                <div>
                  <input
                    type="text"
                    value={topupNote}
                    onChange={(e) => setTopupNote(e.target.value)}
                    placeholder={cp.topupNotePlaceholder}
                    className="gacha-field"
                  />
                </div>

                {topupError && (
                  <div className="p-3 rounded-xl text-xs border border-rose-400/40 bg-rose-950/40 text-rose-200">
                    {topupError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={topupSubmitting}
                  className="gacha-pull main w-full !min-h-[52px] !text-base"
                >
                  {topupSubmitting ? (
                    <span className="inline-flex items-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      กำลังส่งสลิป...
                    </span>
                  ) : (
                    fmt(cp.topupSubmitTemplate, { tickets: activePack?.tickets || 1 })
                  )}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* ==================== MODAL C: แจ้งที่อยู่จัดส่งของรางวัลจริง ==================== */}
      {claimModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={cp.claimHeading}
          className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
          onClick={() => setClaimModalOpen(false)}
        >
          <div
            className="w-full max-w-xl my-auto p-6 sm:p-7 rounded-[24px] space-y-5"
            style={{
              background: '#0e0a14',
              border: '1px solid rgba(217, 163, 187, 0.45)',
              boxShadow: '0 24px 60px rgba(0,0,0,0.85)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="font-serif italic text-lg" style={{ color: 'var(--g-gold)' }}>
                  {cp.claimEyebrow}
                </div>
                <h2 className="m-0 text-xl font-medium">{cp.claimHeading}</h2>
              </div>
              <button
                type="button"
                onClick={() => setClaimModalOpen(false)}
                className="w-9 h-9 rounded-full border border-white/15 inline-flex items-center justify-center cursor-pointer"
                style={{ color: 'var(--g-muted)' }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {claimSuccessOrder ? (
              <div className="space-y-4 text-center py-4">
                <div
                  className="w-12 h-12 mx-auto rounded-full flex items-center justify-center border"
                  style={{
                    borderColor: 'var(--g-gold)',
                    color: 'var(--g-gold)',
                    background: 'rgba(216, 193, 131, 0.12)',
                  }}
                >
                  <Check className="w-6 h-6" />
                </div>
                <h3 className="m-0 text-lg font-medium">
                  {fmt(cp.claimSuccessHeading, { count: claimSuccessOrder.claimed_count })}
                </h3>
                <div
                  className="p-4 rounded-2xl font-mono text-2xl font-bold"
                  style={{
                    background: 'rgba(6, 4, 10, 0.8)',
                    border: '1px solid var(--g-gold)',
                    color: 'var(--g-rose)',
                  }}
                >
                  {claimSuccessOrder.order_code}
                </div>
                <p className="m-0 text-xs sm:text-sm" style={{ color: 'var(--g-muted)' }}>
                  {fmt(cp.claimSuccessBody, { last4: claimSuccessOrder.phone_last4 })}
                </p>
                <div className="flex flex-wrap justify-center gap-3 pt-2">
                  <Link to="/track" className="gacha-btn-s">
                    ไปหน้าเช็กพัสดุ
                  </Link>
                  <button
                    type="button"
                    onClick={() => setClaimModalOpen(false)}
                    className="gacha-btn-s"
                    style={{
                      color: 'var(--g-ash)',
                      borderColor: 'rgba(159, 180, 201, 0.45)',
                    }}
                  >
                    {cp.closeResultButtonLabel}
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleClaimSubmit} className="space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs" style={{ color: 'var(--g-muted)' }}>
                    <span>{cp.claimSelectLabel}</span>
                    <Link to="/cart" className="underline" style={{ color: 'var(--g-ash)' }}>
                      {cp.claimCombineCartLink}
                    </Link>
                  </div>
                  <div className="max-h-36 overflow-y-auto space-y-1.5 p-2.5 rounded-2xl border border-white/10 bg-black/30">
                    {unclaimedPhysicalDraws.map((d) => {
                      const checked = selectedDrawIds.includes(d.id);
                      return (
                        <label
                          key={d.id}
                          className="flex items-center gap-2.5 text-xs sm:text-sm py-1 cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) =>
                              setSelectedDrawIds((prev) =>
                                e.target.checked
                                  ? [...prev, d.id]
                                  : prev.filter((id) => id !== d.id)
                              )
                            }
                          />
                          <span
                            className="font-serif italic font-bold"
                            style={{ color: getTierColor(d.tier) }}
                          >
                            [{g.tiers[d.tier].label}]
                          </span>
                          <span className="truncate">{d.prize_name}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                {savedAddresses.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {savedAddresses.map((addr) => (
                      <button
                        key={addr.id}
                        type="button"
                        onClick={() => {
                          setShipName(addr.recipient_name);
                          setShipPhone(addr.phone);
                          setShipAddress(addr.address_line);
                          setShipProvince(addr.province);
                          setShipPostal(addr.postal_code);
                        }}
                        className="px-3 py-1 rounded-full text-xs border border-white/15 hover:border-white/40 cursor-pointer"
                        style={{ color: 'var(--g-ash)' }}
                      >
                        ใช้ที่อยู่: {addr.label}
                      </button>
                    ))}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    value={shipName}
                    onChange={(e) => setShipName(e.target.value)}
                    placeholder="ชื่อ-นามสกุลผู้รับ"
                    className="gacha-field"
                  />
                  <input
                    type="tel"
                    required
                    value={shipPhone}
                    onChange={(e) => setShipPhone(e.target.value)}
                    placeholder="เบอร์โทรศัพท์ (9–10 หลัก)"
                    className="gacha-field"
                  />
                  <div className="sm:col-span-2">
                    <textarea
                      rows={2}
                      required
                      value={shipAddress}
                      onChange={(e) => setShipAddress(e.target.value)}
                      placeholder="บ้านเลขที่ ซอย ถนน ตำบล/แขวง อำเภอ/เขต"
                      className="gacha-field"
                    />
                  </div>
                  <input
                    type="text"
                    required
                    value={shipProvince}
                    onChange={(e) => setShipProvince(e.target.value)}
                    placeholder="จังหวัด"
                    className="gacha-field"
                  />
                  <input
                    type="text"
                    required
                    maxLength={5}
                    value={shipPostal}
                    onChange={(e) => setShipPostal(e.target.value.replace(/\D/g, '').slice(0, 5))}
                    placeholder="รหัสไปรษณีย์ 5 หลัก"
                    className="gacha-field"
                  />
                </div>

                {g.claimShippingFee > 0 ? (
                  <div
                    className="p-4 rounded-2xl space-y-2.5"
                    style={{
                      background: 'rgba(6, 4, 10, 0.72)',
                      border: '1px solid var(--g-line)',
                    }}
                  >
                    <div className="flex justify-between text-xs sm:text-sm">
                      <span style={{ color: 'var(--g-muted)' }}>{cp.claimShippingFeeLabel}</span>
                      <strong style={{ color: 'var(--g-gold)' }}>
                        ฿{g.claimShippingFee.toLocaleString()}
                      </strong>
                    </div>
                    <div className="text-xs" style={{ color: 'var(--g-muted)' }}>
                      {config.payment.bankName} ·{' '}
                      <span className="font-mono text-[var(--g-bone)]">
                        {config.payment.accountNumber}
                      </span>{' '}
                      ({config.payment.accountHolder})
                    </div>
                    <label
                      className="flex flex-col items-center justify-center gap-1.5 p-3 rounded-xl border border-dashed cursor-pointer hover:bg-white/5"
                      style={{ borderColor: 'rgba(217, 163, 187, 0.5)' }}
                    >
                      {claimSlipPreview ? (
                        <img
                          src={claimSlipPreview}
                          alt="ตัวอย่างสลิปค่าส่ง"
                          className="max-h-32 rounded-lg object-contain"
                        />
                      ) : (
                        <span className="text-xs" style={{ color: 'var(--g-rose)' }}>
                          + แนบรูปสลิปโอนค่าจัดส่ง (฿{g.claimShippingFee})
                        </span>
                      )}
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="sr-only"
                        onChange={(e) => handleSlipSelect(e, 'claim')}
                      />
                    </label>
                  </div>
                ) : (
                  <div className="text-xs text-emerald-300">{cp.claimFreeShippingText}</div>
                )}

                <input
                  type="text"
                  value={shipNote}
                  onChange={(e) => setShipNote(e.target.value)}
                  placeholder={cp.claimNotePlaceholder}
                  className="gacha-field"
                />

                {claimError && (
                  <div className="p-3 rounded-xl text-xs border border-rose-400/40 bg-rose-950/40 text-rose-200">
                    {claimError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={claimSubmitting}
                  className="gacha-pull main w-full !min-h-[50px] !text-base"
                >
                  {claimSubmitting
                    ? 'กำลังบันทึกใบจัดส่ง...'
                    : fmt(cp.claimSubmitTemplate, { count: selectedDrawIds.length })}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
