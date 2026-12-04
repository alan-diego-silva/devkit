import { useEffect, useMemo, useState } from 'react';
import { CopyButton } from '../../components/CopyButton';
import { FileDropZone } from '../../components/FileDropZone';
import { chainProblems, decodeCertificates, type CertInfo, type CertStatus } from '../../lib/x509';
import { useI18n } from '../../i18n';
import { useToolState } from '../../hooks/useToolState';

const STATUS_STYLE: Record<CertStatus, string> = {
  valid: 'text-[var(--success)]',
  expiring: 'text-[var(--warning)]',
  expired: 'text-[var(--danger)]',
  'not-yet-valid': 'text-[var(--danger)]',
};

export default function CertificateTool() {
  const { t, tr, trn, locale } = useI18n();
  const [pem, setPem] = useToolState('pem', '');
  const [der, setDer] = useState<Uint8Array | null>(null);
  const [result, setResult] = useState<{ certs: CertInfo[]; error: string }>({ certs: [], error: '' });

  useEffect(() => {
    let cancelled = false;
    const input = der ?? pem;
    if (!der && !pem.trim()) {
      setResult({ certs: [], error: '' });
      return;
    }
    decodeCertificates(input)
      .then((certs) => !cancelled && setResult({ certs, error: '' }))
      .catch((e) => !cancelled && setResult({ certs: [], error: e instanceof Error ? e.message : String(e) }));
    return () => {
      cancelled = true;
    };
  }, [pem, der]);

  const dateFormat = useMemo(() => new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }), [locale]);
  const badChain = chainProblems(result.certs);

  const statusText = (c: CertInfo) => {
    if (c.status === 'expired') return trn('Expired {count} day ago', 'Expired {count} days ago', -c.daysLeft);
    if (c.status === 'not-yet-valid') return tr('Not valid yet');
    return trn('Valid for {count} more day', 'Valid for {count} more days', c.daysLeft);
  };

  return (
    <div className="space-y-5">
      <div className="grid gap-4 lg:grid-cols-[1fr_260px]">
        <div>
          <label htmlFor="cert-pem" className="jk-label mb-1.5 block">{tr('Certificate (PEM)')}</label>
          <textarea
            id="cert-pem"
            rows={8}
            value={pem}
            onChange={(e) => {
              setDer(null);
              setPem(e.target.value);
            }}
            className="jk-textarea font-mono text-[11px]"
            placeholder="-----BEGIN CERTIFICATE-----"
            spellCheck={false}
          />
          <p className="mt-1 text-xs text-[var(--ink-3)]">{tr('Paste one certificate or a whole chain. Tip: openssl s_client -connect example.com:443 -showcerts')}</p>
        </div>
        <FileDropZone
          accept=".pem,.crt,.cer,.der,.cert"
          onFiles={async (files) => {
            if (!files[0]) return;
            setPem('');
            setDer(new Uint8Array(await files[0].arrayBuffer()));
          }}
          hint={tr('Or drop a .pem, .crt, .cer or .der file')}
        />
      </div>

      {result.error && <p className="font-mono text-xs text-[var(--danger)]" role="alert">{t.common.error}: {result.error}</p>}
      {result.certs.length > 1 && (
        <p className={`text-sm font-bold ${badChain.length ? 'text-[var(--danger)]' : 'text-[var(--success)]'}`} data-testid="chain-check">
          {badChain.length ? tr('The chain is not in order: each certificate should be followed by its issuer.') : tr('The chain is in the right order.')}
        </p>
      )}

      <div className="space-y-4" data-testid="cert-list">
        {result.certs.map((c, i) => (
          <section key={c.sha256 + i} className="jk-card-flat space-y-3 p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <h2 className="font-mono text-sm font-black break-all">{c.subject}</h2>
              <span className={`text-sm font-black ${STATUS_STYLE[c.status]}`}>{statusText(c)}</span>
            </div>
            <dl className="grid gap-x-4 gap-y-1.5 text-xs sm:grid-cols-[160px_1fr]">
              <dt className="font-bold">{tr('Issuer')}</dt>
              <dd className="font-mono break-all">
                {c.issuer}
                {c.selfSigned && <span className="ms-2 jk-badge">{tr('self-signed')}</span>}
              </dd>
              <dt className="font-bold">{tr('Valid from')}</dt>
              <dd>{dateFormat.format(c.notBefore)}</dd>
              <dt className="font-bold">{tr('Valid until')}</dt>
              <dd>{dateFormat.format(c.notAfter)}</dd>
              <dt className="font-bold">{tr('Names (SAN)')}</dt>
              <dd className="font-mono break-all">{c.names.length ? c.names.join(', ') : '-'}</dd>
              <dt className="font-bold">{tr('Public key')}</dt>
              <dd>{c.key}</dd>
              <dt className="font-bold">{tr('Signature')}</dt>
              <dd>{c.signature}</dd>
              <dt className="font-bold">{tr('Serial number')}</dt>
              <dd className="font-mono break-all">{c.serial}</dd>
              <dt className="font-bold">{tr('Certificate authority')}</dt>
              <dd>{c.isCA ? tr('Yes') : tr('No')}</dd>
              <dt className="font-bold">SHA-256</dt>
              <dd className="flex items-start gap-2 font-mono break-all">
                <span>{c.sha256}</span>
                <CopyButton text={c.sha256} label="" className="shrink-0 px-1.5 py-0.5 text-[11px]" />
              </dd>
              <dt className="font-bold">SHA-1</dt>
              <dd className="font-mono break-all">{c.sha1}</dd>
            </dl>
            {badChain.includes(i) && <p className="text-xs text-[var(--danger)]">{tr('The next certificate is not the issuer of this one.')}</p>}
          </section>
        ))}
      </div>
    </div>
  );
}
