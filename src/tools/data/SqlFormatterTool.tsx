import { useMemo } from 'react';
import type { SqlLanguage } from 'sql-formatter';
import { CopyButton } from '../../components/CopyButton';
import { SQL_DIALECTS, formatSql, minifySql, type KeywordCase } from '../../lib/sql';
import { useI18n } from '../../i18n';
import { useToolOutput, useToolState } from '../../hooks/useToolState';

const SAMPLE = `select o.id, c.name, sum(i.qty * i.price) as total from orders o join customers c on c.id = o.customer_id left join order_items i on i.order_id = o.id where o.status in ('paid','shipped') and o.created_at >= '2026-01-01' group by o.id, c.name having sum(i.qty * i.price) > 100 order by total desc limit 20;`;

export default function SqlFormatterTool() {
  const { t, tr } = useI18n();
  const [input, setInput] = useToolState('input', SAMPLE);
  const [dialect, setDialect] = useToolState<SqlLanguage>('dialect', 'postgresql');
  const [keywordCase, setKeywordCase] = useToolState<KeywordCase>('keywordCase', 'upper');
  const [indent, setIndent] = useToolState('indent', 2);
  const [minify, setMinify] = useToolState('minify', false);

  const result = useMemo(() => {
    try {
      return { output: minify ? minifySql(input) : formatSql(input, { dialect, keywordCase, indent }), error: '' };
    } catch (e) {
      return { output: '', error: e instanceof Error ? e.message : String(e) };
    }
  }, [input, dialect, keywordCase, indent, minify]);
  useToolOutput('sql', result.output);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end gap-4">
        <div>
          <label htmlFor="sql-dialect" className="jk-label mb-1.5 block">{tr('Dialect')}</label>
          <select id="sql-dialect" value={dialect} onChange={(e) => setDialect(e.target.value as SqlLanguage)} className="jk-select">
            {SQL_DIALECTS.map(([id, name]) => (
              <option key={id} value={id}>{name}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="sql-case" className="jk-label mb-1.5 block">{tr('Keywords')}</label>
          <select id="sql-case" value={keywordCase} onChange={(e) => setKeywordCase(e.target.value as KeywordCase)} className="jk-select">
            <option value="upper">{tr('UPPERCASE')}</option>
            <option value="lower">{tr('lowercase')}</option>
            <option value="preserve">{tr('Keep as typed')}</option>
          </select>
        </div>
        <div>
          <label htmlFor="sql-indent" className="jk-label mb-1.5 block">{tr('Indent')}</label>
          <select id="sql-indent" value={indent} onChange={(e) => setIndent(Number(e.target.value))} className="jk-select">
            <option value={2}>2 {tr('spaces')}</option>
            <option value={4}>4 {tr('spaces')}</option>
          </select>
        </div>
        <label className="inline-flex cursor-pointer items-center gap-1.5 pb-2 text-xs font-bold">
          <input type="checkbox" checked={minify} onChange={(e) => setMinify(e.target.checked)} />
          <span>{tr('One line (minify)')}</span>
        </label>
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <div>
          <label htmlFor="sql-input" className="jk-label mb-1.5 block">SQL</label>
          <textarea id="sql-input" rows={18} value={input} onChange={(e) => setInput(e.target.value)} className="jk-textarea font-mono text-xs" spellCheck={false} />
        </div>
        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <span className="jk-label">{t.common.output}</span>
            <CopyButton text={result.output} className="px-2.5 py-1 text-xs" />
          </div>
          <textarea readOnly rows={18} value={result.output} data-testid="sql-output" className="jk-textarea font-mono text-xs" />
          {result.error && <p className="mt-2 font-mono text-xs text-[var(--danger)]" role="alert">{t.common.error}: {result.error}</p>}
        </div>
      </div>
    </div>
  );
}
