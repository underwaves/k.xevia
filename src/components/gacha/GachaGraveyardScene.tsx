import React, { useEffect, useRef, useState } from 'react';
import { runGraveyardScene, type GraveyardSceneItem } from '@/lib/gacha-scene';
import type { GachaTier } from '@/types';

interface GachaGraveyardSceneProps {
  results: GraveyardSceneItem[];
  tierColors: Record<GachaTier, string>;
  skipLabel: string;
  captions: {
    shaking: string;
    rising: string;
    ssr: string;
    r: string;
    n: string;
  };
  onDone: () => void;
}

export function GachaGraveyardScene({
  results,
  tierColors,
  skipLabel,
  captions,
  onDone,
}: GachaGraveyardSceneProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const skipBtnRef = useRef<HTMLButtonElement | null>(null);
  const controllerRef = useRef<{ skip: () => void; destroy: () => void } | null>(null);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  const [caption, setCaption] = useState('');

  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;

    const ctrl = runGraveyardScene(
      cv,
      results,
      {
        tierColors,
        captions,
        onCaptionChange: setCaption,
      },
      () => onDoneRef.current()
    );
    controllerRef.current = ctrl;

    try {
      skipBtnRef.current?.focus({ preventScroll: true });
    } catch {
      // ignore
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        ctrl.skip();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      ctrl.destroy();
      controllerRef.current = null;
    };
    // Run once per scene mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="วิญญาณกำลังลอยขึ้นจากสุสาน"
      className="fixed inset-0 z-[85]"
      style={{ background: '#02030a' }}
    >
      <canvas ref={canvasRef} className="block w-full h-full" />

      <div
        aria-live="polite"
        className="pointer-events-none select-none"
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 'max(40px, calc(env(safe-area-inset-bottom, 0px) + 28px))',
          padding: '0 16px',
          textAlign: 'center',
          fontSize: 'clamp(16px, 3.4vw, 21px)',
          fontWeight: 300,
          letterSpacing: '0.08em',
          color: '#ece4da',
          textShadow: '0 0 16px rgba(159, 180, 201, 0.7)',
        }}
      >
        {caption}
      </div>

      <button
        ref={skipBtnRef}
        type="button"
        onClick={() => controllerRef.current?.skip()}
        className="cursor-pointer transition-colors hover:bg-[rgba(159,180,201,0.16)] focus-visible:outline-2 focus-visible:outline-[#9fb4c9] focus-visible:outline-offset-[3px]"
        style={{
          position: 'absolute',
          right: 'max(16px, env(safe-area-inset-right, 0px))',
          top: 'max(16px, env(safe-area-inset-top, 0px))',
          minHeight: 44,
          padding: '0 20px',
          borderRadius: 999,
          border: '1px solid rgba(159, 180, 201, 0.5)',
          background: 'rgba(6, 4, 10, 0.55)',
          color: '#ece4da',
          fontSize: 15,
        }}
      >
        {skipLabel}
      </button>
    </div>
  );
}
