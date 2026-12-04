/** Files for testing uploads: exact sizes, minimal valid samples and deliberately broken files. */
import { strToU8, zipSync } from 'fflate';

export type SizeUnit = 'B' | 'KB' | 'MB';
export type FillMode = 'zeros' | 'random' | 'text';

export const UNIT_BYTES: Record<SizeUnit, number> = { B: 1, KB: 1024, MB: 1024 * 1024 };
/** Upper bound so a typo can't freeze the browser. */
export const MAX_BYTES = 500 * 1024 * 1024;

const CHUNK = 1024 * 1024;

function fillChunk(mode: FillMode): Uint8Array<ArrayBuffer> {
  const chunk = new Uint8Array(CHUNK);
  if (mode === 'random') {
    // getRandomValues accepts at most 64 KiB per call.
    for (let i = 0; i < CHUNK; i += 65536) crypto.getRandomValues(chunk.subarray(i, i + 65536));
  } else if (mode === 'text') {
    const line = strToU8('DevKit test file - this line repeats to reach the requested size.\n');
    for (let i = 0; i < CHUNK; i++) chunk[i] = line[i % line.length];
  }
  return chunk;
}

/** A file of exactly `bytes` bytes, built from one repeated 1 MiB chunk to keep memory low. */
export function sizedBlob(bytes: number, mode: FillMode, type = 'application/octet-stream'): Blob {
  if (!Number.isInteger(bytes) || bytes < 0) throw new Error('Size must be a whole number of bytes');
  if (bytes > MAX_BYTES) throw new Error(`Maximum size is ${MAX_BYTES / 1024 / 1024} MB`);
  const chunk = fillChunk(mode);
  const parts: BlobPart[] = [];
  let left = bytes;
  while (left > 0) {
    const n = Math.min(left, CHUNK);
    parts.push(n === CHUNK ? chunk : chunk.slice(0, n));
    left -= n;
  }
  return new Blob(parts, { type });
}

const fromBase64 = (b64: string) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));

/** Minimal PDF with one page and one line of text; xref offsets are computed so readers accept it. */
export function minimalPdf(text = 'DevKit test PDF'): Uint8Array {
  const stream = `BT /F1 18 Tf 36 72 Td (${text.replace(/[()\\]/g, '')}) Tj ET`;
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 144] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ];
  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [];
  objects.forEach((body, i) => {
    offsets.push(pdf.length);
    pdf += `${i + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xref = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const o of offsets) pdf += `${String(o).padStart(10, '0')} 00000 n \n`;
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return strToU8(pdf);
}

export interface SampleFile {
  id: string;
  name: string;
  type: string;
  bytes: () => Uint8Array;
}

export const SAMPLE_FILES: SampleFile[] = [
  { id: 'png', name: 'sample.png', type: 'image/png', bytes: () => fromBase64('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==') },
  { id: 'jpg', name: 'sample.jpg', type: 'image/jpeg', bytes: () => fromBase64('/9j/4AAQSkZJRgABAQEAYABgAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AKp//2Q==') },
  { id: 'gif', name: 'sample.gif', type: 'image/gif', bytes: () => fromBase64('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7') },
  { id: 'svg', name: 'sample.svg', type: 'image/svg+xml', bytes: () => strToU8('<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"><rect width="32" height="32" fill="#4d6fff"/></svg>\n') },
  { id: 'pdf', name: 'sample.pdf', type: 'application/pdf', bytes: () => minimalPdf() },
  { id: 'zip', name: 'sample.zip', type: 'application/zip', bytes: () => zipSync({ 'readme.txt': strToU8('DevKit test archive\n') }) },
  { id: 'csv', name: 'sample.csv', type: 'text/csv', bytes: () => strToU8('id,name,email\n1,Ana Silva,ana@example.com\n2,Lukas Weber,lukas@example.com\n') },
  { id: 'json', name: 'sample.json', type: 'application/json', bytes: () => strToU8('{\n  "id": 1,\n  "name": "Ana Silva"\n}\n') },
  { id: 'txt', name: 'sample.txt', type: 'text/plain', bytes: () => strToU8('DevKit test file\n') },
];

export const getSample = (id: string) => SAMPLE_FILES.find((s) => s.id === id)!;

/**
 * The EICAR antivirus test string, stored reversed with the backslash replaced so this source file
 * itself is not flagged by antivirus scanners. It is harmless by design.
 */
export function eicar(): string {
  return '*H+H$!ELIF-TSET-SURIVITNA-DRADNATS-RACIE$}7)CC7)^P(45XZP#4[PA@%P!O5X'
    .split('')
    .reverse()
    .join('')
    .replace('#', String.fromCharCode(92));
}

export type TrickyId =
  | 'empty'
  | 'truncated'
  | 'wrong-magic'
  | 'extension-mismatch'
  | 'double-extension'
  | 'long-name'
  | 'accented-name'
  | 'special-chars-name'
  | 'no-extension'
  | 'eicar';

export interface TrickyFile {
  name: string;
  type: string;
  data: Uint8Array;
}

/** Build a tricky variant based on one of the valid samples. */
export function trickyFile(id: TrickyId, base: SampleFile): TrickyFile {
  const bytes = base.bytes();
  const ext = base.name.split('.').pop()!;
  switch (id) {
    case 'empty':
      return { name: `empty.${ext}`, type: base.type, data: new Uint8Array(0) };
    case 'truncated':
      return { name: `truncated.${ext}`, type: base.type, data: bytes.slice(0, Math.max(1, Math.floor(bytes.length / 2))) };
    case 'wrong-magic': {
      const data = bytes.slice();
      data.fill(0, 0, Math.min(8, data.length));
      return { name: `corrupted-header.${ext}`, type: base.type, data };
    }
    case 'extension-mismatch': {
      // Real content of one type behind the extension of another.
      const other = base.id === 'pdf' ? getSample('png') : getSample('pdf');
      return { name: `${other.id}-content.${ext}`, type: base.type, data: other.bytes() };
    }
    case 'double-extension':
      return { name: `invoice.${ext}.exe`, type: 'application/octet-stream', data: bytes };
    case 'long-name':
      return { name: `${'a'.repeat(249 - ext.length)}.${ext}`, type: base.type, data: bytes };
    case 'accented-name':
      return { name: `relatório_ação_Ärger_naïve_España.${ext}`, type: base.type, data: bytes };
    case 'special-chars-name':
      return { name: `my file (1) #2 & co's [draft] 100%.${ext}`, type: base.type, data: bytes };
    case 'no-extension':
      return { name: 'no_extension', type: 'application/octet-stream', data: bytes };
    case 'eicar':
      return { name: 'eicar-test.txt', type: 'text/plain', data: strToU8(eicar()) };
  }
}

export const TRICKY_IDS: TrickyId[] = ['empty', 'truncated', 'wrong-magic', 'extension-mismatch', 'double-extension', 'long-name', 'accented-name', 'special-chars-name', 'no-extension', 'eicar'];
