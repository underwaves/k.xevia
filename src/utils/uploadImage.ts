const MAX_UPLOAD_BYTES = 300 * 1024 * 1024; // 300 MB
const SINGLE_UPLOAD_LIMIT = 20 * 1024 * 1024; // <= 20 MB ส่งครั้งเดียว, > 20 MB แบ่งชิ้นผ่าน R2 Multipart
const MULTIPART_CHUNK_SIZE = 8 * 1024 * 1024; // 8 MB ต่อชิ้น (มากกว่าขั้นต่ำ 5 MB ของ R2)

/**
 * แปลงไฟล์ภาพที่ไม่ใช่ PNG/JPG/WebP/GIF/MP4/WebM/MOV ให้เป็น WebP อัตโนมัติก่อนอัปโหลด
 */
async function normalizeMediaFile(file: File): Promise<File> {
  const directMimes = new Set([
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif',
    'video/mp4',
    'video/webm',
    'video/quicktime',
    'video/x-m4v',
  ]);
  if (directMimes.has(file.type)) {
    return file;
  }

  if (/\.(mp4|webm|mov)$/i.test(file.name)) {
    return file;
  }

  // พยายามถอดรหัสภาพผ่านเบราว์เซอร์แล้วแปลงเป็น WebP
  return new Promise<File>((resolve) => {
    const objUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const maxDim = 2560;
        let w = img.naturalWidth || img.width || 1024;
        let h = img.naturalHeight || img.height || 1024;
        if (w > maxDim || h > maxDim) {
          const ratio = Math.min(maxDim / w, maxDim / h);
          w = Math.max(1, Math.round(w * ratio));
          h = Math.max(1, Math.round(h * ratio));
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(objUrl);
          resolve(file);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        canvas.toBlob(
          (blob) => {
            URL.revokeObjectURL(objUrl);
            if (!blob) {
              resolve(file);
              return;
            }
            const baseName = file.name.replace(/\.[^.]+$/, '') || 'xevie-upload';
            resolve(new File([blob], `${baseName}.webp`, { type: 'image/webp' }));
          },
          'image/webp',
          0.92
        );
      } catch {
        URL.revokeObjectURL(objUrl);
        resolve(file);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objUrl);
      resolve(file);
    };
    img.src = objUrl;
  });
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

async function uploadSingleShot(
  file: File,
  csrfToken: string,
  onProgress?: (pct: number) => void
): Promise<{ ok: true; url: string } | { ok: false; error: string }> {
  if (!onProgress) {
    const fd = new FormData();
    fd.append('file', file);
    try {
      const res = await fetch('/api/admin/upload/image', {
        method: 'POST',
        headers: csrfToken ? { 'X-CSRF-Token': csrfToken } : {},
        body: fd,
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.url) {
        return { ok: true, url: String(data.url) };
      }
      return { ok: false, error: data.error || `อัปโหลดไม่สำเร็จ (รหัส ${res.status})` };
    } catch {
      return { ok: false, error: 'เชื่อมต่อเซิร์ฟเวอร์ไม่สำเร็จระหว่างอัปโหลดไฟล์' };
    }
  }

  return new Promise((resolve) => {
    const fd = new FormData();
    fd.append('file', file);
    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/admin/upload/image');
    if (csrfToken) xhr.setRequestHeader('X-CSRF-Token', csrfToken);
    xhr.timeout = 90_000;

    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable && ev.total > 0) {
        onProgress(Math.min(99, Math.round((ev.loaded / ev.total) * 100)));
      }
    };

    xhr.onload = () => {
      try {
        const data = JSON.parse(xhr.responseText);
        if (xhr.status >= 200 && xhr.status < 300 && data.url) {
          onProgress(100);
          resolve({ ok: true, url: String(data.url) });
        } else {
          resolve({ ok: false, error: data.error || `อัปโหลดไม่สำเร็จ (รหัส ${xhr.status})` });
        }
      } catch {
        resolve({ ok: false, error: `อัปโหลดล้มเหลว (รหัส ${xhr.status})` });
      }
    };
    xhr.onerror = () => resolve({ ok: false, error: 'การเชื่อมต่อขัดข้องระหว่างส่งไฟล์' });
    xhr.ontimeout = () =>
      resolve({ ok: false, error: 'การอัปโหลดใช้เวลานานเกินกำหนด กรุณาลองใหม่อีกครั้ง' });
    xhr.send(fd);
  });
}

