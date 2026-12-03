import { useMemo } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { CopyButton } from '../../components/CopyButton';
import { buildUrl, parseUrl, type UrlParts } from '../../lib/url-tools';
import { useI18n } from '../../i18n';
import { useToolState } from '../../hooks/useToolState';

const SAMPLE = 'https://api.example.com:8443/v1/orders?status=paid&from=2026-01-01&tag=gift&tag=express&q=caf%C3%A9%20au%20lait#results';

export default function UrlParserTool() {
  const { t, tr } = useI18n();
  const [url, setUrl] = useToolState('url', SAMPLE);

  const parsed = useMemo(() => {
    try {
      return { value: parseUrl(url), error: '' };
    } catch (e) {
      return { value: null, error: e instanceof Error ? e.message : String(e) };
    }
  }, [url]);

  const update = (parts: UrlParts, params: Array<[string, string]>) => setUrl(buildUrl(parts, params));

  if (!parsed.value) {
    return (
      <div className="space-y-3">
        <label htmlFor="url-input" className="jk-label block">URL</label>
        <input id="url-input" value={url} onChange={(e) => setUrl(e.target.value)} className="jk-input w-full font-mono" />
        {url.trim() && <p className="font-mono text-xs text-[var(--danger)]" role="alert">{t.common.invalid}: {parsed.error}</p>}
      </div>
    );
  }

  const { parts, params, assumedScheme } = parsed.value;
  const fields: Array<[keyof UrlParts, string]> = [
    ['protocol', tr('Scheme')],
    ['hostname', tr('Host')],
    ['port', tr('Port')],
    ['pathname', tr('Path')],
    ['hash', tr('Fragment (#)')],
    ['username', tr('Username')],
    ['password', tr('Password')],
  ];

  return (
    <div className="space-y-5">
      <div>
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <label htmlFor="url-input" className="jk-label">URL</label>
          <CopyButton text={url} className="px-2.5 py-1 text-xs" />
        </div>
        <textarea id="url-input" rows={3} value={url} onChange={(e) => setUrl(e.target.value)} className="jk-textarea font-mono text-xs" spellCheck={false} />
        {assumedScheme && <p className="mt-1 text-xs text-[var(--ink-3)]">{tr('No scheme given, so https:// is assumed.')}</p>}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4" data-testid="url-parts">
        {fields.map(([key, label]) => (
          <div key={key}>
            <label htmlFor={`url-${key}`} className="jk-label mb-1 block">{label}</label>
            <input
              id={`url-${key}`}
              value={parts[key]}
              onChange={(e) => update({ ...parts, [key]: e.target.value }, params)}
              className="jk-input w-full font-mono text-xs"
            />
          </div>
        ))}
      </div>

      <section>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="font-black">{tr('Query parameters ({count})', { count: params.length })}</h2>
          <button type="button" className="jk-btn text-xs" onClick={() => update(parts, [...params, ['key', 'value']])}>
            <Plus className="size-4" />
            <span>{tr('Add parameter')}</span>
          </button>
        </div>
        <div className="space-y-2" data-testid="url-params">
          {params.map(([k, v], i) => (
            <div key={i} className="flex gap-2">
              <input
                aria-label={tr('Name')}
                value={k}
                onChange={(e) => update(parts, params.map((p, j) => (j === i ? [e.target.value, p[1]] : p)))}
                className="jk-input w-40 font-mono text-xs font-bold"
              />
              <input
                aria-label={tr('Value')}
                value={v}
                onChange={(e) => update(parts, params.map((p, j) => (j === i ? [p[0], e.target.value] : p)))}
                className="jk-input min-w-0 flex-1 font-mono text-xs"
              />
              <button type="button" aria-label={t.common.remove} className="jk-btn size-9 p-0" onClick={() => update(parts, params.filter((_, j) => j !== i))}>
                <Trash2 className="size-4" />
              </button>
            </div>
          ))}
        </div>
        <p className="mt-2 text-xs text-[var(--ink-3)]">{tr('Values are shown decoded; the URL is re-encoded as you edit.')}</p>
      </section>
    </div>
  );
}
