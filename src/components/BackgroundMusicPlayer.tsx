import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Music, Volume2, VolumeX, SlidersHorizontal } from 'lucide-react';
import { useSite } from '@/context/SiteContext';
import { parseBgmSource } from '@/utils/bgm';

/* ==========================================================================
   กล่องเพลงพื้นหลังของเซวี่ (Background Music Player)
   - รองรับลิงก์ YouTube ทุกรูปแบบ (IFrame Player API) และไฟล์เสียงตรง (.mp3/.ogg/.wav)
   - เตรียมโหลดและสั่งเล่นทันทีที่เข้าเว็บ (ตั้งแต่ขณะเปิดม่านหน้าโหลด)
   - หากเบราว์เซอร์บล็อกเสียงอัตโนมัติชั่วคราว จะอุ่นสตรีมแบบเงียบรอไว้
     และปลดล็อกเสียงทันที 0ms ในคลิก/แตะครั้งแรกที่จุดใดก็ได้บนหน้าจอ
   ========================================================================== */

interface YTPlayerInstance {
  playVideo: () => void;
  pauseVideo: () => void;
  mute: () => void;
  unMute: () => void;
  isMuted: () => boolean;
  setVolume: (volume: number) => void;
  seekTo: (seconds: number, allowSeekAhead: boolean) => void;
  getPlayerState: () => number;
  destroy: () => void;
  getIframe?: () => HTMLIFrameElement | null;
}

interface YTGlobal {
  Player: new (
    el: HTMLElement,
    options: {
      width?: string | number;
      height?: string | number;
      videoId?: string;
      host?: string;
      playerVars?: Record<string, string | number | undefined>;
      events?: {
        onReady?: (e: { target: YTPlayerInstance }) => void;
        onStateChange?: (e: { data: number; target: YTPlayerInstance }) => void;
        onError?: (e: { data: number }) => void;
      };
    }
  ) => YTPlayerInstance;
  PlayerState?: {
    ENDED: number;
    PLAYING: number;
    PAUSED: number;
    BUFFERING: number;
  };
}

declare global {
  interface Window {
    YT?: YTGlobal;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let ytApiPromise: Promise<YTGlobal> | null = null;

function loadYouTubeIframeApi(): Promise<YTGlobal> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('No window'));
  }
  if (window.YT && typeof window.YT.Player === 'function') {
    return Promise.resolve(window.YT);
  }
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise<YTGlobal>((resolve) => {
    const prevReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (typeof prevReady === 'function') prevReady();
      if (window.YT) resolve(window.YT);
    };

    const existingScript = document.querySelector(
      'script[src="https://www.youtube.com/iframe_api"]'
    );
    if (!existingScript) {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      tag.async = true;
      document.head.appendChild(tag);
    }
  });

  return ytApiPromise;
}

