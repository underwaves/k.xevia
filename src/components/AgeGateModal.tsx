import React, { useEffect, useRef, useState } from 'react';
import { useSite } from '@/context/SiteContext';
import {
  GoldSparkle,
  GothicButterfly,
  GothicRose,
  HeartbeatEcgLine,
  SpiritFlame,
  XevieCrest,
  XevieWordmarkLogo,
} from './GhostBrideOrnaments';

const PERMANENT_KEY = 'xevie-age-18plus-confirmed';
const LOCAL_KEY = 'xevie-age-verified-until';
const SESSION_KEY = 'xevie-age-verified-session';
const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

function checkIsVerified(): boolean {
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get('reset-age') === '1') {
      localStorage.removeItem(PERMANENT_KEY);
      localStorage.removeItem(LOCAL_KEY);
      sessionStorage.removeItem(SESSION_KEY);
      return false;
    }
    if (localStorage.getItem(PERMANENT_KEY) === '1') return true;
    const until = Number(localStorage.getItem(LOCAL_KEY) || '0');
    if (until > Date.now()) return true;
    return sessionStorage.getItem(SESSION_KEY) === '1';
  } catch {
    return false;
  }
}

export function AgeGateModal({
  onVerifiedChange,
}: {
  onVerifiedChange: (verified: boolean) => void;
}) {
  const { config } = useSite();
  const [verified, setVerified] = useState<boolean>(checkIsVerified);
  const [declined, setDeclined] = useState(false);

  const confirmBtnRef = useRef<HTMLButtonElement | null>(null);
  const retryBtnRef = useRef<HTMLButtonElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    onVerifiedChange(verified);
  }, [verified, onVerifiedChange]);

  useEffect(() => {
    if (verified) return;
    const focusPrimary = () => {
      if (declined) {
        retryBtnRef.current?.focus();
      } else {
        confirmBtnRef.current?.focus();
      }
    };

    const win = window as unknown as { __XEVIE_LOADER_ACTIVE__?: boolean };
    let timer = 0;
    if (!win.__XEVIE_LOADER_ACTIVE__) {
      timer = window.setTimeout(focusPrimary, 30);
    }

    const onLoaderDone = () => {
      window.setTimeout(focusPrimary, 40);
    };
    window.addEventListener('xevie:loader-done', onLoaderDone);

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('xevie:loader-done', onLoaderDone);
      document.body.style.overflow = prevOverflow;
    };
  }, [verified, declined]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      return;
    }
    if (e.key !== 'Tab' || !dialogRef.current) return;
    const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
      'button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'
    );
    if (focusables.length === 0) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (e.shiftKey) {
      if (document.activeElement === first) {
        e.preventDefault();
        last.focus();
      }
    } else if (document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  const handleConfirm = () => {
    try {
      sessionStorage.setItem(SESSION_KEY, '1');
      if (config.ageGate.persistence === 'session') {
        localStorage.removeItem(PERMANENT_KEY);
        localStorage.removeItem(LOCAL_KEY);
      } else {
        localStorage.removeItem(PERMANENT_KEY);
        localStorage.setItem(LOCAL_KEY, String(Date.now() + THIRTY_DAYS_MS));
      }
    } catch {
      // ignore storage errors
    }
    setVerified(true);
  };

  const handleExit = () => {
    setDeclined(true);
    try {
      window.location.href = 'https://www.google.com';
    } catch {
      // fallback to declined notice if blocked
    }
  };

  if (verified) return null;

  const titleText =
    config.ageGate.title && config.ageGate.title !== 'ห้องหอของเซวี่'
      ? config.ageGate.title
      : 'ยินดีต้อนรับสู่ห้องหอของเซวี่';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto overflow-x-hidden"
      style={{
        paddingTop: 'max(1rem, env(safe-area-inset-top, 0px))',
        paddingBottom: 'max(1rem, env(safe-area-inset-bottom, 0px))',
        background:
          'radial-gradient(760px 560px at 50% 45%, rgba(255, 95, 183, 0.3), transparent 70%), radial-gradient(520px 420px at 12% 80%, rgba(154, 208, 255, 0.16), transparent 70%), rgba(10, 5, 16, 0.96)',
      }}
      onKeyDown={handleKeyDown}
    >
      <SpiritFlame
        width={40}
        height={60}
        className="hidden lg:block absolute left-[15%] bottom-[18%]"
      />
      <SpiritFlame
        width={30}
        height={46}
        delayClass="dc-flame-2"
        className="hidden lg:block absolute right-[16%] top-[18%]"
      />
      <SpiritFlame
        width={26}
        height={40}
        delayClass="dc-flame-3"
        className="hidden lg:block absolute right-[22%] bottom-[14%]"
      />

      {/* กรอบ Dialog ทองซ้อนสองชั้น */}
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="wtitle"
        aria-describedby="wdesc"
        className="relative z-10 w-full max-w-[600px] my-6 p-[6px] sm:p-[8px] rounded-[28px] sm:rounded-[36px] box-border"
        style={{
          border: '1px solid #f0cf8a',
          background: 'rgba(10, 5, 16, 0.6)',
          boxShadow: '0 0 90px rgba(255, 95, 183, 0.45)',
        }}
      >
        <div
          className="relative px-5 pt-9 pb-8 sm:px-12 sm:pt-12 sm:pb-10 rounded-[22px] sm:rounded-[30px] text-center"
          style={{
            border: '1px solid rgba(240, 207, 138, 0.45)',
            background: 'linear-gradient(170deg, #2a1238, #14091f)',
          }}
        >
          <GothicRose
            tone="red"
            size={64}
            className="w-[46px] h-[46px] sm:w-[70px] sm:h-[70px] absolute -left-3 -top-4 sm:-left-[26px] sm:-top-[26px]"
          />
          <GothicRose
            tone="blue"
            size={52}
            className="w-[40px] h-[40px] sm:w-[56px] sm:h-[56px] absolute -right-2.5 -bottom-3 sm:-right-[20px] sm:-bottom-[20px]"
          />
          <GothicButterfly
            width={54}
            height={46}
            className="w-[40px] h-[34px] sm:w-[54px] sm:h-[46px] absolute right-4 -top-4 sm:right-[30px] sm:-top-[24px]"
          />

          <div className="mx-auto mb-2 flex items-center justify-center">
            <XevieCrest className="w-[76px] h-[76px] sm:w-[88px] sm:h-[88px]" />
          </div>

          <div
            className="inline-flex items-center justify-center gap-2 font-cormorant text-[18px] sm:text-[22px]"
            style={{ color: '#f0cf8a' }}
          >
            <GoldSparkle size={16} />
            <span>welcome to the bridal chamber</span>
            <GoldSparkle size={16} />
          </div>

          <div className="mt-2 flex justify-center">
            <XevieWordmarkLogo
              src={config.brand.logoUrl}
              alt={config.brand.nameEn || 'Xevie'}
              className="h-[88px] sm:h-[112px] w-auto"
            />
          </div>

          <h1 id="wtitle" className="mt-2 text-[25px] sm:text-[30px] font-bold">
            {titleText}
          </h1>

          <HeartbeatEcgLine className="w-full h-[40px] sm:h-[44px] my-3" stroke="#ffb3de" />

          {!declined ? (
            <>
              <p
                id="wdesc"
                className="m-0 text-[15.5px] sm:text-[17px] leading-[1.75]"
                style={{ color: '#cdb9da' }}
              >
                {config.ageGate.description}
              </p>

              <div className="mt-7 flex flex-col gap-3">
                <button
                  ref={confirmBtnRef}
                  type="button"
                  onClick={handleConfirm}
                  className="btn-p w-full min-h-[52px]"
                >
                  {config.ageGate.confirmText || 'ฉันอายุ 18+ · เข้าห้องหอ'}
                </button>
                <button
                  type="button"
                  onClick={handleExit}
                  className="btn-s w-full min-h-[52px]"
                >
                  {config.ageGate.declineText || 'ยังไม่ถึงวัย · ขอออก'}
                </button>
              </div>
            </>
          ) : (
            <div className="mt-3 space-y-4">
              <p
                id="wdesc"
                role="alert"
                className="p-4 rounded-2xl border text-[15px] leading-relaxed"
                style={{
                  backgroundColor: 'var(--danger-bg)',
                  borderColor: 'var(--danger-border)',
                  color: 'var(--danger-text)',
                }}
              >
                {config.ageGate.declineNotice}
              </p>
              <button
                ref={retryBtnRef}
                type="button"
                onClick={() => setDeclined(false)}
                className="btn-s w-full min-h-[48px]"
              >
                ย้อนกลับไปหน้ายืนยันอายุ
              </button>
            </div>
          )}

          <p className="mt-5 mb-0 text-[14px]" style={{ color: '#cdb9da' }}>
            ผีหรือคนก็เข้าได้ แต่ต้องอายุครบเท่านั้น
          </p>
        </div>
      </div>
    </div>
  );
}
