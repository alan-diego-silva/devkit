import { useMemo } from 'react';
import { CopyButton } from '../../components/CopyButton';
import { downloadText } from '../../lib/format';
import { FIELD_TYPES, generateRows, parseSchema, rowsToCsv, rowsToSql } from '../../lib/mock-data';
import { useI18n } from '../../i18n';
import { useToolOutput, useToolState } from '../../hooks/useToolState';

const SAMPLE_SCHEMA = `id: id
name: fullName
email: email
age: int(18, 80)
plan: enum(free, pro, team)
active: boolean
signup: date(2023, 2026)
city: city`;

type Format = 'json' | 'csv' | 'sql';
const MAX_ROWS = 10000;

export default function MockDataTool() {
  const { t, tr, trn } = useI18n();
  const [schema, setSchema] = useToolState('schema', SAMPLE_SCHEMA);
  const [count, setCount] = useToolState('count', 10);
  const [seed, setSeed] = useToolState('seed', 42);
  const [format, setFormat] = useToolState<Format>('format', 'json');
  const [table, setTable] = useToolState('table', 'users');

  const { fields, errors } = useMemo(() => parseSchema(schema), [schema]);
  const rows = useMemo(
    () => generateRows(fields, Math.min(Math.max(count, 0), MAX_ROWS), seed),
    [fields, count, seed],
  );

  const output = useMemo(() => {
    if (!fields.length) return '';
    if (format === 'csv') return rowsToCsv(rows, fields);
    if (format === 'sql') return rowsToSql(rows, fields, table);
    return JSON.stringify(rows, null, 2);
  }, [rows, fields, format, table]);
  useToolOutput(format, output);

  const ext = format === 'sql' ? 'sql' : format;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end gap-4">
        <div>
          <label htmlFor="md-count" className="jk-label mb-1.5 block">{tr('Rows')}</label>
          <input
            id="md-count"
            type="number"
            min={1}
            max={MAX_ROWS}
            value={count}
            onChange={(e) => setCount(Number(e.target.value) || 0)}
            className="jk-input w-28"
          />
        </div>
        <div>
          <label htmlFor="md-seed" className="jk-label mb-1.5 block">{tr('Seed')}</label>
          <div className="flex gap-2">
            <input
              id="md-seed"
              type="number"
              value={seed}
              onChange={(e) => setSeed(Number(e.target.value) || 0)}
              className="jk-input w-28"
            />
            <button type="button" className="jk-btn text-xs" onClick={() => setSeed(Math.floor(Math.random() * 1_000_000))}>
              {tr('Regenerate')}
            </button>
          </div>
        </div>
        <div>
          <label htmlFor="md-format" className="jk-label mb-1.5 block">{tr('Format')}</label>
          <select id="md-format" value={format} onChange={(e) => setFormat(e.target.value as Format)} className="jk-select">
            <option value="json">JSON</option>
            <option value="csv">CSV</option>
            <option value="sql">SQL INSERT</option>
          </select>
        </div>
        {format === 'sql' && (
          <div>
            <label htmlFor="md-table" className="jk-label mb-1.5 block">{tr('Table name')}</label>
            <input id="md-table" value={table} onChange={(e) => setTable(e.target.value)} className="jk-input w-40 font-mono" />
          </div>
        )}
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <div>
          <label htmlFor="md-schema" className="jk-label mb-1.5 block">{tr('Schema (one field per line)')}</label>
          <textarea
            id="md-schema"
            rows={14}
            value={schema}
            onChange={(e) => setSchema(e.target.value)}
            className="jk-textarea font-mono"
            spellCheck={false}
          />
          {errors.length > 0 && (
            <ul className="mt-2 space-y-1 font-mono text-xs text-[var(--danger)]" data-testid="schema-errors">
              {errors.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          )}
          <p className="mt-2 text-xs text-[var(--ink-3)]">
            {tr('Types')}: <span className="font-mono">{FIELD_TYPES.join(', ')}</span>
          </p>
          <p className="mt-1 text-xs text-[var(--ink-3)]">
            {tr('Arguments')}: <span className="font-mono">int(18, 99) · float(0, 5) · date(2020, 2026) · enum(a, b, c)</span>
          </p>
        </div>

        <div>
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
            <span className="jk-label">
              {t.common.output} · {trn('{count} row', '{count} rows', rows.length)}
            </span>
            <div className="flex gap-2">
              <CopyButton text={output} className="px-2.5 py-1 text-xs" />
              <button
                type="button"
                className="jk-btn px-2.5 py-1 text-xs"
                disabled={!output}
                onClick={() => downloadText(output, `test-data.${ext}`)}
              >
                {t.common.download}
              </button>
            </div>
          </div>
          <textarea readOnly rows={20} value={output} data-testid="mock-output" className="jk-textarea font-mono text-xs" />
        </div>
      </div>
    </div>
  );
}