async function uploadMultipart(
  file: File,
  csrfToken: string,
  onProgress?: (pct: number) => void
): Promise<{ ok: true; url: string } | { ok: false; error: string }> {
  const headersBase: Record<string, string> = csrfToken ? { 'X-CSRF-Token': csrfToken } : {};

  // 1. อ่าน 16 ไบต์แรกเพื่อตรวจความถูกต้องของชนิดไฟล์ก่อนเริ่มแบ่งชิ้น
  const headerSlice = await file.slice(0, 16).arrayBuffer();
  const headerHex = bytesToHex(new Uint8Array(headerSlice));

  const initRes = await fetch('/api/admin/upload/multipart/init', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headersBase },
    body: JSON.stringify({
      filename: file.name,
      contentType: file.type,
      size: file.size,
      headerHex,
    }),
  });
  const initData = await initRes.json().catch(() => ({}));
  if (!initRes.ok || !initData.uploadId || !initData.key) {
    return {
      ok: false,
      error: initData.error || `เริ่มอัปโหลดไม่สำเร็จ (รหัส ${initRes.status})`,
    };
  }

  const uploadId = String(initData.uploadId);
  const key = String(initData.key);
  const totalParts = Math.ceil(file.size / MULTIPART_CHUNK_SIZE);
  const uploadedParts: Array<{ partNumber: number; etag: string }> = [];

  try {
    for (let partNumber = 1; partNumber <= totalParts; partNumber++) {
      const start = (partNumber - 1) * MULTIPART_CHUNK_SIZE;
      const end = Math.min(file.size, start + MULTIPART_CHUNK_SIZE);
      const chunk = file.slice(start, end);

      const partUrl = `/api/admin/upload/multipart/part?uploadId=${encodeURIComponent(uploadId)}&key=${encodeURIComponent(key)}&partNumber=${partNumber}`;

      const partResult = await new Promise<{ ok: true; partNumber: number; etag: string } | { ok: false; error: string }>((resolve) => {
        const xhr = new XMLHttpRequest();
        xhr.open('PUT', partUrl);
        if (csrfToken) xhr.setRequestHeader('X-CSRF-Token', csrfToken);
        xhr.setRequestHeader('Content-Type', 'application/octet-stream');
        xhr.timeout = 120_000;

        xhr.upload.onprogress = (ev) => {
          if (onProgress && ev.lengthComputable && ev.total > 0) {
            const uploadedSoFar = start + ev.loaded;
            onProgress(Math.min(98, Math.round((uploadedSoFar / file.size) * 100)));
          }
        };

        xhr.onload = () => {
          try {
            const data = JSON.parse(xhr.responseText);
            if (xhr.status >= 200 && xhr.status < 300 && data.etag) {
              resolve({ ok: true, partNumber: Number(data.partNumber), etag: String(data.etag) });
            } else {
              resolve({ ok: false, error: data.error || `ส่งชิ้นส่วนที่ ${partNumber} ไม่สำเร็จ` });
            }
          } catch {
            resolve({ ok: false, error: `ส่งชิ้นส่วนที่ ${partNumber} ล้มเหลว (รหัส ${xhr.status})` });
          }
        };
        xhr.onerror = () =>
          resolve({ ok: false, error: `การเชื่อมต่อขัดข้องระหว่างส่งชิ้นส่วนที่ ${partNumber}` });
        xhr.ontimeout = () =>
          resolve({ ok: false, error: `ส่งชิ้นส่วนที่ ${partNumber} ใช้เวลานานเกินกำหนด` });

        xhr.send(chunk);
      });

      if (!partResult.ok) {
        throw new Error(partResult.error);
      }

      uploadedParts.push({ partNumber: partResult.partNumber, etag: partResult.etag });
      if (onProgress) {
        onProgress(Math.min(99, Math.round((end / file.size) * 100)));
      }
    }

    const completeRes = await fetch('/api/admin/upload/multipart/complete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headersBase },
      body: JSON.stringify({ uploadId, key, parts: uploadedParts }),
    });
    const completeData = await completeRes.json().catch(() => ({}));
    if (!completeRes.ok || !completeData.url) {
      throw new Error(completeData.error || 'รวมไฟล์บนเซิร์ฟเวอร์ไม่สำเร็จ');
    }

    if (onProgress) onProgress(100);
    return { ok: true, url: String(completeData.url) };
  } catch (err) {
    await fetch('/api/admin/upload/multipart/abort', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headersBase },
      body: JSON.stringify({ uploadId, key }),
    }).catch(() => {});
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'อัปโหลดไฟล์ขนาดใหญ่ไม่สำเร็จ กรุณาลองใหม่',
    };
  }
}

export async function uploadAdminImage(
  rawFile: File,
  csrfToken: string,
  onProgress?: (pct: number) => void
): Promise<{ ok: true; url: string } | { ok: false; error: string }> {
  if (!rawFile || rawFile.size === 0) {
    return { ok: false, error: 'ไฟล์ว่างเปล่า กรุณาเลือกไฟล์ใหม่' };
  }
  if (rawFile.size > MAX_UPLOAD_BYTES) {
    return {
      ok: false,
      error: `ไฟล์มีขนาด ${(rawFile.size / (1024 * 1024)).toFixed(1)} MB เกินขีดจำกัดสูงสุด 300 MB`,
    };
  }

  const file = await normalizeMediaFile(rawFile);
  if (file.size <= SINGLE_UPLOAD_LIMIT) {
    return uploadSingleShot(file, csrfToken, onProgress);
  }
  return uploadMultipart(file, csrfToken, onProgress);
}
