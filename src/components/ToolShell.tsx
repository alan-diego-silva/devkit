import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Check, History, Link2, Star, Trash2 } from 'lucide-react';
import { CATEGORIES } from '../tools/registry';
import { useI18n } from '../i18n';
import { ToolStateProvider } from '../hooks/useToolState';
import { useToolHistory } from '../hooks/useToolHistory';
import { copyToClipboard } from '../lib/format';
import {
  MAX_SHARE_URL_LENGTH,
  decodeShareHash,
  encodeShareHash,
  summarizeValues,
  type ToolValues,
} from '../lib/share-state';
import type { ToolDefinition } from '../types/tool';

interface ToolShellProps {
  tool: ToolDefinition;
  isFavorite: boolean;
  onToggleFavorite: () => void;
  onBackHome: () => void;
}

const HISTORY_DEBOUNCE_MS = 1500;

/** Read a share link once, then drop the fragment so later edits don't leave a stale link in the address bar. */
function takeSharedValues(): ToolValues {
  const values = decodeShareHash(window.location.hash);
  if (values) window.history.replaceState(null, '', window.location.pathname + window.location.search);
  return values ?? {};
}

export function ToolShell({ tool, isFavorite, onToggleFavorite, onBackHome }: ToolShellProps) {
  const { t, locale } = useI18n();
  const Icon = tool.icon;
  const cat = CATEGORIES.find((c) => c.id === tool.category);
  const meta = t.tools[tool.id];
  const ToolComponent = tool.component;

  const history = useToolHistory(tool.id);
  const [initial, setInitial] = useState<ToolValues>(takeSharedValues);
  const [instance, setInstance] = useState(0);
  const [hasState, setHasState] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [shareStatus, setShareStatus] = useState<'idle' | 'copied' | 'too-long'>('idle');

  const valuesRef = useRef<ToolValues>({});
  const baselineRef = useRef<string | null>(null);
  const baselinePendingRef = useRef(false);
  const timerRef = useRef<number | undefined>(undefined);
  const recordHistory = history.record;

  const report = useCallback(
    (key: string, value: unknown) => {
      valuesRef.current = { ...valuesRef.current, [key]: value };
      setHasState(true);
      // All inputs report in the same commit when the tool mounts, so the first macrotask after the
      // first report sees the complete starting state.
      if (baselineRef.current === null && !baselinePendingRef.current) {
        baselinePendingRef.current = true;
        window.setTimeout(() => {
          baselineRef.current = JSON.stringify(valuesRef.current);
          baselinePendingRef.current = false;
        }, 0);
      }
      window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => {
        const snapshot = JSON.stringify(valuesRef.current);
        // Only keep inputs the user actually changed, not the defaults or a just-restored entry.
        if (baselineRef.current !== null && snapshot !== baselineRef.current) {
          recordHistory(valuesRef.current);
        }
      }, HISTORY_DEBOUNCE_MS);
    },
    [recordHistory],
  );

  useEffect(() => () => window.clearTimeout(timerRef.current), []);

  const providerValue = useMemo(() => ({ initial, report }), [initial, report]);

  const handleShare = async () => {
    const url = window.location.origin + window.location.pathname + encodeShareHash(valuesRef.current);
    if (url.length > MAX_SHARE_URL_LENGTH) {
      setShareStatus('too-long');
    } else {
      setShareStatus((await copyToClipboard(url)) ? 'copied' : 'idle');
    }
    window.setTimeout(() => setShareStatus('idle'), 2500);
  };

  const restore = (values: ToolValues) => {
    // Reset before the remount: the remounted tool reports its values before any effect here runs.
    window.clearTimeout(timerRef.current);
    valuesRef.current = {};
    baselineRef.current = null;
    setInitial(values);
    setInstance((n) => n + 1);
    setHistoryOpen(false);
  };

  const timeFormat = useMemo(
    () => new Intl.DateTimeFormat(locale, { dateStyle: 'short', timeStyle: 'short' }),
    [locale],
  );

  return (
    <div data-cat={tool.category} className="mx-auto w-full max-w-5xl space-y-5 px-4 py-6 sm:px-6 lg:px-8">
      <div className="jk-card p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <span
              className="flex size-12 shrink-0 items-center justify-center rounded-lg border-2 border-[var(--ink)] text-[#111] shadow-[var(--sh-sm)]"
              style={{ background: cat?.colorVar ?? 'var(--yellow)' }}
            >
              <Icon className="size-6" />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="jk-badge">{t.categories[tool.category].name}</span>
                <span className="font-mono text-[11px] font-bold text-[var(--ink-3)]">{t.nav.localBadge}</span>
              </div>
              <h1 className="mt-1.5 text-xl font-black tracking-tight sm:text-2xl">
                {meta?.title ?? tool.id}
              </h1>
              <p className="mt-1 text-sm text-[var(--ink-2)]">{meta?.description}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {hasState && (
              <>
                <button type="button" onClick={handleShare} className="jk-btn text-xs" data-testid="share-link">
                  {shareStatus === 'copied' ? (
                    <Check className="size-4 text-[var(--success)]" />
                  ) : (
                    <Link2 className="size-4" />
                  )}
                  <span>
                    {shareStatus === 'copied'
                      ? t.common.linkCopied
                      : shareStatus === 'too-long'
                        ? t.common.linkTooLong
                        : t.common.share}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setHistoryOpen((o) => !o)}
                  aria-expanded={historyOpen}
                  className="jk-btn text-xs"
                  data-testid="history-toggle"
                >
                  <History className="size-4" />
                  <span>
                    {t.common.history}
                    {history.entries.length > 0 && ` (${history.entries.length})`}
                  </span>
                </button>
              </>
            )}
            <button type="button" onClick={onToggleFavorite} className="jk-btn text-xs">
              <Star
                className={`size-4 ${isFavorite ? 'fill-[var(--yellow)] text-[var(--ink)]' : ''}`}
              />
              <span>{isFavorite ? t.common.removeFavorite : t.common.addFavorite}</span>
            </button>
            <button type="button" onClick={onBackHome} className="jk-btn text-xs">
              <ArrowLeft className="size-4" />
              <span>{t.common.backHome}</span>
            </button>
          </div>
        </div>

        {historyOpen && (
          <div className="mt-4 border-t-2 border-[var(--line-soft)] pt-4" data-testid="history-panel">
            {history.entries.length === 0 ? (
              <p className="text-sm text-[var(--ink-3)]">{t.common.emptyHistory}</p>
            ) : (
              <ul className="space-y-1.5">
                {history.entries.map((entry) => (
                  <li key={entry.at}>
                    <button
                      type="button"
                      onClick={() => restore(entry.values)}
                      className="flex w-full items-baseline gap-3 rounded-md border-2 border-transparent px-2 py-1.5 text-start hover:border-[var(--ink)] hover:bg-[var(--hover)]"
                    >
                      <span className="shrink-0 font-mono text-[11px] text-[var(--ink-3)]">
                        {timeFormat.format(entry.at)}
                      </span>
                      <span className="min-w-0 truncate font-mono text-xs">{summarizeValues(entry.values)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-[var(--ink-3)]">{t.common.historyNote}</span>
              {history.entries.length > 0 && (
                <button type="button" onClick={history.clear} className="jk-btn text-xs">
                  <Trash2 className="size-4" />
                  <span>{t.common.clearHistory}</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="jk-card p-5 sm:p-6">
        <Suspense
          fallback={
            <div className="py-12 text-center font-mono text-sm text-[var(--ink-3)]">
              {t.common.loadingTool}
            </div>
          }
        >
          <ToolStateProvider key={instance} value={providerValue}>
            <ToolComponent />
          </ToolStateProvider>
        </Suspense>
      </div>
    </div>
  );
}
