/** Parse .env files and compare them with .env.example. */

export interface EnvEntry {
  key: string;
  value: string;
  line: number;
}

export interface ParsedEnv {
  entries: EnvEntry[];
  invalid: Array<{ line: number; text: string }>;
  duplicates: string[];
}

const KEY = /^(?:export\s+)?([A-Za-z_][A-Za-z0-9_.-]*)\s*=\s?(.*)$/;

export function parseDotenv(text: string): ParsedEnv {
  const lines = text.split(/\r?\n/);
  const entries: EnvEntry[] = [];
  const invalid: ParsedEnv['invalid'] = [];
  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const m = trimmed.match(KEY);
    if (!m) {
      invalid.push({ line: i + 1, text: trimmed });
      continue;
    }
    const line = i + 1;
    let rest = m[2].trimStart();
    let value: string;
    const quote = rest[0];
    if (quote === '"' || quote === "'" || quote === '`') {
      // Quoted values may span several lines until the closing quote.
      let body = rest.slice(1);
      while (!hasClosing(body, quote) && i + 1 < lines.length) body += `\n${lines[++i]}`;
      const end = closingIndex(body, quote);
      value = end === -1 ? body : body.slice(0, end);
      if (quote === '"') value = value.replace(/\\n/g, '\n').replace(/\\r/g, '\r').replace(/\\t/g, '\t').replace(/\\"/g, '"').replace(/\\\\/g, '\\');
    } else {
      // Unquoted: an inline comment starts at " #".
      const hash = rest.search(/\s#/);
      if (hash >= 0) rest = rest.slice(0, hash);
      value = rest.trim();
    }
    entries.push({ key: m[1], value, line });
  }
  const seen = new Set<string>();
  const duplicates = new Set<string>();
  for (const e of entries) {
    if (seen.has(e.key)) duplicates.add(e.key);
    seen.add(e.key);
  }
  return { entries, invalid, duplicates: [...duplicates] };
}

function closingIndex(body: string, quote: string): number {
  for (let i = 0; i < body.length; i++) {
    if (body[i] === '\\' && quote === '"') i++;
    else if (body[i] === quote) return i;
  }
  return -1;
}
const hasClosing = (body: string, quote: string) => closingIndex(body, quote) !== -1;

export type EnvStatus = 'ok' | 'missing' | 'extra' | 'empty' | 'differs';

export interface EnvComparison {
  key: string;
  status: EnvStatus;
  actual?: string;
  expected?: string;
}

/**
 * Compare the real .env with the example. "differs" is only reported when the example has a
 * concrete value, since examples usually hold placeholders.
 */
export function compareEnv(actual: ParsedEnv, example: ParsedEnv): EnvComparison[] {
  const a = new Map(actual.entries.map((e) => [e.key, e.value]));
  const b = new Map(example.entries.map((e) => [e.key, e.value]));
  const rows: EnvComparison[] = [];
  for (const [key, expected] of b) {
    if (!a.has(key)) rows.push({ key, status: 'missing', expected });
    else if (a.get(key) === '') rows.push({ key, status: 'empty', actual: '', expected });
    else if (expected && !looksLikePlaceholder(expected) && a.get(key) !== expected) rows.push({ key, status: 'differs', actual: a.get(key), expected });
    else rows.push({ key, status: 'ok', actual: a.get(key), expected });
  }
  for (const [key, value] of a) if (!b.has(key)) rows.push({ key, status: 'extra', actual: value });
  const order: Record<EnvStatus, number> = { missing: 0, empty: 1, extra: 2, differs: 3, ok: 4 };
  return rows.sort((x, y) => order[x.status] - order[y.status] || x.key.localeCompare(y.key));
}

export const looksLikePlaceholder = (v: string) =>
  /^(changeme|change-me|your[_-]|xxx+|<.*>|\$\{.*\}|todo|replace[_-]?me|example|placeholder|secret|\*+)/i.test(v.trim());

/** Mask a value but keep its length visible, which often explains a bug. */
export const maskValue = (v: string) => (v ? `${'•'.repeat(Math.min(8, Math.max(3, v.length)))} (${v.length})` : '');
