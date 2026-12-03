export type ParsedBgmSource =
  | {
      kind: 'youtube';
      videoId: string | null;
      playlistId: string | null;
      startSeconds: number;
      normalizedUrl: string;
    }
  | {
      kind: 'audio';
      audioUrl: string;
      normalizedUrl: string;
    }
  | {
      kind: 'none';
      normalizedUrl: '';
    };

function parseTimeParamToSeconds(raw: string | null): number {
  if (!raw) return 0;
  const trimmed = raw.trim().toLowerCase();
  if (/^\d+$/.test(trimmed)) {
    return Math.max(0, Math.floor(Number(trimmed)));
  }
  const match = trimmed.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/);
  if (!match) return 0;
  const h = Number(match[1] || 0);
  const m = Number(match[2] || 0);
  const s = Number(match[3] || 0);
  return Math.max(0, h * 3600 + m * 60 + s);
}

/**
 * แปลงลิงก์ YouTube ทุกรูปแบบ (watch?v=, youtu.be/, shorts/, live/, music.youtube.com,
 * embed/, playlist?list=, โค้ด <iframe>, หรือรหัสวิดีโอ 11 ตัวอักษร) รวมถึงไฟล์เสียงตรง (.mp3/.ogg/.wav)
 */
export function parseBgmSource(input: unknown): ParsedBgmSource {
  if (typeof input !== 'string') {
    return { kind: 'none', normalizedUrl: '' };
  }

  let raw = input.trim();
  if (!raw) {
    return { kind: 'none', normalizedUrl: '' };
  }

  // กรณีวางโค้ด <iframe src="..."> มาทั้งก้อน
  const iframeSrcMatch = raw.match(/<iframe[^>]+src=["']([^"']+)["']/i);
  if (iframeSrcMatch?.[1]) {
    raw = iframeSrcMatch[1].trim();
  }

  // กรณีวางเฉพาะรหัส YouTube Video ID 11 ตัวอักษร
  if (/^[a-zA-Z0-9_-]{11}$/.test(raw)) {
    return {
      kind: 'youtube',
      videoId: raw,
      playlistId: null,
      startSeconds: 0,
      normalizedUrl: `https://www.youtube.com/watch?v=${raw}`,
    };
  }

  // กรณีพาธไฟล์เสียงในร้านเอง เช่น /media/... หรือ /assets/...
  if (/^\/(media\/(images|wallpapers)|art|assets|wallpapers)\/[a-zA-Z0-9._-]+\.(mp3|m4a|ogg|wav|webm|mp4)$/i.test(raw)) {
    return {
      kind: 'audio',
      audioUrl: raw,
      normalizedUrl: raw,
    };
  }

  // เติม https:// หากผู้ใช้พิมพ์ youtube.com/... หรือ youtu.be/... โดยไม่มีโปรโตคอล
  const candidateUrl = /^(www\.|m\.|music\.)?(youtube\.com|youtu\.be)\//i.test(raw)
    ? `https://${raw}`
    : raw;

  try {
    const url = new URL(candidateUrl);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') {
      return { kind: 'none', normalizedUrl: '' };
    }

    const host = url.hostname.toLowerCase().replace(/^www\./, '');
    const isYouTubeHost =
      host === 'youtube.com' ||
      host === 'm.youtube.com' ||
      host === 'music.youtube.com' ||
      host === 'youtube-nocookie.com' ||
      host === 'youtu.be';

    if (isYouTubeHost) {
      let videoId: string | null = null;
      const playlistIdRaw = url.searchParams.get('list');
      const playlistId =
        playlistIdRaw && /^[a-zA-Z0-9_-]{10,64}$/.test(playlistIdRaw) ? playlistIdRaw : null;

      if (host === 'youtu.be') {
        const seg = url.pathname.split('/').filter(Boolean)[0] || '';
        if (/^[a-zA-Z0-9_-]{11}$/.test(seg)) videoId = seg;
      } else {
        const vParam = url.searchParams.get('v');
        if (vParam && /^[a-zA-Z0-9_-]{11}$/.test(vParam)) {
          videoId = vParam;
        } else {
          const pathMatch = url.pathname.match(/^\/(?:embed|shorts|live|v)\/([a-zA-Z0-9_-]{11})/);
          if (pathMatch?.[1]) {
            videoId = pathMatch[1];
          }
        }
      }

      const startSeconds =
        parseTimeParamToSeconds(url.searchParams.get('t')) ||
        parseTimeParamToSeconds(url.searchParams.get('start'));

      if (videoId || playlistId) {
        const params = new URLSearchParams();
        if (videoId) params.set('v', videoId);
        if (playlistId) params.set('list', playlistId);
        if (startSeconds > 0) params.set('t', `${startSeconds}s`);
        const basePath = videoId ? 'watch' : 'playlist';
        return {
          kind: 'youtube',
          videoId,
          playlistId,
          startSeconds,
          normalizedUrl: `https://www.youtube.com/${basePath}?${params.toString()}`,
        };
      }
      return { kind: 'none', normalizedUrl: '' };
    }

    // กรณีลิงก์ไฟล์เสียงตรงจากภายนอก (https://...mp3/.ogg/.wav/.m4a)
    if (url.protocol === 'https:') {
      return {
        kind: 'audio',
        audioUrl: url.toString(),
        normalizedUrl: url.toString(),
      };
    }
  } catch {
    return { kind: 'none', normalizedUrl: '' };
  }

  return { kind: 'none', normalizedUrl: '' };
}

export function sanitizeBgmUrl(input: unknown): string {
  return parseBgmSource(input).normalizedUrl;
}
