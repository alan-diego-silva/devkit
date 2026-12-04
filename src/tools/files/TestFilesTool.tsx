import { useState } from 'react';
import { Download } from 'lucide-react';
import { bytesToBlob, downloadBlob, formatBytes } from '../../lib/format';
import { MAX_BYTES, SAMPLE_FILES, TRICKY_IDS, UNIT_BYTES, getSample, sizedBlob, trickyFile, type FillMode, type SizeUnit, type TrickyId } from '../../lib/test-files';
import { msg, useI18n } from '../../i18n';
import { useToolState } from '../../hooks/useToolState';

const TRICKY_LABELS: Record<TrickyId, [string, string]> = {
  empty: [msg('Empty file (0 bytes)'), msg('Checks that empty uploads are rejected or handled.')],
  truncated: [msg('Truncated file'), msg('Only the first half of a valid file, like an interrupted upload.')],
  'wrong-magic': [msg('Corrupted header'), msg('Right extension, but the first bytes are zeroed, so the content is not recognized.')],
  'extension-mismatch': [msg('Extension does not match content'), msg('Real content of another type behind this extension. Tests content sniffing.')],
  'double-extension': [msg('Double extension (.exe)'), msg('A classic trick to hide executables, such as invoice.pdf.exe.')],
  'long-name': [msg('Very long file name (250 characters)'), msg('Many systems cut or reject names longer than 255 bytes.')],
  'accented-name': [msg('Accented file name'), msg('Accents and umlauts check name encoding end to end.')],
  'special-chars-name': [msg('Spaces and symbols in the name'), msg('Spaces, brackets, # and & often break URLs and paths.')],
  'no-extension': [msg('No extension'), msg('Checks type detection when the name gives no hint.')],
  eicar: [msg('EICAR antivirus test file'), msg('A harmless standard file that every antivirus flags. Your own antivirus will probably block this download.')],
};

export default function TestFilesTool() {
  const { tr } = useI18n();
  const [size, setSize] = useToolState('size', 5);
  const [unit, setUnit] = useToolState<SizeUnit>('unit', 'MB');
  const [fill, setFill] = useToolState<FillMode>('fill', 'random');
  const [name, setName] = useToolState('name', 'test-file.bin');
  const [base, setBase] = useToolState('base', 'pdf');
  const [error, setError] = useState('');

  const bytes = Math.round(size * UNIT_BYTES[unit]);
  const tooBig = bytes > MAX_BYTES;

  const downloadSized = () => {
    try {
      setError('');
      downloadBlob(sizedBlob(bytes, fill), name.trim() || 'test-file.bin');
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  const downloadTricky = (id: TrickyId) => {
    const f = trickyFile(id, getSample(base));
    downloadBlob(bytesToBlob(f.data, f.type), f.name);
  };

  return (
    <div className="space-y-8">
      <section className="space-y-3">
        <h2 className="font-black">{tr('File of an exact size')}</h2>
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label htmlFor="tf-size" className="jk-label mb-1.5 block">{tr('Size')}</label>
            <div className="flex gap-2">
              <input id="tf-size" type="number" min={0} step="any" value={size} onChange={(e) => setSize(Math.max(0, Number(e.target.value) || 0))} className="jk-input w-28" />
              <select aria-label={tr('Unit')} value={unit} onChange={(e) => setUnit(e.target.value as SizeUnit)} className="jk-select">
                <option value="B">bytes</option>
                <option value="KB">KB</option>
                <option value="MB">MB</option>
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="tf-fill" className="jk-label mb-1.5 block">{tr('Content')}</label>
            <select id="tf-fill" value={fill} onChange={(e) => setFill(e.target.value as FillMode)} className="jk-select">
              <option value="random">{tr('Random bytes (does not compress)')}</option>
              <option value="zeros">{tr('Zeros (compresses very well)')}</option>
              <option value="text">{tr('Readable text')}</option>
            </select>
          </div>
          <div className="min-w-48 flex-1">
            <label htmlFor="tf-name" className="jk-label mb-1.5 block">{tr('File name')}</label>
            <input id="tf-name" value={name} onChange={(e) => setName(e.target.value)} className="jk-input w-full font-mono" />
          </div>
          <button type="button" className="jk-btn jk-btn-primary" disabled={tooBig} onClick={downloadSized}>
            <Download className="size-4" />
            <span>{tr('Download')}</span>
          </button>
        </div>
        <p className="font-mono text-xs text-[var(--ink-2)]" data-testid="exact-bytes">
          {tr('Exactly {bytes} bytes ({readable}). 1 KB = 1,024 bytes.', { bytes: bytes.toLocaleString('en-US'), readable: formatBytes(bytes) })}
        </p>
        {tooBig && <p className="text-xs text-[var(--danger)]">{tr('Maximum size is 500 MB.')}</p>}
        {error && <p className="text-xs text-[var(--danger)]" role="alert">{error}</p>}
      </section>

      <section className="space-y-3">
        <h2 className="font-black">{tr('Small valid files')}</h2>
        <p className="text-xs text-[var(--ink-3)]">{tr('The smallest files each format accepts, for quick happy-path uploads.')}</p>
        <div className="flex flex-wrap gap-2" data-testid="sample-files">
          {SAMPLE_FILES.map((s) => (
            <button key={s.id} type="button" className="jk-btn text-xs" onClick={() => downloadBlob(bytesToBlob(s.bytes(), s.type), s.name)}>
              <Download className="size-3.5" />
              <span className="font-mono">{s.name}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="font-black">{tr('Broken and tricky files')}</h2>
          <div>
            <label htmlFor="tf-base" className="jk-label mb-1.5 block">{tr('Based on')}</label>
            <select id="tf-base" value={base} onChange={(e) => setBase(e.target.value)} className="jk-select">
              {SAMPLE_FILES.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>
        </div>
        <ul className="divide-y-2 divide-[var(--line-soft)]" data-testid="tricky-files">
          {TRICKY_IDS.map((id) => {
            const [title, info] = TRICKY_LABELS[id];
            const preview = trickyFile(id, getSample(base));
            return (
              <li key={id} className="flex flex-wrap items-center gap-3 py-2.5">
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-bold">{tr(title)}</div>
                  <div className="text-xs text-[var(--ink-3)]">{tr(info)}</div>
                  <div className="mt-0.5 truncate font-mono text-[11px] text-[var(--ink-2)]">
                    {preview.name} · {formatBytes(preview.data.length)}
                  </div>
                </div>
                <button type="button" className="jk-btn text-xs" onClick={() => downloadTricky(id)} aria-label={`${tr('Download')}: ${tr(title)}`}>
                  <Download className="size-4" />
                </button>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
