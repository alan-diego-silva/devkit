import { useMemo } from 'react';
import { CopyButton } from '../../components/CopyButton';
import { toTypeScript, toZod } from '../../lib/json-to-types';
import { useI18n } from '../../i18n';
import { useToolState } from '../../hooks/useToolState';

const SAMPLE = `{
  "id": 42,
  "name": "Ana Silva",
  "email": "ana@example.com",
  "roles": ["admin", "qa"],
  "address": { "city": "Lisbon", "zip": "1100-148" },
  "orders": [
    { "id": 1, "total": 19.9, "coupon": null },
    { "id": 2, "total": 7.5, "coupon": "WELCOME", "note": "gift" }
  ]
}`;

type Target = 'typescript' | 'zod';

export default function JsonToTypesTool() {
  const { t, tr } = useI18n();
  const [input, setInput] = useToolState('input', SAMPLE);
  const [target, setTarget] = useToolState<Target>('target', 'typescript');
  const [rootName, setRootName] = useToolState('rootName', 'User');

  const result = useMemo(() => {
    if (!input.trim()) return { output: '', error: '' };
    try {
      const value: unknown = JSON.parse(input);
      const opts = { rootName: rootName.trim() || 'Root' };
      return { output: target === 'zod' ? toZod(value, opts) : toTypeScript(value, opts), error: '' };
    } catch (e) {
      return { output: '', error: e instanceof Error ? e.message : String(e) };
    }
  }, [input, target, rootName]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end gap-4">
        <div>
          <label htmlFor="jt-target" className="jk-label mb-1.5 block">{tr('Generate')}</label>
          <select id="jt-target" value={target} onChange={(e) => setTarget(e.target.value as Target)} className="jk-select">
            <option value="typescript">{tr('TypeScript interfaces')}</option>
            <option value="zod">{tr('Zod schema')}</option>
          </select>
        </div>
        <div>
          <label htmlFor="jt-root" className="jk-label mb-1.5 block">{tr('Root type name')}</label>
          <input id="jt-root" value={rootName} onChange={(e) => setRootName(e.target.value)} className="jk-input w-48 font-mono" />
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <div>
          <label htmlFor="jt-input" className="jk-label mb-1.5 block">JSON</label>
          <textarea
            id="jt-input"
            rows={20}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            className="jk-textarea font-mono text-xs"
            spellCheck={false}
          />
          {result.error && (
            <p className="mt-2 font-mono text-xs text-[var(--danger)]" role="alert">
              {t.common.invalid}: {result.error}
            </p>
          )}
        </div>
        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <span className="jk-label">{t.common.output}</span>
            <CopyButton text={result.output} className="px-2.5 py-1 text-xs" />
          </div>
          <textarea readOnly rows={20} value={result.output} data-testid="types-output" className="jk-textarea font-mono text-xs" />
          <p className="mt-2 text-xs text-[var(--ink-3)]">
            {tr('Types are inferred from this sample only. Check optional and nullable fields against your API documentation.')}
          </p>
        </div>
      </div>
    </div>
  );
}
