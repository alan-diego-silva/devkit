import LZString from 'lz-string';

/** Named input values of one tool, e.g. `{ input: '{"a":1}', indent: '2' }`. */
export type ToolValues = Record<string, unknown>;

export interface HistoryEntry {
  at: number;
  values: ToolValues;
}

export const MAX_HISTORY = 20;
/** Links longer than this get truncated by chat apps, issue trackers and some browsers. */
export const MAX_SHARE_URL_LENGTH = 8000;

const PREFIX = '#s=';

const isPlainObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

export function encodeShareHash(values: ToolValues): string {
  return PREFIX + LZString.compressToEncodedURIComponent(JSON.stringify(values));
}

/** Returns null for anything that is not a valid share fragment. */
export function decodeShareHash(hash: string): ToolValues | null {
  if (!hash.startsWith(PREFIX)) return null;
  try {
    const json = LZString.decompressFromEncodedURIComponent(hash.slice(PREFIX.length));
    if (!json) return null;
    const parsed: unknown = JSON.parse(json);
    return isPlainObject(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

/**
 * Values from a link or from storage are untrusted. Accept the candidate only when it has the same
 * shape as the tool's default; objects are merged key by key so a partial or extra key cannot break
 * the tool.
 */
export function pickCompatible<T>(candidate: unknown, fallback: T): T {
  if (candidate === undefined || candidate === null) return fallback;
  if (Array.isArray(fallback)) return (Array.isArray(candidate) ? candidate : fallback) as T;
  if (isPlainObject(fallback)) {
    if (!isPlainObject(candidate)) return fallback;
    const merged: Record<string, unknown> = { ...fallback };
    for (const key of Object.keys(fallback)) merged[key] = pickCompatible(candidate[key], fallback[key]);
    return merged as T;
  }
  return typeof candidate === typeof fallback ? (candidate as T) : fallback;
}

/** Newest first, no duplicates, capped at `max`. */
export function addHistoryEntry(
  list: HistoryEntry[],
  values: ToolValues,
  at: number,
  max = MAX_HISTORY,
): HistoryEntry[] {
  const key = JSON.stringify(values);
  if (list[0] && JSON.stringify(list[0].values) === key) return list;
  return [{ at, values }, ...list.filter((e) => JSON.stringify(e.values) !== key)].slice(0, max);
}

/** Short one-line label for a history entry: the longest text value, whitespace collapsed. */
export function summarizeValues(values: ToolValues, maxLength = 80): string {
  const texts = Object.values(values).filter((v): v is string => typeof v === 'string');
  const longest = texts.sort((a, b) => b.length - a.length)[0] ?? JSON.stringify(values);
  const flat = longest.replace(/\s+/g, ' ').trim();
  return flat.length > maxLength ? `${flat.slice(0, maxLength - 1)}…` : flat;
}

export function parseHistory(raw: string | null): HistoryEntry[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (e): e is HistoryEntry => isPlainObject(e) && typeof e.at === 'number' && isPlainObject(e.values),
    );
  } catch {
    return [];
  }
}
