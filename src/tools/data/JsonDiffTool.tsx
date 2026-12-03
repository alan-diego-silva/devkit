import { useMemo } from 'react';
import { diffJson, summarizeChanges, type Change } from '../../lib/json-diff';
import { useI18n } from '../../i18n';
import { useToolState } from '../../hooks/useToolState';

const LEFT = `{
  "id": 42,
  "name": "Ana Silva",
  "roles": ["qa", "dev"],
  "address": { "city": "Lisbon", "zip": "1100-148" },
  "active": true
}`;

const RIGHT = `{
  "active": true,
  "name": "Ana Silva",
  "id": 42,
  "roles": ["qa"],
  "address": { "zip": "1100-148", "city": "Porto" },
  "plan": "pro"
}`;

const short = (v: unknown) => {
  const s = JSON.stringify(v);
  return s.length > 80 ? `${s.slice(0, 79)}…` : s;
};

export default function JsonDiffTool() {
  const { t, tr } = useI18n();
  const [left, setLeft] = useToolState('left', LEFT);
  const [right, setRight] = useToolState('right', RIGHT);
  const [ignoreArrayOrder, setIgnoreArrayOrder] = useToolState('ignoreArrayOrder', false);

  const result = useMemo(() => {
    let a: unknown;
    let b: unknown;
    try {
      a = JSON.parse(left);
    } catch (e) {
      return { error: `${tr('Original')}: ${e instanceof Error ? e.message : String(e)}`, changes: [] as Change[] };
    }
    try {
      b = JSON.parse(right);
    } catch (e) {
      return { error: `${tr('Modified')}: ${e instanceof Error ? e.message : String(e)}`, changes: [] as Change[] };
    }
    return { error: '', changes: diffJson(a, b, { ignoreArrayOrder }) };
  }, [left, right, ignoreArrayOrder, tr]);

  const counts = summarizeChanges(result.changes);
  const style: Record<Change['type'], string> = {
    added: 'text-[var(--success)]',
    removed: 'text-[var(--danger)]',
    changed: 'text-[var(--warning)]',
  };
  const label: Record<Change['type'], string> = { added: tr('added'), removed: tr('removed'), changed: tr('changed') };

  return (
    <div className="space-y-5">
      <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-bold">
        <input type="checkbox" checked={ignoreArrayOrder} onChange={(e) => setIgnoreArrayOrder(e.target.checked)} />
        <span>{tr('Ignore array order')}</span>
      </label>
      <div className="grid gap-5 lg:grid-cols-2">
        <div>
          <label htmlFor="jd-left" className="jk-label mb-1.5 block">{tr('Original')}</label>
          <textarea id="jd-left" rows={14} value={left} onChange={(e) => setLeft(e.target.value)} className="jk-textarea font-mono text-xs" spellCheck={false} />
        </div>
        <div>
          <label htmlFor="jd-right" className="jk-label mb-1.5 block">{tr('Modified')}</label>
          <textarea id="jd-right" rows={14} value={right} onChange={(e) => setRight(e.target.value)} className="jk-textarea font-mono text-xs" spellCheck={false} />
        </div>
      </div>

      <section className="jk-card-flat p-4" data-testid="json-diff-result">
        {result.error ? (
          <p className="font-mono text-xs text-[var(--danger)]" role="alert">{t.common.error}: {result.error}</p>
        ) : result.changes.length === 0 ? (
          <p className="font-bold text-[var(--success)]">✓ {tr('Equivalent JSON (key order ignored)')}</p>
        ) : (
          <>
            <p className="mb-3 text-sm font-bold">
              <span className={style.added}>+{counts.added} {label.added}</span> ·{' '}
              <span className={style.removed}>−{counts.removed} {label.removed}</span> ·{' '}
              <span className={style.changed}>~{counts.changed} {label.changed}</span>
            </p>
            <ul className="space-y-1 font-mono text-xs">
              {result.changes.map((c, i) => (
                <li key={i} className="flex flex-wrap gap-x-3">
                  <span className={`w-20 shrink-0 font-black uppercase ${style[c.type]}`}>{label[c.type]}</span>
                  <span className="font-bold">{c.path}</span>
                  {c.type === 'changed' && (
                    <span>
                      {short(c.before)} → {short(c.after)}
                    </span>
                  )}
                  {c.type === 'added' && <span>{short(c.after)}</span>}
                  {c.type === 'removed' && <span className="line-through opacity-70">{short(c.before)}</span>}
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
    </div>
  );
}
