import { useMemo, useState } from 'react';
import { CopyButton } from '../../components/CopyButton';
import { FileDropZone } from '../../components/FileDropZone';
import { formatBytes } from '../../lib/format';
import {
  entryToCurl,
  filterEntries,
  isFailed,
  parseHar,
  summarize,
  type HarEntry,
  type ResourceType,
  type StatusFilter,
} from '../../lib/har';
import { useI18n } from '../../i18n';
import { useToolOutput, useToolState } from '../../hooks/useToolState';

const MAX_ROWS = 2000;
const TYPES: Array<ResourceType | 'all'> = ['all', 'fetch', 'document', 'script', 'stylesheet', 'image', 'font', 'media', 'other'];
const STATUSES: StatusFilter[] = ['all', 'failed', '2xx', '3xx', '4xx', '5xx'];

function statusColor(e: HarEntry) {
  if (isFailed(e)) return 'text-[var(--danger)]';
  if (e.status >= 300) return 'text-[var(--warning)]';
  return 'text-[var(--success)]';
}

function HeaderList({ title, headers }: { title: string; headers: Array<[string, string]> }) {
  return (
    <div>
      <div className="jk-label mb-1">{title}</div>
      <div className="jk-card-flat max-h-56 overflow-auto p-2 font-mono text-[11px] leading-relaxed">
        {headers.length === 0 ? '-' : headers.map(([k, v], i) => (
          <div key={i} className="break-all">
            <span className="font-bold">{k}:</span> {v}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function HarViewerTool() {
  const { t, tr } = useI18n();
  const [entries, setEntries] = useState<HarEntry[]>([]);
  const [fileName, setFileName] = useState('');
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<number | null>(null);
  const [text, setText] = useToolState('filter', '');
  const [status, setStatus] = useToolState<StatusFilter>('status', 'all');
  const [type, setType] = useToolState<ResourceType | 'all'>('type', 'all');

  const load = async (files: File[]) => {
    const file = files[0];
    if (!file) return;
    try {
      setEntries(parseHar(await file.text()));
      setFileName(file.name);
      setError('');
      setSelected(null);
    } catch (e) {
      setEntries([]);
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  const visible = useMemo(() => filterEntries(entries, { text, status, type }), [entries, text, status, type]);
  const summary = useMemo(() => summarize(entries), [entries]);
  const current = selected === null ? undefined : entries[selected];
  useToolOutput('curl', current ? entryToCurl(current) : '');

  const statusLabel: Record<StatusFilter, string> = {
    all: tr('All statuses'),
    failed: tr('Failed (4xx, 5xx, blocked)'),
    '2xx': '2xx',
    '3xx': '3xx',
    '4xx': '4xx',
    '5xx': '5xx',
  };

  return (
    <div className="space-y-5">
      <FileDropZone accept=".har,application/json" onFiles={load} hint={tr('Drop a .har file exported from DevTools (Network tab → Export HAR)')} />
      <p className="text-xs text-[var(--ink-3)]">
        {tr('HAR files can contain cookies, tokens and personal data. This file is read only in your browser and is not saved or shared.')}
      </p>
      {error && (
        <p className="font-mono text-xs text-[var(--danger)]" role="alert">
          {t.common.error}: {error}
        </p>
      )}

      {entries.length > 0 && (
        <>
          <div className="grid gap-3 sm:grid-cols-4" data-testid="har-summary">
            {(
              [
                [tr('Requests'), String(summary.requests)],
                [tr('Failed'), String(summary.failed)],
                [tr('Transferred'), formatBytes(summary.bytes)],
                [tr('Duration'), `${(summary.durationMs / 1000).toFixed(2)} s`],
              ] as const
            ).map(([label, value]) => (
              <div key={label} className="jk-card-flat p-3">
                <div className="jk-label">{label}</div>
                <div className="mt-1 font-mono text-lg font-black">{value}</div>
              </div>
            ))}
          </div>
          {summary.slowest && (
            <p className="text-xs text-[var(--ink-2)]">
              {tr('Slowest')}: <span className="font-mono">{summary.slowest.method} {summary.slowest.path}</span> ·{' '}
              <span className="font-mono font-bold">{Math.round(summary.slowest.time)} ms</span> · {fileName}
            </p>
          )}

          <div className="flex flex-wrap items-end gap-3">
            <div className="min-w-56 flex-1">
              <label htmlFor="har-filter" className="jk-label mb-1.5 block">{tr('Filter by URL, method or status')}</label>
              <input id="har-filter" value={text} onChange={(e) => setText(e.target.value)} className="jk-input w-full font-mono" />
            </div>
            <div>
              <label htmlFor="har-status" className="jk-label mb-1.5 block">{tr('Status')}</label>
              <select id="har-status" value={status} onChange={(e) => setStatus(e.target.value as StatusFilter)} className="jk-select">
                {STATUSES.map((s) => (
                  <option key={s} value={s}>{statusLabel[s]}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="har-type" className="jk-label mb-1.5 block">{tr('Type')}</label>
              <select id="har-type" value={type} onChange={(e) => setType(e.target.value as ResourceType | 'all')} className="jk-select">
                {TYPES.map((ty) => (
                  <option key={ty} value={ty}>{ty === 'all' ? tr('All types') : ty === 'fetch' ? 'Fetch/XHR' : ty}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="jk-card-flat max-h-[480px] overflow-auto">
            <table className="w-full min-w-[640px] text-xs" data-testid="har-table">
              <thead className="sticky top-0 bg-[var(--surface)]">
                <tr>
                  {[tr('Status'), tr('Method'), 'URL', tr('Type'), tr('Size'), tr('Time')].map((h) => (
                    <th key={h} className="jk-label px-2 py-2 text-start">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {visible.slice(0, MAX_ROWS).map((e) => (
                  <tr
                    key={e.index}
                    onClick={() => setSelected(e.index === selected ? null : e.index)}
                    aria-selected={e.index === selected}
                    className={`cursor-pointer border-t border-[var(--line-soft)] hover:bg-[var(--hover)] ${e.index === selected ? 'bg-[var(--hover)]' : ''}`}
                  >
                    <td className={`px-2 py-1.5 font-mono font-bold ${statusColor(e)}`}>{e.status || tr('blocked')}</td>
                    <td className="px-2 py-1.5 font-mono">{e.method}</td>
                    <td className="max-w-[380px] truncate px-2 py-1.5 font-mono" title={e.url}>
                      <span className="text-[var(--ink-3)]">{e.host}</span>
                      {e.path}
                    </td>
                    <td className="px-2 py-1.5">{e.type}</td>
                    <td className="px-2 py-1.5 font-mono">{formatBytes(e.size)}</td>
                    <td className="px-2 py-1.5 font-mono">{Math.round(e.time)} ms</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-[var(--ink-3)]">
            {tr('Showing {shown} of {total} requests', { shown: Math.min(visible.length, MAX_ROWS), total: entries.length })}
          </p>

          {current && (
            <div className="jk-card-flat space-y-4 p-4" data-testid="har-details">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0 font-mono text-xs break-all">
                  <span className={`font-bold ${statusColor(current)}`}>
                    {current.status} {current.statusText}
                  </span>{' '}
                  {current.method} {current.url}
                </div>
                <CopyButton text={entryToCurl(current)} label={tr('Copy as cURL')} className="px-2.5 py-1 text-xs" />
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <HeaderList title={tr('Request headers')} headers={current.requestHeaders} />
                <HeaderList title={tr('Response headers')} headers={current.responseHeaders} />
              </div>
              {current.requestBody && (
                <div>
                  <div className="jk-label mb-1">{tr('Request body')}</div>
                  <textarea readOnly rows={5} value={current.requestBody} className="jk-textarea font-mono text-[11px]" />
                </div>
              )}
              {current.responseBody && (
                <div>
                  <div className="jk-label mb-1">{tr('Response body')}</div>
                  <textarea readOnly rows={8} value={current.responseBody} className="jk-textarea font-mono text-[11px]" />
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
