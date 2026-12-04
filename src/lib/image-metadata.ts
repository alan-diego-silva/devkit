/** Read photo metadata (via exifr) and remove it from JPEG and PNG files without re-encoding. */

export interface RemovedBlock {
  name: string;
  bytes: number;
}

export interface StripResult {
  data: Uint8Array<ArrayBuffer>;
  removed: RemovedBlock[];
}

const JPEG_DROP: Record<number, string> = {
  0xe1: 'APP1 (EXIF / XMP)',
  0xed: 'APP13 (IPTC / Photoshop)',
  0xfe: 'COM (comment)',
};

/** Copy every JPEG segment except metadata ones; image data after SOS is copied untouched. */
export function stripJpeg(bytes: Uint8Array): StripResult {
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) throw new Error('Not a JPEG file');
  const parts: Uint8Array[] = [bytes.subarray(0, 2)];
  const removed: RemovedBlock[] = [];
  let i = 2;
  while (i < bytes.length) {
    if (bytes[i] !== 0xff) throw new Error('Damaged JPEG: segment marker expected');
    const marker = bytes[i + 1];
    if (marker === 0xff) {
      i++; // fill byte
      continue;
    }
    if (marker === 0xda || marker === 0xd9) {
      parts.push(bytes.subarray(i));
      break;
    }
    const length = (bytes[i + 2] << 8) | bytes[i + 3];
    const end = i + 2 + length;
    if (length < 2 || end > bytes.length) throw new Error('Damaged JPEG: segment length out of range');
    if (JPEG_DROP[marker]) removed.push({ name: JPEG_DROP[marker], bytes: end - i });
    else parts.push(bytes.subarray(i, end));
    i = end;
  }
  return { data: concat(parts), removed };
}

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const PNG_DROP = new Set(['tEXt', 'iTXt', 'zTXt', 'eXIf', 'tIME']);

export function stripPng(bytes: Uint8Array): StripResult {
  if (!PNG_SIGNATURE.every((b, i) => bytes[i] === b)) throw new Error('Not a PNG file');
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const parts: Uint8Array[] = [bytes.subarray(0, 8)];
  const removed: RemovedBlock[] = [];
  let i = 8;
  while (i + 8 <= bytes.length) {
    const length = view.getUint32(i);
    const type = String.fromCharCode(...bytes.subarray(i + 4, i + 8));
    const end = i + 12 + length;
    if (end > bytes.length) throw new Error('Damaged PNG: chunk length out of range');
    if (PNG_DROP.has(type)) removed.push({ name: `${type} chunk`, bytes: end - i });
    else parts.push(bytes.subarray(i, end));
    i = end;
    if (type === 'IEND') break;
  }
  return { data: concat(parts), removed };
}

export function stripMetadata(bytes: Uint8Array): StripResult & { format: 'jpeg' | 'png' } {
  if (bytes[0] === 0xff && bytes[1] === 0xd8) return { ...stripJpeg(bytes), format: 'jpeg' };
  if (bytes[0] === 0x89 && bytes[1] === 0x50) return { ...stripPng(bytes), format: 'png' };
  throw new Error('Only JPEG and PNG files can be cleaned');
}

function concat(parts: Uint8Array[]): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
}

export interface PhotoMetadata {
  fields: Array<[string, string]>;
  gps: { latitude: number; longitude: number } | null;
}

const KEEP_FIELDS = [
  'Make', 'Model', 'LensModel', 'Software', 'DateTimeOriginal', 'CreateDate', 'ModifyDate', 'Orientation', 'ExposureTime',
  'FNumber', 'ISO', 'FocalLength', 'Flash', 'ImageWidth', 'ImageHeight', 'ExifImageWidth', 'ExifImageHeight', 'Artist',
  'Copyright', 'ImageDescription', 'UserComment', 'OwnerName', 'SerialNumber', 'BodySerialNumber', 'LensSerialNumber',
  'GPSAltitude', 'GPSDateStamp', 'creator', 'title', 'description', 'rights', 'Keywords', 'City', 'Country', 'Caption',
];

const show = (v: unknown): string => {
  if (v instanceof Date) return v.toISOString().replace('T', ' ').slice(0, 19);
  if (typeof v === 'number') return Number.isInteger(v) ? String(v) : v.toFixed(4).replace(/0+$/, '');
  if (Array.isArray(v)) return v.map(show).join(', ');
  if (v && typeof v === 'object') return 'value' in v ? show((v as { value: unknown }).value) : JSON.stringify(v);
  return String(v);
};

/** Readable metadata fields plus GPS coordinates, if any. */
export async function readPhotoMetadata(bytes: Uint8Array): Promise<PhotoMetadata> {
  const exifr = (await import('exifr')).default;
  const data = (await exifr.parse(bytes, { tiff: true, exif: true, gps: true, xmp: true, iptc: true, mergeOutput: true }).catch(() => null)) as Record<string, unknown> | null;
  if (!data) return { fields: [], gps: null };
  const fields = KEEP_FIELDS.filter((k) => data[k] !== undefined && data[k] !== '').map((k) => [k, show(data[k])] as [string, string]);
  const lat = data.latitude;
  const lon = data.longitude;
  const gps = typeof lat === 'number' && typeof lon === 'number' ? { latitude: lat, longitude: lon } : null;
  return { fields, gps };
}

export const mapLink = (lat: number, lon: number) => `https://www.openstreetmap.org/?mlat=${lat.toFixed(6)}&mlon=${lon.toFixed(6)}#map=16/${lat.toFixed(6)}/${lon.toFixed(6)}`;
