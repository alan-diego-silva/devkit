import { useMemo } from 'react';
import { CopyButton } from '../../components/CopyButton';
import { parseCurl, toAxios, toFetch, toPython } from '../../lib/curl';
import { useI18n } from '../../i18n';
import { useToolState } from '../../hooks/useToolState';

const SAMPLE = `curl 'https://api.example.com/v1/orders?status=open' \\
  -X POST \\
  -H 'Authorization: Bearer <token>' \\
  -H 'Content-Type: application/json' \\
  --data-raw '{"customerId": 42, "items": [{"sku": "PEN-01", "qty": 3}], "express": true}'`;

type Target = 'fetch' | 'axios' | 'python';

export default function CurlConverterTool() {
  const { t, tr } = useI18n();
  const [input, setInput] = useToolState('input', SAMPLE);
  const [target, setTarget] = useToolState<Target>('target', 'fetch');

  const result = useMemo(() => {
    if (!input.trim()) return { code: '', error: '', warnings: [] as string[] };
    try {
      const req = parseCurl(input);
      const code = target === 'python' ? toPython(req) : target === 'axios' ? toAxios(req) : toFetch(req);
      return { code, error: '', warnings: req.warnings };
    } catch (e) {
      return { code: '', error: e instanceof Error ? e.message : String(e), warnings: [] };
    }
  }, [input, target]);

  return (
    <div className="space-y-5">
      <div>
        <label htmlFor="cc-input" className="jk-label mb-1.5 block">{tr('curl command')}</label>
        <textarea
          id="cc-input"
          rows={7}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className="jk-textarea font-mono text-xs"
          spellCheck={false}
          placeholder="curl https://…"
        />
        <p className="mt-1.5 text-xs text-[var(--ink-3)]">
          {tr('Tip: in browser DevTools, right-click a request → Copy → Copy as cURL (bash).')}
        </p>
        {result.error && (
          <p className="mt-2 font-mono text-xs text-[var(--danger)]" role="alert">
            {t.common.error}: {result.error}
          </p>
        )}
        {result.warnings.length > 0 && (
          <ul className="mt-2 space-y-0.5 font-mono text-xs text-[var(--ink-3)]">
            {result.warnings.map((w) => (
              <li key={w}>⚠ {w}</li>
            ))}
          </ul>
        )}
      </div>

      <div>
        <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-2" role="tablist" aria-label={tr('Language')}>
            {(
              [
                ['fetch', 'JavaScript fetch'],
                ['axios', 'axios'],
                ['python', 'Python requests'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={target === id}
                onClick={() => setTarget(id)}
                className={`jk-btn px-2.5 py-1 text-xs ${target === id ? 'jk-btn-primary' : ''}`}
              >
                {label}
              </button>
            ))}
          </div>
          <CopyButton text={result.code} className="px-2.5 py-1 text-xs" />
        </div>
        <textarea readOnly rows={18} value={result.code} data-testid="curl-output" className="jk-textarea font-mono text-xs" />
      </div>
    </div>
  );
}
