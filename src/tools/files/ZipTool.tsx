import { useMemo, useState } from 'react';
import { Download, FileArchive } from 'lucide-react';
import { FileDropZone } from '../../components/FileDropZone';
import { bytesToBlob, downloadBlob, formatBytes } from '../../lib/format';
import { createZip, extractEntry, listZip, textPreview, type ZipListing, type ZipWarning } from '../../lib/zip';
import { msg, useI18n } from '../../i18n';
import { useToolState } from '../../hooks/useToolState';

type Mode = 'open' | 'create';

const WARNINGS: Record<ZipWarning, string> = {
  'zip-slip': msg('Path escapes the target folder (zip slip): "{name}"'),
  'high-ratio': msg('Suspicious compression ratio, possible zip bomb: "{name}"'),
  encrypted: msg('Encrypted entry, cannot be extracted here: "{name}"'),
  'unsupported-method': msg('Unsupported compression method: "{name}"'),
  'huge-total': msg('Unpacked size is over 2 GB'),
};

export default function ZipTool() {
  const { t, tr, trn, locale } = useI18n();
  const [mode, setMode] = useToolState<Mode>('mode', 'open');
  const [archive, setArchive] = useState<{ name: string; data: Uint8Array } | null>(null);
  const [listing, setListing] = useState<ZipListing | null>(null);
  const [error, setError] = useState('');
  const [preview, setPreview] = useState<{ name: string; text: string } | null>(null);
  const [newFiles, setNewFiles] = useState<File[]>([]);
  const [zipName, setZipName] = useToolState('zipName', 'archive.zip');

  const dateFormat = useMemo(() => new Intl.DateTimeFormat(locale, { dateStyle: 'short', timeStyle: 'short' }), [locale]);

  const open = async (files: File[]) => {
    const file = files[0];
    if (!file) return;
    setPreview(null);
    try {
      const data = new Uint8Array(await file.arrayBuffer());
      setListing(listZip(data));
      setArchive({ name: file.name, data });
      setError('');
    } catch (e) {
      setListing(null);
      setArchive(null);
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  const extract = (name: string) => {
    if (!archive) return;
    try {
      const bytes = extractEntry(archive.data, name);
      downloadBlob(bytesToBlob(bytes), name.split('/').pop() || 'file');
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  const showPreview = (name: string) => {
    if (!archive) return;
    try {
      const text = textPreview(extractEntry(archive.data, name));
      setPreview({ name, text: text ?? tr('Binary file: no text preview.') });
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  const buildZip = async () => {
    const files = await Promise.all(newFiles.map(async (f) => ({ name: f.name, data: new Uint8Array(await f.arrayBuffer()) })));
    downloadBlob(bytesToBlob(createZip(files), 'application/zip'), zipName.trim() || 'archive.zip');
  };

  return (
    <div className="space-y-5">
      <div className="flex gap-2" role="tablist">
        {(
          [
            ['open', tr('Open a ZIP')],
            ['create', tr('Create a ZIP')],
          ] as const
        ).map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={mode === id} onClick={() => setMode(id)} className={`jk-btn text-xs ${mode === id ? 'jk-btn-primary' : ''}`}>
            {label}
          </button>
        ))}
      </div>

      {mode === 'open' ? (
        <>
          <FileDropZone accept=".zip,.jar,.apk,.docx,.xlsx,.pptx,.epub,.odt,.war,.aar,application/zip" onFiles={open} hint={tr('ZIP, JAR, APK, DOCX, XLSX, EPUB and other ZIP-based files')} />
          {error && <p className="font-mono text-xs text-[var(--danger)]" role="alert">{t.common.error}: {error}</p>}
          {listing && archive && (
            <>
              <p className="text-sm" data-testid="zip-summary">
                <span className="font-mono font-bold">{archive.name}</span> · {trn('{count} entry', '{count} entries', listing.entries.length)} · {tr('unpacked')}{' '}
                {formatBytes(listing.totalSize)} · {tr('packed')} {formatBytes(archive.data.length)}
              </p>
              {listing.warnings.length > 0 && (
                <ul className="space-y-1 rounded-md border-2 border-[var(--danger)] bg-[var(--danger-soft)] p-3 text-xs text-[var(--danger)]" data-testid="zip-warnings">
                  {listing.warnings.map((w, i) => (
                    <li key={i}>⚠ {tr(WARNINGS[w.code], { name: w.name ?? '' })}</li>
                  ))}
                </ul>
              )}
              <div className="jk-card-flat max-h-[420px] overflow-auto">
                <table className="w-full min-w-[620px] text-xs" data-testid="zip-entries">
                  <thead className="sticky top-0 bg-[var(--surface)]">
                    <tr>
                      {[tr('Name'), tr('Size'), tr('Packed'), tr('Date'), ''].map((h, i) => (
                        <th key={i} className="jk-label px-2 py-2 text-start">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {listing.entries.map((e) => (
                      <tr key={e.name} className="border-t border-[var(--line-soft)]">
                        <td className="max-w-[320px] truncate px-2 py-1.5 font-mono" title={e.name}>{e.name}</td>
                        <td className="px-2 py-1.5 font-mono">{e.isDir ? '-' : formatBytes(e.size)}</td>
                        <td className="px-2 py-1.5 font-mono">{e.isDir ? '-' : `${formatBytes(e.compressedSize)}${e.size ? ` (${Math.round((e.compressedSize / e.size) * 100)}%)` : ''}`}</td>
                        <td className="px-2 py-1.5">{e.date ? dateFormat.format(e.date) : '-'}</td>
                        <td className="px-2 py-1.5 text-end whitespace-nowrap">
                          {!e.isDir && !e.encrypted && (
                            <>
                              <button type="button" className="jk-btn px-2 py-0.5 text-[11px]" onClick={() => showPreview(e.name)}>{tr('View')}</button>{' '}
                              <button type="button" className="jk-btn px-2 py-0.5 text-[11px]" onClick={() => extract(e.name)} aria-label={`${t.common.download}: ${e.name}`}>
                                <Download className="size-3.5" />
                              </button>
                            </>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {preview && (
                <div>
                  <div className="jk-label mb-1.5 font-mono">{preview.name}</div>
                  <textarea readOnly rows={10} value={preview.text} className="jk-textarea font-mono text-xs" data-testid="zip-preview" />
                </div>
              )}
            </>
          )}
        </>
      ) : (
        <>
          <FileDropZone multiple onFiles={(files) => setNewFiles((list) => [...list, ...files])} hint={tr('Drop the files to put in the archive')} />
          {newFiles.length > 0 && (
            <>
              <ul className="space-y-1 text-sm" data-testid="zip-new-files">
                {newFiles.map((f, i) => (
                  <li key={`${f.name}-${i}`} className="flex items-center justify-between gap-2">
                    <span className="truncate font-mono">{f.name}</span>
                    <span className="flex items-center gap-2 font-mono text-xs text-[var(--ink-3)]">
                      {formatBytes(f.size)}
                      <button type="button" className="jk-btn px-2 py-0.5 text-[11px]" onClick={() => setNewFiles((list) => list.filter((_, j) => j !== i))}>
                        {t.common.remove}
                      </button>
                    </span>
                  </li>
                ))}
              </ul>
              <div className="flex flex-wrap items-end gap-3">
                <div>
                  <label htmlFor="zip-name" className="jk-label mb-1.5 block">{tr('File name')}</label>
                  <input id="zip-name" value={zipName} onChange={(e) => setZipName(e.target.value)} className="jk-input w-56 font-mono" />
                </div>
                <button type="button" className="jk-btn jk-btn-primary" onClick={buildZip}>
                  <FileArchive className="size-4" />
                  <span>{tr('Download ZIP')}</span>
                </button>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
