import { useMemo, useState } from 'react';
import { FileDropZone } from '../../components/FileDropZone';
import { LEVELS, filterLog, parseLog, summarizeLog, type Level } from '../../lib/logs';
import { useI18n } from '../../i18n';
import { useToolState } from '../../hooks/useToolState';

const SAMPLE = `2026-12-01T09:59:58.120Z INFO  [api] Server listening on port 8080
2026-12-01T10:00:01.004Z INFO  [api] GET /orders 200 42ms
2026-12-01T10:00:02.517Z WARN  [db] Slow query took 1800 ms: SELECT * FROM orders WHERE status = 'open'
2026-12-01T10:00:03.330Z ERROR [payments] Payment failed for order 1042: card_declined
2026-12-01T10:00:03.331Z ERROR [api] Unhandled exception in POST /checkout
    at CheckoutService.pay (checkout.ts:88:13)
    at async Router.handle (router.ts:41:5)
{"level":50,"time":1764583205000,"msg":"Payment failed for order 1043: card_declined"}
level=info time=2026-12-01T10:00:06Z msg="user logged in" user=ana
2026-12-01T10:00:09.902Z DEBUG [cache] Miss for key home:pt
2026-12-01T10:00:12.000Z FATAL [worker] Out of memory, shutting down`;

const MAX_SHOWN = 2000;

const LEVEL_STYLE: Record<Level, string> = {
  fatal: 'bg-[var(--danger)] text-white',
  error: 'text-[var(--danger)]',
  warn: 'text-[var(--warning)]',
  info: 'text-[var(--accent)]',
  debug: 'text-[var(--ink-3)]',
  trace: 'text-[var(--ink-3)]',
  unknown: 'text-[var(--ink-3)]',
};

export default function LogViewerTool() {
  const { t, tr } = useI18n();
  // The log itself may contain secrets, so it is never put into share links or history.
  const [text, setText] = useState(SAMPLE);
  const [hidden, setHidden] = useToolState<string[]>('hiddenLevels', []);
  const [query, setQuery] = useToolState('query', '');
  const [regex, setRegex] = useToolState('regex', false);
  const [open, setOpen] = useState<number | null>(null);

  const parsed = useMemo(() => parseLog(text), [text]);
  const summary = useMemo(() => summarizeLog(parsed.entries), [parsed]);
  const filtered = useMemo(() => {
    try {
      const levels = new Set(LEVELS.filter((l) => !hidden.includes(l)));
      return { entries: filterLog(parsed.entries, levels, query, regex), error: '' };
    } catch (e) {
      return { entries: [], error: e instanceof Error ? e.message : String(e) };
    }
  }, [parsed, hidden, query, regex]);

  const toggleLevel = (l: Level) => setHidden(hidden.includes(l) ? hidden.filter((h) => h !== l) : [...hidden, l]);

  return (
    <div className="space-y-5">
      <div className="grid gap-4 lg:grid-cols-[1fr_260px]">
        <div>
          <label htmlFor="log-text" className="jk-label mb-1.5 block">{tr('Log')}</label>
          <textarea id="log-text" rows={8} value={text} onChange={(e) => setText(e.target.value)} className="jk-textarea font-mono text-[11px]" spellCheck={false} />
        </div>
        <FileDropZone accept=".log,.txt,.json,.jsonl,.ndjson,text/plain" onFiles={async (files) => files[0] && setText(await files[0].text())} hint={tr('Or drop a .log, .txt or .jsonl file')} />
      </div>
      {parsed.truncated && <p className="text-xs text-[var(--warning)]">{tr('Only the first 500,000 lines were read.')}</p>}

      <div className="flex flex-wrap gap-1.5" role="group" aria-label={tr('Levels')} data-testid="level-filters">
        {LEVELS.filter((l) => summary.counts[l] > 0).map((l) => (
          <button
            key={l}
            type="button"
            aria-pressed={!hidden.includes(l)}
            onClick={() => toggleLevel(l)}
            className={`jk-btn px-2.5 py-1 font-mono text-xs uppercase ${hidden.includes(l) ? 'opacity-40' : ''}`}
          >
            {l} · {summary.counts[l]}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-64 flex-1">
          <label htmlFor="log-q" className="jk-label mb-1.5 block">{tr('Search')}</label>
          <input id="log-q" value={query} onChange={(e) => setQuery(e.target.value)} className="jk-input w-full font-mono" />
        </div>
        <label className="inline-flex cursor-pointer items-center gap-1.5 pb-2 text-xs font-bold">
          <input type="checkbox" checked={regex} onChange={(e) => setRegex(e.target.checked)} />
          <span>{tr('Regular expression')}</span>
        </label>
      </div>
      {filtered.error && <p className="font-mono text-xs text-[var(--danger)]" role="alert">{t.common.error}: {filtered.error}</p>}

      {summary.topErrors.length > 0 && (
        <section data-testid="top-errors">
          <h2 className="mb-1.5 font-black">{tr('Most frequent errors')}</h2>
          <ul className="space-y-1 text-xs">
            {summary.topErrors.map((g) => (
              <li key={g.shape} className="flex gap-3">
                <span className="w-10 shrink-0 text-end font-mono font-black text-[var(--danger)]">{g.count}×</span>
                <button type="button" className="min-w-0 text-start font-mono break-all hover:underline" onClick={() => setQuery(g.example.message)}>
                  {g.shape}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <p className="mb-1.5 text-xs text-[var(--ink-3)]" data-testid="log-count">
          {tr('Showing {shown} of {total} entries', { shown: Math.min(filtered.entries.length, MAX_SHOWN), total: parsed.entries.length })}
          {summary.first && summary.last && ` · ${summary.first} → ${summary.last}`}
        </p>
        <div className="jk-card-flat max-h-[520px] overflow-auto font-mono text-[11px]" data-testid="log-entries">
          {filtered.entries.slice(0, MAX_SHOWN).map((e) => {
            const multi = e.raw.includes('\n');
            return (
              <div key={e.line} className="border-b border-[var(--line-soft)] px-2 py-1">
                <button type="button" disabled={!multi} onClick={() => setOpen(open === e.line ? null : e.line)} className="flex w-full gap-2 text-start">
                  <span className="w-10 shrink-0 text-end text-[var(--ink-3)]">{e.line}</span>
                  <span className={`w-14 shrink-0 rounded px-1 text-center font-bold uppercase ${LEVEL_STYLE[e.level]}`}>{e.level === 'unknown' ? '-' : e.level}</span>
                  <span className="min-w-0 flex-1 break-all">
                    {e.message}
                    {multi && <span className="text-[var(--ink-3)]"> ▸</span>}
                  </span>
                </button>
                {open === e.line && <pre className="mt-1 ms-12 whitespace-pre-wrap text-[var(--ink-2)]">{e.raw}</pre>}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
