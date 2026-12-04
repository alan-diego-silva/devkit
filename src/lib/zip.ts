/** Read a ZIP central directory (names, sizes, dates, warnings) and extract or create archives. */
import { unzipSync, zipSync } from 'fflate';

export interface ZipEntry {
  name: string;
  size: number;
  compressedSize: number;
  method: number;
  date: Date | null;
  isDir: boolean;
  encrypted: boolean;
}

export type ZipWarning = 'zip-slip' | 'high-ratio' | 'encrypted' | 'unsupported-method' | 'huge-total';

export interface ZipListing {
  entries: ZipEntry[];
  totalSize: number;
  warnings: Array<{ code: ZipWarning; name?: string }>;
}

const EOCD = 0x06054b50;
const CENTRAL = 0x02014b50;

function dosDate(date: number, time: number): Date | null {
  if (!date) return null;
  return new Date((date >> 9) + 1980, ((date >> 5) & 0x0f) - 1, date & 0x1f, time >> 11, (time >> 5) & 0x3f, (time & 0x1f) * 2);
}

/** Paths that would escape the extraction folder ("zip slip"). */
export const isUnsafePath = (name: string) => /(^|[\\/])\.\.([\\/]|$)/.test(name) || /^[\\/]/.test(name) || /^[a-zA-Z]:/.test(name);

export function listZip(data: Uint8Array): ZipListing {
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  let eocd = -1;
  for (let i = data.length - 22; i >= Math.max(0, data.length - 22 - 65535); i--) {
    if (view.getUint32(i, true) === EOCD) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error('Not a ZIP file (no end of central directory found)');

  const count = view.getUint16(eocd + 10, true);
  let p = view.getUint32(eocd + 16, true);
  const entries: ZipEntry[] = [];
  const utf8 = new TextDecoder('utf-8');
  const latin1 = new TextDecoder('latin1');

  for (let n = 0; n < count; n++) {
    if (p + 46 > data.length || view.getUint32(p, true) !== CENTRAL) throw new Error('Damaged ZIP central directory');
    const flags = view.getUint16(p + 8, true);
    const method = view.getUint16(p + 10, true);
    let compressedSize = view.getUint32(p + 20, true);
    let size = view.getUint32(p + 24, true);
    const nameLen = view.getUint16(p + 28, true);
    const extraLen = view.getUint16(p + 30, true);
    const commentLen = view.getUint16(p + 32, true);
    const rawName = data.subarray(p + 46, p + 46 + nameLen);
    const name = (flags & 0x800 ? utf8 : latin1).decode(rawName);
    // ZIP64 sizes live in extra field 0x0001.
    if (size === 0xffffffff || compressedSize === 0xffffffff) {
      let e = p + 46 + nameLen;
      const end = e + extraLen;
      while (e + 4 <= end) {
        const id = view.getUint16(e, true);
        const len = view.getUint16(e + 2, true);
        if (id === 0x0001) {
          let q = e + 4;
          if (size === 0xffffffff) {
            size = Number(view.getBigUint64(q, true));
            q += 8;
          }
          if (compressedSize === 0xffffffff) compressedSize = Number(view.getBigUint64(q, true));
        }
        e += 4 + len;
      }
    }
    entries.push({
      name,
      size,
      compressedSize,
      method,
      date: dosDate(view.getUint16(p + 14, true), view.getUint16(p + 12, true)),
      isDir: name.endsWith('/'),
      encrypted: (flags & 1) === 1,
    });
    p += 46 + nameLen + extraLen + commentLen;
  }

  const warnings: ZipListing['warnings'] = [];
  for (const e of entries) {
    if (isUnsafePath(e.name)) warnings.push({ code: 'zip-slip', name: e.name });
    if (e.encrypted) warnings.push({ code: 'encrypted', name: e.name });
    if (!e.isDir && e.method !== 0 && e.method !== 8) warnings.push({ code: 'unsupported-method', name: e.name });
    if (e.size > 10 * 1024 * 1024 && e.compressedSize > 0 && e.size / e.compressedSize > 100) warnings.push({ code: 'high-ratio', name: e.name });
  }
  const totalSize = entries.reduce((sum, e) => sum + e.size, 0);
  if (totalSize > 2 * 1024 * 1024 * 1024) warnings.push({ code: 'huge-total' });
  return { entries, totalSize, warnings };
}

export function extractEntry(data: Uint8Array, name: string): Uint8Array {
  const files = unzipSync(data, { filter: (f) => f.name === name });
  if (!(name in files)) throw new Error(`"${name}" could not be extracted`);
  return files[name];
}

export function createZip(files: Array<{ name: string; data: Uint8Array }>): Uint8Array {
  const used = new Map<string, number>();
  const input: Record<string, [Uint8Array, { level: 6 }]> = {};
  for (const f of files) {
    // Two dropped files with the same name get "name (2).ext" instead of overwriting each other.
    const n = (used.get(f.name) ?? 0) + 1;
    used.set(f.name, n);
    const name = n === 1 ? f.name : f.name.replace(/(\.[^.]*)?$/, (ext) => ` (${n})${ext}`);
    input[name] = [f.data, { level: 6 }];
  }
  return zipSync(input);
}

/** Text preview for small entries that look like text. */
export function textPreview(bytes: Uint8Array, limit = 4000): string | null {
  const head = bytes.subarray(0, Math.min(bytes.length, 2048));
  // Bytes below tab (NUL and other control codes) mean binary content.
  if (head.some((b) => b < 9)) return null;
  const text = new TextDecoder('utf-8', { fatal: false }).decode(bytes.subarray(0, limit));
  return bytes.length > limit ? `${text}…` : text;
}
