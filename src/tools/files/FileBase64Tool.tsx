import { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { CopyButton } from '../../components/CopyButton';
import { FileDropZone } from '../../components/FileDropZone';
import { bytesToBlob, downloadBlob, formatBytes } from '../../lib/format';
import { bytesToBase64, decodeBase64Input, extensionFor, fixtureJson, toDataUrl } from '../../lib/file-base64';
import { detectFileSignature } from '../../lib/magic-bytes';
import { useI18n } from '../../i18n';
import { useToolState } from '../../hooks/useToolState';

type Direction = 'encode' | 'decode';
type Format = 'base64' | 'dataurl' | 'fixture';

/** Above this, showing the text would make the page sluggish; the result is offered as a download instead. */
const SHOW_LIMIT = 2 * 1024 * 1024;

export default function FileBase64Tool() {
  const { t, tr } = useI18n();
  const [direction, setDirection] = useToolState<Direction>('direction', 'encode');
  const [format, setFormat] = useToolState<Format>('format', 'dataurl');
  const [file, setFile] = useState<{ name: string; type: string; size: number; base64: string } | null>(null);
  const [input, setInput] = useState('');

  const encoded = useMemo(() => {
    if (!file) return '';
    if (format === 'base64') return file.base64;
    if (format === 'dataurl') return toDataUrl(file.base64, file.type);
    return fixtureJson(file, file.base64);
  }, [file, format]);

  const decoded = useMemo(() => {
    if (!input.trim()) return null;
    try {
      const { bytes, mime } = decodeBase64Input(input);
      const sniffed = detectFileSignature(bytes);
      const type = mime ?? sniffed?.mime ?? null;
      return { bytes, type, label: sniffed ? tr(sniffed.label) : null, error: '' };
    } catch (e) {
      return { bytes: null, type: null, label: null, error: e instanceof Error ? e.message : String(e) };
    }
  }, [input, tr]);

  const load = async (files: File[]) => {
    const f = files[0];
    if (!f) return;
    const base64 = bytesToBase64(new Uint8Array(await f.arrayBuffer()));
    setFile({ name: f.name, type: f.type, size: f.size, base64 });
  };

  const tooLong = encoded.length > SHOW_LIMIT;

  return (
    <div className="space-y-5">
      <div className="flex gap-2" role="tablist">
        {(
          [
            ['encode', tr('File → Base64')],
            ['decode', tr('Base64 → file')],
          ] as const
        ).map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={direction === id} onClick={() => setDirection(id)} className={`jk-btn text-xs ${direction === id ? 'jk-btn-primary' : ''}`}>
            {label}
          </button>
        ))}
      </div>

      {direction === 'encode' ? (
        <>
          <FileDropZone onFiles={load} />
          {file && (
            <>
              <div className="flex flex-wrap items-end justify-between gap-3">
                <p className="text-sm">
                  <span className="font-mono font-bold">{file.name}</span> · {formatBytes(file.size)} · {file.type || '?'} ·{' '}
                  {tr('{n} characters', { n: encoded.length.toLocaleString('en-US') })}
                </p>
                <div className="flex items-end gap-2">
                  <div>
                    <label htmlFor="fb-format" className="jk-label mb-1.5 block">{tr('Format')}</label>
                    <select id="fb-format" value={format} onChange={(e) => setFormat(e.target.value as Format)} className="jk-select">
                      <option value="dataurl">Data URL</option>
                      <option value="base64">Base64</option>
                      <option value="fixture">{tr('JSON fixture (name, type, size, base64)')}</option>
                    </select>
                  </div>
                  <CopyButton text={encoded} />
                  <button type="button" className="jk-btn" onClick={() => downloadBlob(new Blob([encoded], { type: 'text/plain' }), `${file.name}.${format === 'fixture' ? 'json' : 'txt'}`)}>
                    <Download className="size-4" />
                    <span>{t.common.download}</span>
                  </button>
                </div>
              </div>
              {tooLong ? (
                <p className="text-sm text-[var(--ink-3)]">{tr('The result is too long to show here. Copy or download it instead.')}</p>
              ) : (
                <textarea readOnly rows={12} value={encoded} data-testid="base64-output" className="jk-textarea font-mono text-[11px] break-all" />
              )}
              {format === 'dataurl' && file.type.startsWith('image/') && !tooLong && (
                <img src={encoded} alt={file.name} className="max-h-40 rounded-md border-2 border-[var(--ink)]" />
              )}
            </>
          )}
        </>
      ) : (
        <>
          <div>
            <label htmlFor="fb-input" className="jk-label mb-1.5 block">{tr('Base64 or data URL')}</label>
            <textarea id="fb-input" rows={10} value={input} onChange={(e) => setInput(e.target.value)} className="jk-textarea font-mono text-[11px]" spellCheck={false} placeholder="data:image/png;base64,iVBORw0KGgo…" />
          </div>
          {decoded?.error && <p className="font-mono text-xs text-[var(--danger)]" role="alert">{t.common.error}: {decoded.error}</p>}
          {decoded?.bytes && (
            <div className="jk-card-flat flex flex-wrap items-center justify-between gap-3 p-4" data-testid="decoded-file">
              <p className="text-sm">
                {formatBytes(decoded.bytes.length)} · {decoded.label ?? decoded.type ?? tr('Unknown type')}
              </p>
              <button
                type="button"
                className="jk-btn jk-btn-primary"
                onClick={() => downloadBlob(bytesToBlob(decoded.bytes!, decoded.type ?? 'application/octet-stream'), `decoded.${extensionFor(decoded.type)}`)}
              >
                <Download className="size-4" />
                <span>{t.common.download}</span>
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
