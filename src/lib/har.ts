/** Read HAR (HTTP Archive) files exported from browser DevTools. */

export type ResourceType = 'fetch' | 'document' | 'script' | 'stylesheet' | 'image' | 'font' | 'media' | 'other';
export type StatusFilter = 'all' | '2xx' | '3xx' | '4xx' | '5xx' | 'failed';

export interface HarEntry {
  index: number;
  method: string;
  url: string;
  host: string;
  path: string;
  status: number;
  statusText: string;
  mimeType: string;
  type: ResourceType;
  /** Response size in bytes (transfer size when known, otherwise content size). */
  size: number;
  /** Total time in ms. */
  time: number;
  startedMs: number;
  requestHeaders: Array<[string, string]>;
  responseHeaders: Array<[string, string]>;
  requestBody: string;
  responseBody: string;
}

export interface HarSummary {
  requests: number;
  failed: number;
  bytes: number;
  /** Wall-clock span from the first request start to the last request end, in ms. */
  durationMs: number;
  slowest?: HarEntry;
}

type Json = Record<string, unknown>;
const obj = (v: unknown): Json => (typeof v === 'object' && v !== null ? (v as Json) : {});
const str = (v: unknown) => (typeof v === 'string' ? v : '');
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : 0);
const headers = (v: unknown): Array<[string, string]> =>
  Array.isArray(v) ? v.map((h) => [str(obj(h).name), str(obj(h).value)] as [string, string]).filter(([n]) => n) : [];

function classify(mime: string, resourceType: string, url: string): ResourceType {
  const rt = resourceType.toLowerCase();
  if (rt === 'xhr' || rt === 'fetch') return 'fetch';
  if (['document', 'script', 'stylesheet', 'image', 'font', 'media'].includes(rt)) return rt as ResourceType;
  const m = mime.toLowerCase();
  if (m.includes('html')) return 'document';
  if (m.includes('javascript') || /\.m?js(\?|$)/.test(url)) return 'script';
  if (m.includes('css')) return 'stylesheet';
  if (m.startsWith('image/')) return 'image';
  if (m.includes('font') || /\.(woff2?|ttf|otf)(\?|$)/.test(url)) return 'font';
  if (m.startsWith('video/') || m.startsWith('audio/')) return 'media';
  if (m.includes('json') || m.includes('xml')) return 'fetch';
  return 'other';
}

function decodeBody(content: Json): string {
  const text = str(content.text);
  if (!text || content.encoding !== 'base64') return text;
  const mime = str(content.mimeType);
  if (!/json|text|xml|javascript|html|css/.test(mime)) return `[base64, ${text.length} chars]`;
  try {
    return new TextDecoder().decode(Uint8Array.from(atob(text), (c) => c.charCodeAt(0)));
  } catch {
    return text;
  }
}

export function parseHar(text: string): HarEntry[] {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('Not valid JSON: is this a .har file?');
  }
  const entries = obj(obj(data).log).entries;
  if (!Array.isArray(entries)) throw new Error('No log.entries found: is this a .har file?');

  return entries.map((raw, index) => {
    const e = obj(raw);
    const request = obj(e.request);
    const response = obj(e.response);
    const content = obj(response.content);
    const url = str(request.url);
    let host = '';
    let path = url;
    try {
      const u = new URL(url);
      host = u.host;
      path = u.pathname + u.search;
    } catch {
      // Keep the raw string for unusual URLs (data:, blob:).
    }
    const mimeType = str(content.mimeType).split(';')[0];
    const transfer = num(obj(response)._transferSize) || num(response.bodySize);
    return {
      index,
      method: str(request.method) || 'GET',
      url,
      host,
      path,
      status: typeof response.status === 'number' ? response.status : 0,
      statusText: str(response.statusText),
      mimeType,
      type: classify(mimeType, str(e._resourceType), url),
      size: transfer || num(content.size),
      time: num(e.time),
      startedMs: Date.parse(str(e.startedDateTime)) || 0,
      requestHeaders: headers(request.headers),
      responseHeaders: headers(response.headers),
      requestBody: str(obj(request.postData).text),
      responseBody: decodeBody(content),
    };
  });
}

export const isFailed = (e: HarEntry) => e.status === 0 || e.status >= 400;

export function filterEntries(entries: HarEntry[], opts: { text: string; status: StatusFilter; type: ResourceType | 'all' }): HarEntry[] {
  const q = opts.text.trim().toLowerCase();
  return entries.filter((e) => {
    if (opts.type !== 'all' && e.type !== opts.type) return false;
    if (opts.status === 'failed' && !isFailed(e)) return false;
    if (/^\dxx$/.test(opts.status) && Math.floor(e.status / 100) !== Number(opts.status[0])) return false;
    return !q || e.url.toLowerCase().includes(q) || e.method.toLowerCase() === q || String(e.status) === q;
  });
}

export function summarize(entries: HarEntry[]): HarSummary {
  if (!entries.length) return { requests: 0, failed: 0, bytes: 0, durationMs: 0 };
  const starts = entries.filter((e) => e.startedMs).map((e) => e.startedMs);
  const ends = entries.filter((e) => e.startedMs).map((e) => e.startedMs + e.time);
  return {
    requests: entries.length,
    failed: entries.filter(isFailed).length,
    bytes: entries.reduce((sum, e) => sum + e.size, 0),
    durationMs: starts.length ? Math.round(Math.max(...ends) - Math.min(...starts)) : 0,
    slowest: entries.reduce((a, b) => (b.time > a.time ? b : a)),
  };
}

/** Headers browsers add on their own; leaving them out keeps the command readable. */
const SKIP_HEADERS = /^(:|host$|content-length$|connection$|accept-encoding$|sec-|priority$)/i;
const shellQuote = (s: string) => `'${s.replace(/'/g, `'\\''`)}'`;

export function entryToCurl(e: HarEntry): string {
  const parts = [`curl ${shellQuote(e.url)}`];
  if (e.method !== 'GET' && !(e.method === 'POST' && e.requestBody)) parts.push(`-X ${e.method}`);
  for (const [k, v] of e.requestHeaders) if (!SKIP_HEADERS.test(k)) parts.push(`-H ${shellQuote(`${k}: ${v}`)}`);
  if (e.requestBody) parts.push(`--data-raw ${shellQuote(e.requestBody)}`);
  return parts.join(' \\\n  ');
}
