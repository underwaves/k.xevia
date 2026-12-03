import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, Sparkles, Trash2, X } from 'lucide-react';

export interface ConfirmDialogOptions {
  title?: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  tone?: 'danger' | 'primary';
}

type ConfirmFn = (options: ConfirmDialogOptions | string) => Promise<boolean>;

const ConfirmDialogContext = createContext<ConfirmFn | null>(null);

interface ActiveDialog extends Required<ConfirmDialogOptions> {
  resolve: (result: boolean) => void;
}

export function ConfirmDialogProvider({ children }: { children: React.ReactNode }) {
  const [dialog, setDialog] = useState<ActiveDialog | null>(null);
  const confirmBtnRef = useRef<HTMLButtonElement | null>(null);

  const confirm = useCallback<ConfirmFn>((raw) => {
    const opts: ConfirmDialogOptions = typeof raw === 'string' ? { message: raw } : raw;
    return new Promise<boolean>((resolve) => {
      setDialog((prev) => {
        if (prev) prev.resolve(false);
        return {
          title: opts.title || 'ยืนยันการดำเนินการ',
          message: opts.message,
          confirmText: opts.confirmText || (opts.tone === 'primary' ? 'ตกลง' : 'ยืนยันการลบ'),
          cancelText: opts.cancelText || 'ยกเลิก',
          tone: opts.tone || 'danger',
          resolve,
        };
      });
    });
  }, []);

  const closeDialog = useCallback((accepted: boolean) => {
    setDialog((prev) => {
      if (prev) prev.resolve(accepted);
      return null;
    });
  }, []);

  useEffect(() => {
    if (!dialog) return;
    const timer = window.setTimeout(() => {
      confirmBtnRef.current?.focus();
    }, 30);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeDialog(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [dialog, closeDialog]);

  const isDanger = dialog?.tone !== 'primary';

  return (
    <ConfirmDialogContext.Provider value={confirm}>
      {children}
      {dialog &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[99990] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-[fadeIn_0.16s_ease-out]"
            role="dialog"
            aria-modal="true"
            aria-labelledby="xevie-confirm-title"
            aria-describedby="xevie-confirm-desc"
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) closeDialog(false);
            }}
          >
            <div
              className="relative w-full max-w-[430px] rounded-[24px] p-[2px]"
              style={{
                background: isDanger
                  ? 'linear-gradient(135deg, rgba(255, 92, 145, 0.72), rgba(240, 207, 138, 0.45), rgba(154, 208, 255, 0.35))'
                  : 'linear-gradient(135deg, rgba(240, 207, 138, 0.7), rgba(255, 111, 192, 0.55))',
                boxShadow: isDanger
                  ? '0 24px 70px rgba(0, 0, 0, 0.78), 0 0 48px rgba(255, 77, 148, 0.28)'
                  : '0 24px 70px rgba(0, 0, 0, 0.78), 0 0 48px rgba(255, 111, 192, 0.28)',
              }}
            >
              <div
                className="relative rounded-[22px] px-6 pt-6 pb-5 text-left overflow-hidden"
                style={{
                  background: 'linear-gradient(170deg, #241033 0%, #12071c 100%)',
                  color: 'var(--cream, #fff1ea)',
                }}
              >
                <button
                  type="button"
                  onClick={() => closeDialog(false)}
                  aria-label="ปิดหน้าต่าง"
                  className="absolute right-3.5 top-3.5 w-9 h-9 rounded-full inline-flex items-center justify-center transition-colors hover:bg-white/10"
                  style={{ color: 'var(--muted, #cdb9da)' }}
                >
                  <X className="w-4 h-4" />
                </button>

                <div className="flex items-start gap-3.5 pr-7">
                  <div
                    className="w-11 h-11 rounded-2xl shrink-0 flex items-center justify-center border"
                    style={
                      isDanger
                        ? {
                            background: 'rgba(255, 77, 136, 0.14)',
                            borderColor: 'rgba(255, 111, 168, 0.4)',
                            color: '#ff7aa8',
                          }
                        : {
                            background: 'rgba(240, 207, 138, 0.14)',
                            borderColor: 'rgba(240, 207, 138, 0.4)',
                            color: '#f0cf8a',
                          }
                    }
                  >
                    {isDanger ? (
                      <AlertTriangle className="w-5 h-5" />
                    ) : (
                      <Sparkles className="w-5 h-5" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <h3
                      id="xevie-confirm-title"
                      className="m-0 text-[17px] sm:text-[18px] font-semibold leading-snug"
                    >
                      {dialog.title}
                    </h3>
                    <p
                      id="xevie-confirm-desc"
                      className="mt-2 mb-0 text-[14px] sm:text-[14.5px] leading-relaxed break-words"
                      style={{ color: 'var(--muted, #d6c3e3)' }}
                    >
                      {dialog.message}
                    </p>
                  </div>
                </div>

                <div className="mt-6 flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => closeDialog(false)}
                    className="min-h-[44px] px-5 rounded-full text-sm font-medium border transition-colors hover:bg-white/10"
                    style={{
                      borderColor: 'rgba(255, 179, 222, 0.26)',
                      color: 'var(--cream, #fff1ea)',
                      background: 'rgba(255, 255, 255, 0.03)',
                    }}
                  >
                    {dialog.cancelText}
                  </button>

                  <button
                    ref={confirmBtnRef}
                    type="button"
                    onClick={() => closeDialog(true)}
                    className="min-h-[44px] px-5 rounded-full text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-transform active:scale-[0.98]"
                    style={
                      isDanger
                        ? {
                            background: 'linear-gradient(90deg, #d93870 0%, #ff5c93 100%)',
                            color: '#ffffff',
                            border: '1px solid rgba(255, 184, 210, 0.55)',
                            boxShadow: '0 0 24px rgba(255, 77, 136, 0.42)',
                          }
                        : {
                            background: 'linear-gradient(90deg, #b83280 0%, #ff6fc0 100%)',
                            color: '#ffffff',
                            border: '1px solid rgba(240, 207, 138, 0.55)',
                            boxShadow: '0 0 24px rgba(255, 111, 192, 0.42)',
                          }
                    }
                  >
                    {isDanger && <Trash2 className="w-4 h-4" />}
                    <span>{dialog.confirmText}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </ConfirmDialogContext.Provider>
  );
}

export function useConfirm(): ConfirmFn {
  const ctx = useContext(ConfirmDialogContext);
  if (!ctx) {
    throw new Error('useConfirm must be used within ConfirmDialogProvider');
  }
  return ctx;
}
