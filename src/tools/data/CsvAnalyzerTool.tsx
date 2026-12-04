import { useMemo } from 'react';
import { Download } from 'lucide-react';
import { FileDropZone } from '../../components/FileDropZone';
import { analyzeCsv, isMixed, problemRowsCsv, type ValueType } from '../../lib/csv-stats';
import { downloadText } from '../../lib/format';
import { useI18n } from '../../i18n';
import { useLocalInput, useToolState } from '../../hooks/useToolState';

const SAMPLE = `id;name;email;age;country;signup
1;Ana Silva;ana@example.com;34;PT;2026-01-15
2;Lukas Weber;lukas@example.com;29;DE;2026-02-01
3;Léa Martin;lea.martin(at)example.com;;FR;2026-03-10
1;Ana Silva;ana@example.com;34;PT;2026-01-15
4;Mateo López;mateo@example.com;forty;ES
5;Emma Rossi;emma@example.com;41;IT;2026-04-22`;

const fmt = (n: number | undefined) => (n === undefined ? '-' : Number.isInteger(n) ? String(n) : n.toFixed(2));

export default function CsvAnalyzerTool() {
  const { t, tr } = useI18n();
  // CSV content can hold personal data, so only the options go into share links and history.
  const [text, setText] = useLocalInput('text', SAMPLE);
  const [delimiter, setDelimiter] = useToolState('delimiter', '');
  const [hasHeader, setHasHeader] = useToolState('hasHeader', true);

  const result = useMemo(() => {
    try {
      return { analysis: analyzeCsv(text, { delimiter, hasHeader }), error: '' };
    } catch (e) {
      return { analysis: null, error: e instanceof Error ? e.message : String(e) };
    }
  }, [text, delimiter, hasHeader]);

  const typeName: Record<ValueType, string> = {
    integer: tr('integer'),
    decimal: tr('decimal'),
    boolean: tr('true/false'),
    date: tr('date'),
    email: tr('email'),
    text: tr('text'),
  };
  const a = result.analysis;

  return (
    <div className="space-y-5">
      <div className="grid gap-4 lg:grid-cols-[1fr_260px]">
        <div>
          <label htmlFor="csv-text" className="jk-label mb-1.5 block">CSV</label>
          <textarea id="csv-text" rows={8} value={text} onChange={(e) => setText(e.target.value)} className="jk-textarea font-mono text-[11px]" spellCheck={false} />
        </div>
        <FileDropZone accept=".csv,.tsv,.txt,text/csv" onFiles={async (files) => files[0] && setText(await files[0].text())} hint={tr('Or drop a .csv or .tsv file')} />
      </div>
      <div className="flex flex-wrap items-end gap-4">
        <div>
          <label htmlFor="csv-delim" className="jk-label mb-1.5 block">{tr('Delimiter')}</label>
          <select id="csv-delim" value={delimiter} onChange={(e) => setDelimiter(e.target.value)} className="jk-select">
            <option value="">{tr('Detect automatically')}</option>
            <option value=",">{tr('Comma (,)')}</option>
            <option value=";">{tr('Semicolon (;)')}</option>
            <option value={'\t'}>{tr('Tab (\\t)')}</option>
            <option value="|">|</option>
          </select>
        </div>
        <label className="inline-flex cursor-pointer items-center gap-1.5 pb-2 text-xs font-bold">
          <input type="checkbox" checked={hasHeader} onChange={(e) => setHasHeader(e.target.checked)} />
          <span>{tr('First row is header')}</span>
        </label>
      </div>

      {result.error && <p className="font-mono text-xs text-[var(--danger)]" role="alert">{t.common.error}: {result.error}</p>}
      {a && (
        <>
          <p className="text-sm" data-testid="csv-summary">
            {tr('{rows} rows · {columns} columns · delimiter "{delimiter}"', { rows: a.rowCount, columns: a.header.length, delimiter: a.delimiter === '\t' ? 'Tab' : a.delimiter })}
          </p>

          {(a.duplicates.length > 0 || a.ragged.length > 0) && (
            <section className="space-y-1 rounded-md border-2 border-[var(--warning)] bg-[var(--warning-soft)] p-3 text-xs" data-testid="csv-issues">
              {a.duplicates.map((d) => (
                <p key={`d${d.row}`}>{tr('Row {row} is a duplicate of row {first}', { row: d.row, first: d.firstSeen })}</p>
              ))}
              {a.ragged.map((r) => (
                <p key={`r${r.row}`}>{tr('Row {row} has {cells} cells instead of {expected}', { row: r.row, cells: r.cells, expected: a.header.length })}</p>
              ))}
              <button type="button" className="jk-btn mt-1 text-xs" onClick={() => downloadText(problemRowsCsv(a), 'problem-rows.csv', 'text/csv;charset=utf-8')}>
                <Download className="size-4" />
                <span>{tr('Download problem rows')}</span>
              </button>
            </section>
          )}

          <div className="jk-card-flat overflow-x-auto">
            <table className="w-full min-w-[720px] text-xs" data-testid="csv-columns">
              <thead>
                <tr>
                  {[tr('Column'), tr('Type'), tr('Empty'), tr('Distinct'), 'Min', 'Max', tr('Mean'), tr('Examples')].map((h) => (
                    <th key={h} className="jk-label px-2 py-2 text-start">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {a.columns.map((c) => (
                  <tr key={c.name} className="border-t border-[var(--line-soft)]">
                    <td className="px-2 py-1.5 font-mono font-bold">{c.name}</td>
                    <td className="px-2 py-1.5">
                      {typeName[c.type]}
                      {isMixed(c) && (
                        <span className="ms-1 text-[var(--warning)]" title={Object.entries(c.types).map(([k, v]) => `${typeName[k as ValueType]}: ${v}`).join(', ')}>
                          ⚠ {tr('mixed')}
                        </span>
                      )}
                    </td>
                    <td className={`px-2 py-1.5 font-mono ${c.empty ? 'text-[var(--warning)]' : ''}`}>{c.empty}</td>
                    <td className="px-2 py-1.5 font-mono">{c.distinct}</td>
                    <td className="px-2 py-1.5 font-mono">{fmt(c.min)}</td>
                    <td className="px-2 py-1.5 font-mono">{fmt(c.max)}</td>
                    <td className="px-2 py-1.5 font-mono">{fmt(c.mean)}</td>
                    <td className="max-w-[220px] truncate px-2 py-1.5 font-mono text-[var(--ink-2)]">{c.samples.join(' · ')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
