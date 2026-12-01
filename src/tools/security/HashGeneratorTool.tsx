import { useEffect, useState } from 'react';
import { CopyButton } from '../../components/CopyButton';
import { FileDropZone } from '../../components/FileDropZone';
import { digestBytes, md5Bytes } from '../../lib/crypto';
import { formatBytes } from '../../lib/format';
import { useI18n } from '../../i18n';

interface HashSet {
  md5: string;
  sha1: string;
  sha256: string;
  sha384: string;
  sha512: string;
}

export default function HashGeneratorTool() {
  const { pick } = useI18n();
  const [mode, setMode] = useState<'text' | 'file'>('text');
  const [text, setText] = useState('Jellykit');
  const [fileInfo, setFileInfo] = useState('');
  const [hashes, setHashes] = useState<HashSet>({ md5: '', sha1: '', sha256: '', sha384: '', sha512: '' });
  const [uppercase, setUppercase] = useState(false);
  const [compareHash, setCompareHash] = useState('');

  const computeAll = async (bytes: Uint8Array) => {
    const [sha1, sha256, sha384, sha512] = await Promise.all([
      digestBytes('SHA-1', bytes),
      digestBytes('SHA-256', bytes),
      digestBytes('SHA-384', bytes),
      digestBytes('SHA-512', bytes),
    ]);
    setHashes({ md5: md5Bytes(bytes), sha1, sha256, sha384, sha512 });
  };

  useEffect(() => {
    if (mode === 'text') {
      void computeAll(new TextEncoder().encode(text));
    }
  }, [text, mode]);

  const handleFiles = async (files: File[]) => {
    const f = files[0];
    if (!f) return;
    setFileInfo(`${f.name} (${formatBytes(f.size)})`);
    const bytes = new Uint8Array(await f.arrayBuffer());
    await computeAll(bytes);
  };

  const fmt = (h: string) => (uppercase ? h.toUpperCase() : h);
  const normalizedCompare = compareHash.trim().toLowerCase();
  const matchedAlgo = normalizedCompare
    ? Object.entries(hashes).find(([, v]) => v.toLowerCase() === normalizedCompare)?.[0]?.toUpperCase()
    : null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setMode('text')}
          className={`jk-btn text-xs ${mode === 'text' ? 'jk-btn-primary' : ''}`}
        >
          {pick('文本哈希', 'Text Input')}
        </button>
        <button
          type="button"
          onClick={() => setMode('file')}
          className={`jk-btn text-xs ${mode === 'file' ? 'jk-btn-primary' : ''}`}
        >
          {pick('文件校验', 'Local File')}
        </button>
        <label className="ml-auto inline-flex cursor-pointer items-center gap-1.5 text-xs font-bold">
          <input type="checkbox" checked={uppercase} onChange={(e) => setUppercase(e.target.checked)} />
          <span>{pick('大写十六进制', 'UPPERCASE')}</span>
        </label>
      </div>

      {mode === 'text' ? (
        <textarea rows={4} value={text} onChange={(e) => setText(e.target.value)} className="jk-textarea" />
      ) : (
        <div className="space-y-2">
          <FileDropZone onFiles={handleFiles} />
          {fileInfo && <div className="jk-badge">{fileInfo}</div>}
        </div>
      )}

      <div className="space-y-2">
        {(
          [
            ['MD5', hashes.md5],
            ['SHA-1', hashes.sha1],
            ['SHA-256', hashes.sha256],
            ['SHA-384', hashes.sha384],
            ['SHA-512', hashes.sha512],
          ] as const
        ).map(([label, val]) => (
          <div key={label} className="jk-card-flat flex items-center justify-between gap-3 p-3">
            <div className="min-w-0 flex-1">
              <div className="jk-label">{label}</div>
              <div className="mt-0.5 truncate font-mono text-xs font-bold">{fmt(val)}</div>
            </div>
            <CopyButton text={fmt(val)} className="shrink-0 px-2.5 py-1 text-xs" />
          </div>
        ))}
      </div>

      <div className="space-y-1.5 pt-2">
        <label className="jk-label">{pick('哈希一致性比对（粘贴期望校验值）', 'Verify Against Expected Checksum')}</label>
        <input
          type="text"
          value={compareHash}
          onChange={(e) => setCompareHash(e.target.value)}
          placeholder={pick('粘贴 MD5 / SHA-256 等摘要自动比对…', 'Paste expected hash to verify…')}
          className="jk-input font-mono text-xs"
        />
        {normalizedCompare && (
          <div
            className={`font-mono text-xs font-bold ${
              matchedAlgo ? 'text-[var(--success)]' : 'text-[var(--danger)]'
            }`}
          >
            {matchedAlgo
              ? pick(`✓ 校验一致（匹配 ${matchedAlgo}）`, `✓ Match confirmed (${matchedAlgo})`)
              : pick('✗ 与以上任意哈希值均不匹配', '✗ Does not match any computed digest')}
          </div>
        )}
      </div>
    </div>
  );
}
