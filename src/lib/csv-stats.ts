/** Column statistics and data-quality checks for CSV files. */
import { jsonToCsv, parseCsv } from './codecs';

export type ValueType = 'integer' | 'decimal' | 'boolean' | 'date' | 'email' | 'text';

export interface ColumnStats {
  name: string;
  type: ValueType;
  /** Counts of every type seen, for mixed-type warnings. */
  types: Partial<Record<ValueType, number>>;
  empty: number;
  distinct: number;
  min?: number;
  max?: number;
  mean?: number;
  samples: string[];
}

export interface CsvAnalysis {
  delimiter: string;
  header: string[];
  rowCount: number;
  columns: ColumnStats[];
  /** 1-based row numbers counting the header as row 1. */
  duplicates: Array<{ row: number; firstSeen: number }>;
  ragged: Array<{ row: number; cells: number }>;
  rows: string[][];
  /** Row number of rows[0] (2 when there is a header). */
  firstRow: number;
}

export function detectDelimiter(text: string): string {
  const lines = text.split(/\r?\n/).filter((l) => l.trim()).slice(0, 20);
  let best = ',';
  let bestScore = -1;
  for (const d of [',', ';', '\t', '|']) {
    const counts = lines.map((l) => l.split(d).length - 1);
    if (!counts[0]) continue;
    // Prefer delimiters that appear the same number of times on every line.
    const consistent = counts.filter((c) => c === counts[0]).length;
    const score = consistent * 100 + counts[0];
    if (score > bestScore) {
      bestScore = score;
      best = d;
    }
  }
  return best;
}

const TESTS: Array<[ValueType, RegExp]> = [
  ['integer', /^[-+]?\d+$/],
  ['decimal', /^[-+]?(\d+[.,]\d+|[.,]\d+)$/],
  ['boolean', /^(true|false|yes|no)$/i],
  ['date', /^(\d{4}-\d{2}-\d{2}([T ]\d{2}:\d{2}(:\d{2})?(\.\d+)?(Z|[+-]\d{2}:?\d{2})?)?|\d{1,2}[/.]\d{1,2}[/.]\d{2,4})$/],
  ['email', /^[^\s@]+@[^\s@]+\.[^\s@]+$/],
];

export function valueType(v: string): ValueType {
  for (const [type, re] of TESTS) if (re.test(v)) return type;
  return 'text';
}

export function analyzeCsv(text: string, opts: { delimiter?: string; hasHeader?: boolean } = {}): CsvAnalysis {
  const delimiter = opts.delimiter || detectDelimiter(text);
  const all = parseCsv(text, delimiter).filter((r) => !(r.length === 1 && r[0] === ''));
  if (!all.length) throw new Error('The file is empty');
  const hasHeader = opts.hasHeader ?? true;
  const header = hasHeader ? all[0] : all[0].map((_, i) => `column_${i + 1}`);
  const rows = hasHeader ? all.slice(1) : all;
  const offset = hasHeader ? 2 : 1;

  const columns: ColumnStats[] = header.map((name, c) => {
    const values = rows.map((r) => (r[c] ?? '').trim());
    const filled = values.filter((v) => v !== '');
    const types: Partial<Record<ValueType, number>> = {};
    for (const v of filled) {
      const t = valueType(v);
      types[t] = (types[t] ?? 0) + 1;
    }
    // Integers inside a decimal column are still numbers.
    if (types.integer && types.decimal) {
      types.decimal += types.integer;
      delete types.integer;
    }
    const type = (Object.entries(types).sort((a, b) => b[1] - a[1])[0]?.[0] as ValueType) ?? 'text';
    const stats: ColumnStats = { name, type, types, empty: values.length - filled.length, distinct: new Set(filled).size, samples: [...new Set(filled)].slice(0, 3) };
    if (type === 'integer' || type === 'decimal') {
      const nums = filled.map((v) => Number(v.replace(',', '.'))).filter((n) => Number.isFinite(n));
      if (nums.length) {
        stats.min = Math.min(...nums);
        stats.max = Math.max(...nums);
        stats.mean = nums.reduce((s, n) => s + n, 0) / nums.length;
      }
    }
    return stats;
  });

  const seen = new Map<string, number>();
  const duplicates: CsvAnalysis['duplicates'] = [];
  const ragged: CsvAnalysis['ragged'] = [];
  rows.forEach((r, i) => {
    const row = i + offset;
    if (r.length !== header.length) ragged.push({ row, cells: r.length });
    const key = JSON.stringify(r);
    const first = seen.get(key);
    if (first !== undefined) duplicates.push({ row, firstSeen: first });
    else seen.set(key, row);
  });

  return { delimiter, header, rowCount: rows.length, columns, duplicates, ragged, rows, firstRow: offset };
}

export const isMixed = (c: ColumnStats) => Object.keys(c.types).length > 1;

/** CSV with the header plus every duplicate or ragged row, prefixed with its row number. */
export function problemRowsCsv(a: CsvAnalysis): string {
  const wanted = new Set([...a.duplicates.map((d) => d.row), ...a.ragged.map((r) => r.row)]);
  const rows = [...wanted].sort((x, y) => x - y).map((n) => ['' + n, ...a.rows[n - a.firstRow]]);
  return jsonToCsv([['row', ...a.header], ...rows], a.delimiter);
}
