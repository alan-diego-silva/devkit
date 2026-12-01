import { useState } from 'react';
import { CopyButton } from '../../components/CopyButton';
import { aesGcmDecrypt, aesGcmEncrypt } from '../../lib/crypto';
import { useI18n } from '../../i18n';

export default function AesEncryptTool() {
  const { t, pick } = useI18n();
  const [mode, setMode] = useState<'encrypt' | 'decrypt'>('encrypt');
  const [passphrase, setPassphrase] = useState('');
  const [input, setInput] = useState('');
  const [output, setOutput] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const run = async () => {
    setBusy(true);
    setError('');
    try {
      const res =
        mode === 'encrypt'
          ? await aesGcmEncrypt(input, passphrase)
          : await aesGcmDecrypt(input, passphrase);
      setOutput(res);
    } catch {
      setOutput('');
      setError(
        mode === 'encrypt'
          ? pick('加密失败，请检查口令是否已填写', 'Encryption failed; check passphrase')
          : pick('解密失败：口令错误或密文已损坏', 'Decryption failed: wrong passphrase or corrupted payload'),
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => { setMode('encrypt'); setError(''); }}
          className={`jk-btn text-xs ${mode === 'encrypt' ? 'jk-btn-primary' : ''}`}
        >
          {t.common.encrypt} (AES-256-GCM)
        </button>
        <button
          type="button"
          onClick={() => { setMode('decrypt'); setError(''); }}
          className={`jk-btn text-xs ${mode === 'decrypt' ? 'jk-btn-primary' : ''}`}
        >
          {t.common.decrypt}
        </button>
      </div>

      <div>
        <label className="jk-label mb-1 block">{pick('加密口令 (Passphrase)', 'Passphrase')}</label>
        <input
          type="password"
          value={passphrase}
          onChange={(e) => setPassphrase(e.target.value)}
          placeholder={pick('输入用于 PBKDF2-SHA256 派生的口令…', 'Enter passphrase for PBKDF2-SHA256 key derivation…')}
          className="jk-input"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-1.5">
          <label className="jk-label">
            {mode === 'encrypt' ? pick('明文', 'Plaintext') : pick('密文 (Base64)', 'Ciphertext (Base64)')}
          </label>
          <textarea rows={8} value={input} onChange={(e) => setInput(e.target.value)} className="jk-textarea" />
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="jk-label">{t.common.result}</label>
            <CopyButton text={output} className="px-2.5 py-1 text-xs" />
          </div>
          <textarea rows={8} readOnly value={output} className="jk-textarea" />
        </div>
      </div>

      {error && (
        <div className="rounded-md border-2 border-[var(--danger)] bg-[var(--danger-soft)] p-3 text-xs font-bold text-[var(--danger)]">
          {error}
        </div>
      )}

      <button
        type="button"
        onClick={run}
        disabled={busy || !passphrase || !input}
        className="jk-btn jk-btn-primary"
      >
        {busy ? t.common.processing : mode === 'encrypt' ? t.common.encrypt : t.common.decrypt}
      </button>
    </div>
  );
}
