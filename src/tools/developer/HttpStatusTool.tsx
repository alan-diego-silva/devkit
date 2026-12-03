import { useMemo } from 'react';
import { findStatuses } from '../../lib/http-status';
import { useI18n } from '../../i18n';
import { useToolState } from '../../hooks/useToolState';

/** 0 means every class. */
const CLASSES: Array<[number, string]> = [
  [0, ''],
  [1, '1xx'],
  [2, '2xx'],
  [3, '3xx'],
  [4, '4xx'],
  [5, '5xx'],
];

const COLOR: Record<number, string> = {
  1: 'var(--ink-3)',
  2: 'var(--success)',
  3: 'var(--accent)',
  4: 'var(--warning)',
  5: 'var(--danger)',
};

export default function HttpStatusTool() {
  const { tr } = useI18n();
  const [query, setQuery] = useToolState('query', '');
  const [klass, setKlass] = useToolState('class', 0);

  const results = useMemo(() => findStatuses(query, klass || null, tr), [query, klass, tr]);
  const classNames: Record<number, string> = {
    1: tr('Informational'),
    2: tr('Success'),
    3: tr('Redirection'),
    4: tr('Client error'),
    5: tr('Server error'),
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-56 flex-1">
          <label htmlFor="http-q" className="jk-label mb-1.5 block">{tr('Search by code, name or meaning')}</label>
          <input id="http-q" value={query} onChange={(e) => setQuery(e.target.value)} className="jk-input w-full" placeholder="404, timeout, rate limit…" />
        </div>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label={tr('Class')}>
          {CLASSES.map(([k, label]) => (
            <button
              key={label || 'all'}
              type="button"
              aria-pressed={klass === k}
              onClick={() => setKlass(k)}
              className={`jk-btn px-2.5 py-1 text-xs ${klass === k ? 'jk-btn-primary' : ''}`}
            >
              {label || tr('All')}
            </button>
          ))}
        </div>
      </div>

      <ul className="divide-y-2 divide-[var(--line-soft)]" data-testid="http-results">
        {results.map((s) => {
          const k = Math.floor(s.code / 100);
          return (
            <li key={s.code} className="flex gap-4 py-2.5">
              <span className="w-14 shrink-0 font-mono text-xl font-black" style={{ color: COLOR[k] }}>{s.code}</span>
              <div className="min-w-0">
                <div className="font-bold">
                  {s.name} <span className="text-xs font-normal text-[var(--ink-3)]">· {classNames[k]}</span>
                </div>
                <p className="text-sm text-[var(--ink-2)]">{tr(s.info)}</p>
              </div>
            </li>
          );
        })}
        {!results.length && <li className="py-3 text-sm text-[var(--ink-3)]">{tr('No status code matches.')}</li>}
      </ul>
    </div>
  );
}