export function BackgroundMusicPlayer() {
  const { config } = useSite();
  const location = useLocation();
  const isAdminRoute = location.pathname.startsWith('/admin');

  const bgm = config.bgm;
  const parsed = useMemo(() => parseBgmSource(bgm?.youtubeUrl || ''), [bgm?.youtubeUrl]);
  const effectiveStart = useMemo(() => {
    const manualStart = Math.max(0, Math.floor(Number(bgm?.startSeconds) || 0));
    if (manualStart > 0) return manualStart;
    return parsed.kind === 'youtube' ? parsed.startSeconds : 0;
  }, [bgm?.startSeconds, parsed]);

  const [volume, setVolume] = useState<number>(() =>
    Math.max(0, Math.min(100, Number(bgm?.volume ?? 35)))
  );
  const [userPaused, setUserPaused] = useState(false);
  const [isAudiblePlaying, setIsAudiblePlaying] = useState(false);
  const [needsGestureUnlock, setNeedsGestureUnlock] = useState(false);
  const [showVolumePanel, setShowVolumePanel] = useState(false);
  const [embedError, setEmbedError] = useState(false);

  const ytHostRef = useRef<HTMLDivElement | null>(null);
  const ytPlayerRef = useRef<YTPlayerInstance | null>(null);
  const ytReadyRef = useRef(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const volumeRef = useRef(volume);
  const userPausedRef = useRef(userPaused);
  const isAdminRef = useRef(isAdminRoute);
  const enabledRef = useRef(Boolean(bgm?.enabled));

  useEffect(() => {
    if (typeof bgm?.volume === 'number') {
      setVolume(Math.max(0, Math.min(100, bgm.volume)));
    }
  }, [bgm?.volume]);

  useEffect(() => {
    volumeRef.current = volume;
    if (ytPlayerRef.current && ytReadyRef.current) {
      try {
        ytPlayerRef.current.setVolume(volume);
      } catch {}
    }
    if (audioRef.current) {
      audioRef.current.volume = volume / 100;
    }
  }, [volume]);

  useEffect(() => {
    userPausedRef.current = userPaused;
  }, [userPaused]);

  useEffect(() => {
    isAdminRef.current = isAdminRoute;
    enabledRef.current = Boolean(bgm?.enabled);

    const shouldPlay = Boolean(bgm?.enabled) && !isAdminRoute && !userPaused;

    if (ytPlayerRef.current && ytReadyRef.current) {
      try {
        if (shouldPlay) {
          ytPlayerRef.current.unMute();
          ytPlayerRef.current.setVolume(volumeRef.current);
          ytPlayerRef.current.playVideo();
        } else {
          ytPlayerRef.current.pauseVideo();
          setIsAudiblePlaying(false);
        }
      } catch {}
    }

    if (audioRef.current) {
      if (shouldPlay) {
        audioRef.current.muted = false;
        audioRef.current.volume = volumeRef.current / 100;
        audioRef.current
          .play()
          .then(() => {
            setIsAudiblePlaying(true);
            setNeedsGestureUnlock(false);
          })
          .catch(() => {
            setNeedsGestureUnlock(true);
          });
      } else {
        audioRef.current.pause();
        setIsAudiblePlaying(false);
      }
    }
  }, [isAdminRoute, bgm?.enabled, userPaused]);

  // ฟังก์ชันปลดล็อกเสียงแบบซิงโครนัสทันทีที่ผู้ใช้คลิก/แตะจุดใดก็ได้บนเว็บ (รวมถึงปุ่มเปิดม่านหน้าโหลด)
  const unlockPlaybackNow = useCallback(() => {
    if (!enabledRef.current || isAdminRef.current || userPausedRef.current) return;

    if (ytPlayerRef.current && ytReadyRef.current) {
      try {
        const yt = ytPlayerRef.current;
        yt.unMute();
        yt.setVolume(volumeRef.current);
        yt.playVideo();
        const syncUi = () => {
          try {
            if (yt.getPlayerState?.() === 1 && !yt.isMuted?.()) {
              setIsAudiblePlaying(true);
              setNeedsGestureUnlock(false);
            }
          } catch {}
        };
        syncUi();
        window.setTimeout(syncUi, 200);
        window.setTimeout(syncUi, 500);
      } catch {}
    }

    if (audioRef.current) {
      audioRef.current.muted = false;
      audioRef.current.volume = volumeRef.current / 100;
      audioRef.current
        .play()
        .then(() => {
          setIsAudiblePlaying(true);
          setNeedsGestureUnlock(false);
        })
        .catch(() => {});
    }
  }, []);

  // ดักคลิก/สัมผัสครั้งแรกแบบ Capture Phase เพื่อให้ทำงานทันในจังหวะกดปุ่มม่านหน้าโหลดหรือปุ่ม 18+
  useEffect(() => {
    if (!bgm?.enabled || parsed.kind === 'none') return;

    const onFirstGesture = (e: Event) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest?.('[data-bgm-control="1"]')) return;
      if (userPausedRef.current || isAdminRef.current) return;

      const yt = ytPlayerRef.current;
      const ytAlreadyAudible =
        yt && ytReadyRef.current && yt.getPlayerState?.() === 1 && !yt.isMuted?.();
      const audioAlreadyAudible =
        audioRef.current && !audioRef.current.paused && !audioRef.current.muted;

      if (!ytAlreadyAudible && !audioAlreadyAudible) {
        unlockPlaybackNow();
      }
    };

    window.addEventListener('pointerdown', onFirstGesture, { capture: true, passive: true });
    window.addEventListener('click', onFirstGesture, { capture: true, passive: true });
    window.addEventListener('touchstart', onFirstGesture, { capture: true, passive: true });
    window.addEventListener('keydown', onFirstGesture, { capture: true, passive: true });

    return () => {
      window.removeEventListener('pointerdown', onFirstGesture, { capture: true });
      window.removeEventListener('click', onFirstGesture, { capture: true });
      window.removeEventListener('touchstart', onFirstGesture, { capture: true });
      window.removeEventListener('keydown', onFirstGesture, { capture: true });
    };
  }, [bgm?.enabled, parsed.kind, unlockPlaybackNow]);

  // สร้างและควบคุม YouTube IFrame Player
  useEffect(() => {
    setEmbedError(false);
    setIsAudiblePlaying(false);
    setNeedsGestureUnlock(false);

    if (!bgm?.enabled || parsed.kind !== 'youtube') {
      return;
    }

    let cancelled = false;
    let warmupTimer = 0;

    loadYouTubeIframeApi()
      .then((YT) => {
        if (cancelled || !ytHostRef.current) return;

        ytHostRef.current.innerHTML = '';
        const mountDiv = document.createElement('div');
        ytHostRef.current.appendChild(mountDiv);

        const playerVars: Record<string, string | number | undefined> = {
          autoplay: 1,
          controls: 0,
          disablekb: 1,
          enablejsapi: 1,
          fs: 0,
          iv_load_policy: 3,
          loop: 1,
          modestbranding: 1,
          playsinline: 1,
          rel: 0,
          start: effectiveStart > 0 ? effectiveStart : undefined,
          origin: window.location.origin,
        };

        if (parsed.playlistId) {
          playerVars.listType = 'playlist';
          playerVars.list = parsed.playlistId;
        } else if (parsed.videoId) {
          playerVars.playlist = parsed.videoId;
        }

        const player = new YT.Player(mountDiv, {
          width: '200',
          height: '200',
          videoId: parsed.videoId || undefined,
          host: 'https://www.youtube.com',
          playerVars,
          events: {
            onReady: (ev) => {
              if (cancelled) return;
              ytReadyRef.current = true;
              const iframe = ev.target.getIframe?.();
              if (iframe) {
                iframe.setAttribute('allow', 'autoplay; encrypted-media');
                iframe.setAttribute('tabindex', '-1');
                iframe.setAttribute('aria-hidden', 'true');
                iframe.setAttribute('title', 'เพลงพื้นหลัง Xevie');
              }

              ev.target.setVolume(volumeRef.current);

              if (!isAdminRef.current && !userPausedRef.current) {
                // 1) ลองสั่งเล่นพร้อมเสียงทันทีที่เข้าเว็บ
                ev.target.unMute();
                ev.target.playVideo();

                // 2) หากเบราว์เซอร์บล็อกเสียงก่อนคลิกครั้งแรก ให้อุ่นสตรีมแบบเงียบไว้เพื่อให้คลิกปุ๊บดังปั๊บ 0ms
                warmupTimer = window.setTimeout(() => {
                  if (cancelled || userPausedRef.current || isAdminRef.current) return;
                  try {
                    const st = ev.target.getPlayerState();
                    if (st !== 1 && st !== 3) {
                      setNeedsGestureUnlock(true);
                      ev.target.mute();
                      ev.target.playVideo();
                    } else if (!ev.target.isMuted()) {
                      setIsAudiblePlaying(true);
                      setNeedsGestureUnlock(false);
                    }
                  } catch {}
                }, 520);
              }
            },
            onStateChange: (ev) => {
              if (cancelled) return;
              // 1 = PLAYING, 2 = PAUSED, 0 = ENDED
              if (ev.data === 1) {
                try {
                  const muted = ev.target.isMuted();
                  setIsAudiblePlaying(!muted);
                  if (muted && !userPausedRef.current) {
                    setNeedsGestureUnlock(true);
                  } else if (!muted) {
                    setNeedsGestureUnlock(false);
                  }
                } catch {
                  setIsAudiblePlaying(true);
                }
              } else if (ev.data === 2) {
                setIsAudiblePlaying(false);
              } else if (ev.data === 0 && !userPausedRef.current && !isAdminRef.current) {
                // วนซ้ำอัตโนมัติแบบไร้รอยต่อ
                try {
                  ev.target.seekTo(effectiveStart, true);
                  ev.target.playVideo();
                } catch {}
              }
            },
            onError: () => {
              if (!cancelled) {
                setEmbedError(true);
                setIsAudiblePlaying(false);
              }
            },
          },
        });

        ytPlayerRef.current = player;
      })
      .catch(() => {
        if (!cancelled) setEmbedError(true);
      });

    return () => {
      cancelled = true;
      window.clearTimeout(warmupTimer);
      ytReadyRef.current = false;
      if (ytPlayerRef.current) {
        try {
          ytPlayerRef.current.destroy();
        } catch {}
        ytPlayerRef.current = null;
      }
    };
  }, [
    bgm?.enabled,
    parsed.kind,
    parsed.kind === 'youtube' ? parsed.videoId : null,
    parsed.kind === 'youtube' ? parsed.playlistId : null,
    effectiveStart,
  ]);

  // กรณีใช้ลิงก์ไฟล์เสียงตรง (.mp3/.ogg/.wav)
  useEffect(() => {
    if (!bgm?.enabled || parsed.kind !== 'audio') return;
    const audio = audioRef.current;
    if (!audio) return;

    audio.volume = volumeRef.current / 100;
    audio.loop = true;

    if (!isAdminRef.current && !userPausedRef.current) {
      audio.muted = false;
      audio
        .play()
        .then(() => {
          setIsAudiblePlaying(true);
          setNeedsGestureUnlock(false);
        })
        .catch(() => {
          setNeedsGestureUnlock(true);
        });
    }
  }, [bgm?.enabled, parsed.kind, parsed.kind === 'audio' ? parsed.audioUrl : null]);

  const handleTogglePlay = () => {
    if (isAudiblePlaying) {
      setUserPaused(true);
      setIsAudiblePlaying(false);
      try {
        ytPlayerRef.current?.pauseVideo();
      } catch {}
      audioRef.current?.pause();
    } else {
      setUserPaused(false);
      userPausedRef.current = false;
      unlockPlaybackNow();
    }
  };

  if (!bgm?.enabled || parsed.kind === 'none' || embedError) {
    return null;
  }

  return (
    <>
      {/* ตัวเล่นซ่อนนอกจอ ขนาด 200x200 เพื่อไม่ให้เบราว์เซอร์พักการทำงานของสตรีมเสียง */}
      {parsed.kind === 'youtube' && (
        <div
          ref={ytHostRef}
          aria-hidden="true"
          style={{
            position: 'fixed',
            left: '-9999px',
            bottom: '0px',
            width: '200px',
            height: '200px',
            opacity: 0.001,
            pointerEvents: 'none',
            overflow: 'hidden',
            zIndex: -1,
          }}
        />
      )}

      {parsed.kind === 'audio' && (
        <audio ref={audioRef} src={parsed.audioUrl} preload="auto" loop className="hidden" />
      )}

      {/* ปุ่มกล่องเพลงมุมซ้ายล่าง (ซ่อนเฉพาะในหน้า /admin) */}
      {!isAdminRoute && (
        <div
          data-bgm-control="1"
          className="fixed left-4 sm:left-6 z-40 flex items-center gap-2"
          style={{ bottom: 'max(1rem, calc(env(safe-area-inset-bottom, 0px) + 0.75rem))' }}
        >
          <button
            type="button"
            onClick={handleTogglePlay}
            aria-pressed={isAudiblePlaying}
            aria-label={isAudiblePlaying ? 'ปิดเสียงเพลงพื้นหลัง' : 'เปิดเสียงเพลงพื้นหลัง'}
            title={bgm.title || 'เพลงพื้นหลังห้องหอเซวี่'}
            className="min-h-[46px] pl-3 pr-3.5 py-1.5 rounded-full inline-flex items-center gap-2.5 text-[13.5px] font-medium cursor-pointer transition-all duration-200 hover:scale-[1.03] backdrop-blur-md"
            style={{
              background: 'rgba(20, 9, 32, 0.9)',
              border: isAudiblePlaying
                ? '1.5px solid rgba(255, 111, 192, 0.72)'
                : '1.5px solid rgba(240, 207, 138, 0.48)',
              color: 'var(--cream)',
              boxShadow: isAudiblePlaying
                ? '0 8px 26px rgba(0,0,0,0.65), 0 0 22px rgba(255, 111, 192, 0.35)'
                : '0 8px 24px rgba(0,0,0,0.65)',
            }}
          >
            <span
              className="w-8 h-8 rounded-full inline-flex items-center justify-center shrink-0"
              style={{
                background: isAudiblePlaying
                  ? 'rgba(255, 111, 192, 0.2)'
                  : 'rgba(240, 207, 138, 0.15)',
                color: isAudiblePlaying ? 'var(--pink-soft)' : 'var(--gold)',
              }}
            >
              {isAudiblePlaying ? (
                <span className="inline-flex items-end gap-[2.5px] h-3.5" aria-hidden="true">
                  <span className="xevie-bgm-bar xevie-bgm-bar--1" />
                  <span className="xevie-bgm-bar xevie-bgm-bar--2" />
                  <span className="xevie-bgm-bar xevie-bgm-bar--3" />
                </span>
              ) : userPaused ? (
                <VolumeX className="w-4 h-4" />
              ) : (
                <Music className="w-4 h-4" />
              )}
            </span>

            <span className="max-w-[130px] sm:max-w-[170px] truncate">
              {isAudiblePlaying
                ? bgm.title || 'กำลังเล่นเพลง'
                : needsGestureUnlock && !userPaused
                  ? 'แตะเพื่อเปิดเพลง'
                  : 'เปิดเพลงห้องหอ'}
            </span>
          </button>

          {/* ปุ่มปรับระดับเสียงแบบย่อ */}
          <button
            type="button"
            onClick={() => setShowVolumePanel((v) => !v)}
            aria-expanded={showVolumePanel}
            aria-label="ปรับระดับเสียงเพลงพื้นหลัง"
            title="ปรับระดับเสียง"
            className="hidden sm:inline-flex icon-btn !w-[44px] !h-[44px]"
          >
            {showVolumePanel ? (
              <Volume2 className="w-4 h-4 text-[var(--pink-soft)]" />
            ) : (
              <SlidersHorizontal className="w-4 h-4 text-[var(--gold)]" />
            )}
          </button>

          {showVolumePanel && (
            <div
              className="hidden sm:flex items-center gap-2.5 px-3.5 py-2 rounded-full backdrop-blur-md xevie-page-enter"
              style={{
                background: 'rgba(20, 9, 32, 0.94)',
                border: '1px solid var(--line)',
                boxShadow: '0 8px 24px rgba(0,0,0,0.65)',
              }}
            >
              <input
                type="range"
                min={0}
                max={100}
                value={volume}
                aria-label="ระดับเสียงเพลงพื้นหลัง"
                onChange={(e) => {
                  const next = Number(e.target.value);
                  setVolume(next);
                  if (next > 0 && userPaused) {
                    setUserPaused(false);
                    userPausedRef.current = false;
                    unlockPlaybackNow();
                  }
                }}
                className="w-24 accent-[var(--pink)] cursor-pointer"
              />
              <span className="text-xs font-mono w-8 text-right" style={{ color: 'var(--gold)' }}>
                {volume}%
              </span>
            </div>
          )}
        </div>
      )}
    </>
  );
}
