/** Parse plain-text, JSON-lines and logfmt logs into entries with level, time and message. */

export const LEVELS = ['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'unknown'] as const;
export type Level = (typeof LEVELS)[number];

export interface LogEntry {
  line: number;
  level: Level;
  time: string | null;
  message: string;
  /** The original text, including any continuation lines (stack traces). */
  raw: string;
}

const LEVEL_WORDS: Array<[RegExp, Level]> = [
  [/^(fatal|crit(ical)?|emerg(ency)?|alert|panic)$/i, 'fatal'],
  [/^(err(or)?|severe)$/i, 'error'],
  [/^warn(ing)?$/i, 'warn'],
  [/^(info|notice|information)$/i, 'info'],
  [/^(debug|fine)$/i, 'debug'],
  [/^(trace|finest|verbose)$/i, 'trace'],
];

export function normalizeLevel(value: unknown): Level {
  if (typeof value === 'number') {
    // pino / bunyan numeric levels
    if (value >= 60) return 'fatal';
    if (value >= 50) return 'error';
    if (value >= 40) return 'warn';
    if (value >= 30) return 'info';
    if (value >= 20) return 'debug';
    return 'trace';
  }
  const word = String(value ?? '').trim();
  for (const [re, level] of LEVEL_WORDS) if (re.test(word)) return level;
  return 'unknown';
}

const PLAIN_LEVEL = /\b(FATAL|CRITICAL|CRIT|EMERG|PANIC|ERROR|ERR|SEVERE|WARNING|WARN|INFO|NOTICE|DEBUG|TRACE)\b/i;
const ISO_TIME = /\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}(?:[.,]\d+)?(?:Z|[+-]\d{2}:?\d{2})?/;
const SYSLOG_TIME = /\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) +\d{1,2} \d{2}:\d{2}:\d{2}\b/;
const LOGFMT_PAIR = /([\w.-]+)=("(?:[^"\\]|\\.)*"|\S*)/g;
const CONTINUATION = /^(\s+|at |Caused by:|\.\.\. \d+ more|Traceback |During handling)/;

const unquote = (v: string) => (v.startsWith('"') && v.endsWith('"') && v.length >= 2 ? v.slice(1, -1).replace(/\\"/g, '"') : v);

function toTime(v: unknown): string | null {
  if (typeof v === 'number') return new Date(v > 1e12 ? v : v * 1000).toISOString();
  return typeof v === 'string' && v ? v : null;
}

export function parseLine(raw: string, line: number): LogEntry {
  const text = raw.trim();
  if (text.startsWith('{')) {
    try {
      const o = JSON.parse(text) as Record<string, unknown>;
      const level = normalizeLevel(o.level ?? o.lvl ?? o.severity ?? o.levelname ?? o.log_level);
      const message = String(o.msg ?? o.message ?? o.event ?? o.error ?? '');
      return { line, level, time: toTime(o.time ?? o.timestamp ?? o.ts ?? o['@timestamp']), message: message || text, raw };
    } catch {
      // not JSON after all; fall through
    }
  }
  const pairs = [...text.matchAll(LOGFMT_PAIR)];
  const fields = Object.fromEntries(pairs.map((m) => [m[1].toLowerCase(), unquote(m[2])]));
  if (pairs.length >= 2 && ('level' in fields || 'msg' in fields || 'lvl' in fields)) {
    return {
      line,
      level: normalizeLevel(fields.level ?? fields.lvl),
      time: fields.time ?? fields.ts ?? fields.timestamp ?? null,
      message: fields.msg ?? fields.message ?? text,
      raw,
    };
  }
  const levelMatch = text.match(PLAIN_LEVEL);
  const time = text.match(ISO_TIME)?.[0] ?? text.match(SYSLOG_TIME)?.[0] ?? null;
  let message = text;
  if (levelMatch) message = text.slice((levelMatch.index ?? 0) + levelMatch[0].length).replace(/^[\]:)\s-]+/, '');
  else if (time) message = text.slice(text.indexOf(time) + time.length).trim();
  return { line, level: levelMatch ? normalizeLevel(levelMatch[1]) : 'unknown', time, message: message || text, raw };
}

/** Parse a whole log; stack-trace lines are attached to the entry above them. */
export function parseLog(text: string, maxLines = 500_000): { entries: LogEntry[]; truncated: boolean } {
  const lines = text.split(/\r?\n/);
  const truncated = lines.length > maxLines;
  const entries: LogEntry[] = [];
  for (let i = 0; i < Math.min(lines.length, maxLines); i++) {
    const raw = lines[i];
    if (!raw.trim()) continue;
    const prev = entries[entries.length - 1];
    if (prev && CONTINUATION.test(raw) && !PLAIN_LEVEL.test(raw.slice(0, 40)) && !ISO_TIME.test(raw)) {
      prev.raw += `\n${raw}`;
      continue;
    }
    entries.push(parseLine(raw, i + 1));
  }
  return { entries, truncated };
}

/** Replace the parts that change between occurrences (ids, numbers, quoted values) to group messages. */
export function messageShape(message: string): string {
  return message
    // A leading [component] tag is the logger name, not part of the error.
    .replace(/^\[[^\]]*\]\s*/, '')
    .replace(/\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi, '<uuid>')
    .replace(/\b(?:\d{1,3}\.){3}\d{1,3}\b/g, '<ip>')
    .replace(/\b0x[0-9a-f]+\b|\b[0-9a-f]{16,}\b/gi, '<hex>')
    .replace(/"[^"]*"|'[^']*'/g, '"…"')
    .replace(/\d+(\.\d+)?/g, '<n>')
    .trim();
}

export interface LogSummary {
  counts: Record<Level, number>;
  first: string | null;
  last: string | null;
  topErrors: Array<{ shape: string; count: number; example: LogEntry }>;
}

export function summarizeLog(entries: LogEntry[], top = 10): LogSummary {
  const counts = Object.fromEntries(LEVELS.map((l) => [l, 0])) as Record<Level, number>;
  const groups = new Map<string, { count: number; example: LogEntry }>();
  let first: string | null = null;
  let last: string | null = null;
  for (const e of entries) {
    counts[e.level]++;
    if (e.time) {
      first ??= e.time;
      last = e.time;
    }
    if (e.level === 'error' || e.level === 'fatal') {
      const shape = messageShape(e.message);
      const g = groups.get(shape);
      if (g) g.count++;
      else groups.set(shape, { count: 1, example: e });
    }
  }
  const topErrors = [...groups.entries()]
    .map(([shape, g]) => ({ shape, ...g }))
    .sort((a, b) => b.count - a.count)
    .slice(0, top);
  return { counts, first, last, topErrors };
}

export function filterLog(entries: LogEntry[], levels: Set<Level>, query: string, useRegex: boolean): LogEntry[] {
  let test: (s: string) => boolean = () => true;
  if (query.trim()) {
    if (useRegex) {
      const re = new RegExp(query, 'i');
      test = (s) => re.test(s);
    } else {
      const q = query.toLowerCase();
      test = (s) => s.toLowerCase().includes(q);
    }
  }
  return entries.filter((e) => levels.has(e.level) && test(e.raw));
}
