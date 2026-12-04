/** Convert files to Base64 / data URLs and back. */

export function bytesToBase64(bytes: Uint8Array): string {
  let bin = '';
  // Chunks keep String.fromCharCode under the argument limit for large files.
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

export const toDataUrl = (base64: string, mime: string) => `data:${mime || 'application/octet-stream'};base64,${base64}`;

export interface DecodedInput {
  bytes: Uint8Array<ArrayBuffer>;
  /** MIME type from a data URL, when given. */
  mime: string | null;
}

/** Accepts plain Base64, URL-safe Base64 (with or without padding) and data URLs. */
export function decodeBase64Input(input: string): DecodedInput {
  const text = input.trim();
  if (!text) throw new Error('Paste Base64 or a data URL');
  const dataUrl = text.match(/^data:([^;,]*)((?:;[^;,]*)*?)(;base64)?,([\s\S]*)$/i);
  if (dataUrl && !dataUrl[3]) {
    // Percent-encoded data URL (e.g. SVG or plain text).
    return { bytes: new TextEncoder().encode(decodeURIComponent(dataUrl[4])), mime: dataUrl[1] || 'text/plain' };
  }
  let b64 = (dataUrl ? dataUrl[4] : text).replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/');
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(b64)) throw new Error('This is not valid Base64');
  b64 = b64.padEnd(b64.length + ((4 - (b64.length % 4)) % 4), '=');
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return { bytes, mime: dataUrl ? dataUrl[1] || null : null };
}

export function fixtureJson(file: { name: string; type: string; size: number }, base64: string): string {
  return JSON.stringify({ name: file.name, type: file.type || 'application/octet-stream', size: file.size, base64 }, null, 2);
}

const EXT_BY_MIME: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/gif': 'gif',
  'image/webp': 'webp',
  'image/svg+xml': 'svg',
  'application/pdf': 'pdf',
  'application/zip': 'zip',
  'application/json': 'json',
  'text/plain': 'txt',
  'text/csv': 'csv',
  'audio/mpeg': 'mp3',
  'video/mp4': 'mp4',
};

export const extensionFor = (mime: string | null) => (mime && EXT_BY_MIME[mime]) || 'bin';
