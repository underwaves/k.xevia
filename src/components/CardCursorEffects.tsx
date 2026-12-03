import { useEffect } from 'react';

/**
 * ตัวตรวจจับตำแหน่งเคอร์เซอร์เมาส์แบบ Event Delegation ตัวเดียวทั้งหน้าเว็บ
 * อัปเดต CSS Variables (--mx, --my, --rx, --ry) บน .xevie-hover-card และ .double-gold-outer
 * เพื่อให้เกิดแสงออร่าวิ่งตามปลายเมาส์และการเอียง 3 มิติแบบลื่นไหล 60fps โดยไม่เกิด React re-render
 */
export function CardCursorEffects() {
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!canHover || reducedMotion) return;

    let activeCard: HTMLElement | null = null;
    let rafId = 0;
    let lastX = 0;
    let lastY = 0;

    const resetCard = (el: HTMLElement | null) => {
      if (!el) return;
      el.style.setProperty('--rx', '0deg');
      el.style.setProperty('--ry', '0deg');
      el.removeAttribute('data-hovered');
    };

    const updateActiveCard = () => {
      rafId = 0;
      if (!activeCard) return;
      const rect = activeCard.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const x = lastX - rect.left;
      const y = lastY - rect.top;
      const px = Math.max(0, Math.min(1, x / rect.width));
      const py = Math.max(0, Math.min(1, y / rect.height));

      // ปรับองศาเอียงให้พอดีตามขนาดการ์ด (การ์ดใหญ่เอียงน้อยลงเพื่อไม่ให้เวียนหัว)
      const maxDeg = rect.width > 640 ? 1.4 : rect.width < 180 ? 4.2 : 2.8;
      const ry = ((px - 0.5) * 2 * maxDeg).toFixed(2);
      const rx = ((0.5 - py) * 2 * maxDeg).toFixed(2);

      activeCard.style.setProperty('--mx', `${x.toFixed(1)}px`);
      activeCard.style.setProperty('--my', `${y.toFixed(1)}px`);
      activeCard.style.setProperty('--rx', `${rx}deg`);
      activeCard.style.setProperty('--ry', `${ry}deg`);
      activeCard.setAttribute('data-hovered', '1');
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      const target = e.target as HTMLElement | null;
      const card = target?.closest?.('.xevie-hover-card, .double-gold-outer') as HTMLElement | null;

      if (card !== activeCard) {
        resetCard(activeCard);
        activeCard = card;
      }
      if (!activeCard) return;

      lastX = e.clientX;
      lastY = e.clientY;
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateActiveCard);
      }
    };

    const onPointerLeaveWindow = () => {
      resetCard(activeCard);
      activeCard = null;
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('blur', onPointerLeaveWindow);
    document.addEventListener('mouseleave', onPointerLeaveWindow);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      resetCard(activeCard);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('blur', onPointerLeaveWindow);
      document.removeEventListener('mouseleave', onPointerLeaveWindow);
    };
  }, []);

  return null;
}
