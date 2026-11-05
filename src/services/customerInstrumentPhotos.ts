/**
 * Instrument photos (Phase 68A): an instrument photo and a nameplate photo per
 * stored instrument. Every upload is a new file appended to the list; a
 * replaced photo stays stored (owner rulings R9/R10). The shown photo is the
 * newest one that is not hidden. Only an Admin can delete the shown photo
 * (R24, Phase 68D): the rest of that kind are then hidden, so no older photo
 * appears. Pure except shrinkImage, which needs a browser (canvas).
 */

export type PhotoKind = 'instrument' | 'nameplate';

export const PHOTO_KINDS: { kind: PhotoKind; label: string }[] = [
  { kind: 'instrument', label: 'Instrument photo' },
  { kind: 'nameplate', label: 'Nameplate photo' },
];

export interface PhotoRecord {
  storagePath: string;
  url: string;
  /** ISO string — serverTimestamp() is not allowed inside arrays. */
  uploadedAt: string;
  /** uid */
  uploadedBy: string;
  /** Set when the shown photo of this kind was deleted (R24): never shown again. Absent otherwise. */
  hidden?: boolean;
}

export interface InstrumentPhotos {
  instrument: PhotoRecord[];
  nameplate: PhotoRecord[];
}

/** Longest edge of a stored photo, in pixels (ruling R11). */
export const PHOTO_MAX_EDGE = 2000;
export const PHOTO_JPEG_QUALITY = 0.85;

function recordsOf(value: unknown): PhotoRecord[] {
  if (!Array.isArray(value)) return [];
  const records: PhotoRecord[] = [];
  for (const entry of value) {
    if (!entry || typeof entry !== 'object') continue;
    const e = entry as Record<string, unknown>;
    if (typeof e.storagePath !== 'string' || typeof e.url !== 'string') continue;
    records.push({
      storagePath: e.storagePath,
      url: e.url,
      uploadedAt: typeof e.uploadedAt === 'string' ? e.uploadedAt : '',
      uploadedBy: typeof e.uploadedBy === 'string' ? e.uploadedBy : '',
      ...(e.hidden === true ? { hidden: true } : {}),
    });
  }
  return records;
}

/** The stored `photos` field; missing or malformed → both lists empty. */
export function photosOf(value: unknown): InstrumentPhotos {
  const v = value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
  return { instrument: recordsOf(v.instrument), nameplate: recordsOf(v.nameplate) };
}

/** The photo to show: the newest uploadedAt that is not hidden, or null when there is none. */
export function currentPhoto(list: PhotoRecord[]): PhotoRecord | null {
  let newest: PhotoRecord | null = null;
  for (const p of list) {
    if (p.hidden) continue;
    if (!newest || p.uploadedAt > newest.uploadedAt) newest = p;
  }
  return newest;
}

/**
 * The stored `photos` after deleting the shown photo of one kind (R24): that
 * photo is removed (returned as `removed`, null when nothing is shown) and every
 * other photo of the kind is marked hidden. Works on the raw stored value, so
 * extra keys and the other kind are kept as they are.
 */
export function photosAfterDelete(
  raw: unknown,
  kind: PhotoKind
): { photos: Record<string, unknown>; removed: Record<string, unknown> | null } {
  const photos: Record<string, unknown> = raw && typeof raw === 'object' && !Array.isArray(raw) ? { ...raw } : {};
  const list = Array.isArray(photos[kind]) ? (photos[kind] as unknown[]) : [];
  // Same choice as currentPhoto, on the raw elements: newest uploadedAt among the usable, not hidden ones.
  const usable = (v: unknown): v is Record<string, unknown> =>
    !!v && typeof v === 'object' && typeof (v as Record<string, unknown>).storagePath === 'string' &&
    typeof (v as Record<string, unknown>).url === 'string';
  let shown: Record<string, unknown> | null = null;
  for (const v of list) {
    if (!usable(v) || v.hidden === true) continue;
    const at = typeof v.uploadedAt === 'string' ? v.uploadedAt : '';
    const shownAt = shown && typeof shown.uploadedAt === 'string' ? shown.uploadedAt : '';
    if (!shown || at > shownAt) shown = v;
  }
  if (!shown) return { photos, removed: null };
  const rest = list
    .filter((v) => v !== shown)
    .map((v) => (v && typeof v === 'object' ? { ...(v as Record<string, unknown>), hidden: true } : v));
  return { photos: { ...photos, [kind]: rest }, removed: shown };
}

/** A new file for every upload, so an old photo is never overwritten. */
export function photoStoragePath(instrumentId: string, kind: PhotoKind, now: Date): string {
  return `customerInstruments/${instrumentId}/photos/${kind}_${now.getTime()}.jpg`;
}

/** Size that fits within maxEdge on the longest side, same ratio, never enlarged. */
export function fitWithin(width: number, height: number, maxEdge = PHOTO_MAX_EDGE): { width: number; height: number } {
  const longest = Math.max(width, height);
  if (longest <= maxEdge) return { width, height };
  const scale = maxEdge / longest;
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

export function isAcceptedImage(type: string): boolean {
  return type.startsWith('image/');
}

/**
 * Shrink a photo to a JPEG (browser only). Loaded through an <img> element so
 * the browser applies the phone's EXIF rotation. Rejects if the image cannot be
 * decoded or the canvas gives no JPEG.
 */
export function shrinkImage(file: File): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const size = fitWithin(img.naturalWidth, img.naturalHeight);
      const canvas = document.createElement('canvas');
      canvas.width = size.width;
      canvas.height = size.height;
      const ctx = canvas.getContext('2d');
      if (!ctx || size.width === 0 || size.height === 0) {
        reject(new Error('Could not draw the photo'));
        return;
      }
      // JPEG has no transparency: a transparent PNG would turn black without this.
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, size.width, size.height);
      ctx.drawImage(img, 0, 0, size.width, size.height);
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error('Could not make a JPEG'))),
        'image/jpeg',
        PHOTO_JPEG_QUALITY
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not read the photo'));
    };
    img.src = objectUrl;
  });
}
