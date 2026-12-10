import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from '../firebase';

const mediaCache = new Map<string, string>();
const inFlightReads = new Map<string, Promise<string | null>>();

const SAFE_MEDIA_REF_RE = /^media:[a-zA-Z0-9_-]{1,80}$/;
const SAFE_DATA_IMAGE_RE = /^data:image\/(jpeg|webp|png);base64,[A-Za-z0-9+/=]+$/;

export function sanitizeImageRef(raw: string | undefined | null): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '';
  if (SAFE_MEDIA_REF_RE.test(trimmed)) return trimmed;
  if (trimmed.length > 500) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return trimmed;
    }
  } catch {
    return '';
  }
  return '';
}

export function isValidImageInput(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return true;
  return sanitizeImageRef(trimmed) !== '';
}

function loadFileAsImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not read the selected image file.'));
    };
    img.src = objectUrl;
  });
}

function renderCompressedJpeg(img: HTMLImageElement, maxDim: number, quality: number): string {
  const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
  const width = Math.max(1, Math.round(img.width * scale));
  const height = Math.max(1, Math.round(img.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas image processing unavailable.');
  }
  ctx.drawImage(img, 0, 0, width, height);
  return canvas.toDataURL('image/jpeg', quality);
}

export async function compressImageToDataUrl(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file (JPG, PNG, WebP).');
  }
  if (file.size > 15 * 1024 * 1024) {
    throw new Error('Image is too large (max 15 MB).');
  }
  const img = await loadFileAsImage(file);
  let dataUrl = renderCompressedJpeg(img, 720, 0.78);
  if (dataUrl.length > 115000) {
    dataUrl = renderCompressedJpeg(img, 540, 0.62);
  }
  if (dataUrl.length > 135000) {
    dataUrl = renderCompressedJpeg(img, 420, 0.5);
  }
  if (dataUrl.length > 139000 || !SAFE_DATA_IMAGE_RE.test(dataUrl)) {
    throw new Error('Compressed image still exceeds limit. Please pick a smaller image.');
  }
  return dataUrl;
}

export async function uploadAdminPhoto(prefix: string, file: File): Promise<string> {
  const dataUrl = await compressImageToDataUrl(file);
  const safePrefix = prefix.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24) || 'img';
  const mediaId = `${safePrefix}_${Date.now()}`;
  await setDoc(doc(db, 'media', mediaId), {
    dataUrl,
    updatedAt: serverTimestamp(),
  });
  mediaCache.set(mediaId, dataUrl);
  return `media:${mediaId}`;
}

export async function resolveMediaRef(imageRef?: string | null): Promise<string | null> {
  const safe = sanitizeImageRef(imageRef);
  if (!safe) return null;
  if (!safe.startsWith('media:')) return safe;

  const mediaId = safe.slice('media:'.length);
  const cached = mediaCache.get(mediaId);
  if (cached) return cached;

  const existingPromise = inFlightReads.get(mediaId);
  if (existingPromise) return existingPromise;

  const promise = (async () => {
    try {
      const snap = await getDoc(doc(db, 'media', mediaId));
      if (!snap.exists()) return null;
      const dataUrl = snap.data()?.dataUrl;
      if (typeof dataUrl === 'string' && SAFE_DATA_IMAGE_RE.test(dataUrl)) {
        mediaCache.set(mediaId, dataUrl);
        return dataUrl;
      }
      return null;
    } catch {
      return null;
    } finally {
      inFlightReads.delete(mediaId);
    }
  })();

  inFlightReads.set(mediaId, promise);
  return promise;
}
