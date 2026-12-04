import { useMemo, useState } from 'react';
import { CopyButton } from '../../components/CopyButton';
import { compareEnv, maskValue, parseDotenv, type EnvStatus } from '../../lib/dotenv';
import { useI18n } from '../../i18n';

const SAMPLE_ENV = `# Local settings
API_URL=https://staging.example.com
DB_PASSWORD="s3cr3t-pass"
STRIPE_KEY=
DEBUG=true`;

const SAMPLE_EXAMPLE = `API_URL=https://api.example.com
DB_PASSWORD=changeme
STRIPE_KEY=your_stripe_key_here
REDIS_URL=redis://localhost:6379
LOG_LEVEL=info`;

const STATUS_STYLE: Record<EnvStatus, string> = {
  missing: 'text-[var(--danger)]',
  empty: 'text-[var(--warning)]',
  extra: 'text-[var(--accent)]',
  differs: 'text-[var(--ink-2)]',
  ok: 'text-[var(--success)]',
};

/**
 * Deliberately no useToolState here: .env files hold secrets, so they never go into share
 * links or the local history.
 */
export default function EnvCompareTool() {
  const { tr } = useI18n();
  const [actualText, setActualText] = useState(SAMPLE_ENV);
  const [exampleText, setExampleText] = useState(SAMPLE_EXAMPLE);
  const [showValues, setShowValues] = useState(false);

  const actual = useMemo(() => parseDotenv(actualText), [actualText]);
  const example = useMemo(() => parseDotenv(exampleText), [exampleText]);
  const rows = useMemo(() => compareEnv(actual, example), [actual, example]);

  const label: Record<EnvStatus, string> = {
    missing: tr('missing'),
    empty: tr('empty'),
    extra: tr('not in example'),
    differs: tr('different'),
    ok: tr('ok'),
  };
  const count = (s: EnvStatus) => rows.filter((r) => r.status === s).length;
  const missingLines = rows.filter((r) => r.status === 'missing').map((r) => `${r.key}=${r.expected ?? ''}`).join('\n');
  const shown = (v: string | undefined) => (v === undefined ? '-' : showValues ? v || '""' : maskValue(v) || '""');

  const editor = (id: string, title: string, value: string, set: (v: string) => void, warnings: { invalid: Array<{ line: number; text: string }>; duplicates: string[] }) => (
    <div>
      <label htmlFor={id} className="jk-label mb-1.5 block">{title}</label>
      <textarea id={id} rows={10} value={value} onChange={(e) => set(e.target.value)} className="jk-textarea font-mono text-xs" spellCheck={false} />
      {warnings.duplicates.length > 0 && <p className="mt-1 text-xs text-[var(--warning)]">{tr('Defined more than once: {keys}', { keys: warnings.duplicates.join(', ') })}</p>}
      {warnings.invalid.map((w) => (
        <p key={w.line} className="mt-1 font-mono text-xs text-[var(--danger)]">
          {tr('line {n}', { n: w.line })}: {w.text}
        </p>
      ))}
    </div>
  );

  return (
    <div className="space-y-5">
      <p className="text-xs text-[var(--ink-3)]">{tr('Your .env stays in this browser: it is not saved, shared or put in links.')}</p>
      <div className="grid gap-5 lg:grid-cols-2">
        {editor('env-actual', '.env', actualText, setActualText, actual)}
        {editor('env-example', '.env.example', exampleText, setExampleText, example)}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm font-bold" data-testid="env-summary">
          <span className={STATUS_STYLE.missing}>{count('missing')} {label.missing}</span> ·{' '}
          <span className={STATUS_STYLE.empty}>{count('empty')} {label.empty}</span> ·{' '}
          <span className={STATUS_STYLE.extra}>{count('extra')} {label.extra}</span> ·{' '}
          <span className={STATUS_STYLE.differs}>{count('differs')} {label.differs}</span>
        </p>
        <div className="flex items-center gap-3">
          <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-bold">
            <input type="checkbox" checked={showValues} onChange={(e) => setShowValues(e.target.checked)} />
            <span>{tr('Show values')}</span>
          </label>
          {missingLines && <CopyButton text={missingLines} label={tr('Copy missing keys')} className="text-xs" />}
        </div>
      </div>

      <div className="jk-card-flat overflow-x-auto">
        <table className="w-full min-w-[560px] text-xs" data-testid="env-table">
          <thead>
            <tr>
              {[tr('Key'), tr('Status'), '.env', '.env.example'].map((h) => (
                <th key={h} className="jk-label px-2 py-2 text-start">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.key} className="border-t border-[var(--line-soft)]">
                <td className="px-2 py-1.5 font-mono font-bold">{r.key}</td>
                <td className={`px-2 py-1.5 font-bold uppercase ${STATUS_STYLE[r.status]}`}>{label[r.status]}</td>
                <td className="px-2 py-1.5 font-mono break-all">{shown(r.actual)}</td>
                <td className="px-2 py-1.5 font-mono break-all text-[var(--ink-2)]">{r.expected === undefined ? '-' : r.expected || '""'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
