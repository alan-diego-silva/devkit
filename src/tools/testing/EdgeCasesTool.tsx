import { useMemo, useState } from 'react';
import { CopyButton } from '../../components/CopyButton';
import {
  DATE_CASES,
  EMAIL_CASES,
  IBAN_FORMATS,
  STRING_GROUPS,
  TEST_CARDS,
  formatIban,
  generateCard,
  generateIban,
  ibanValid,
  lengthBoundaries,
  luhnValid,
  numberBoundaries,
  type EdgeValue,
  type StringGroup,
} from '../../lib/edge-cases';
import { useI18n } from '../../i18n';
import { useToolState } from '../../hooks/useToolState';

type Tab = 'boundaries' | 'payments' | 'strings' | 'dates' | 'emails';

// U+200D (zero-width joiner) is left alone so ZWJ emoji still render as one glyph.
const INVISIBLE = new Set([0xa0, 0xad, 0x200b, 0x200c, 0x2060, 0xfeff, 0x202a, 0x202b, 0x202c, 0x202d, 0x202e]);
const PREVIEW_LIMIT = 120;

/** Make invisible characters visible so testers can see what they copy. */
function display(value: string, emptyLabel: string): string {
  if (value === '') return emptyLabel;
  const chars = [...value];
  // Only leading/trailing spaces are invisible; inner spaces read fine as they are.
  const lead = chars.findIndex((ch) => ch !== ' ');
  const firstTrailing = chars.length - [...chars].reverse().findIndex((ch) => ch !== ' ');
  const shown = chars
    .map((ch, i) => {
      const code = ch.codePointAt(0)!;
      if (ch === ' ' && (lead === -1 || i < lead || i >= firstTrailing)) return '·';
      if (ch === '\t') return '⇥';
      if (ch === '\n') return '↵';
      if (ch === '\r') return '␍';
      if (code < 0x20 || INVISIBLE.has(code)) return `⟨U+${code.toString(16).toUpperCase().padStart(4, '0')}⟩`;
      return ch;
    })
    .join('');
  return shown.length > PREVIEW_LIMIT ? `${shown.slice(0, PREVIEW_LIMIT)}…` : shown;
}

export default function EdgeCasesTool() {
  const { t, tr } = useI18n();
  const [tab, setTab] = useToolState<Tab>('tab', 'boundaries');
  const [min, setMin] = useToolState('min', 18);
  const [max, setMax] = useToolState('max', 65);
  const [minLen, setMinLen] = useToolState('minLen', 3);
  const [maxLen, setMaxLen] = useToolState('maxLen', 20);
  const [country, setCountry] = useToolState('country', 'PT');
  const [checkCard, setCheckCard] = useToolState('checkCard', '');
  const [checkIban, setCheckIban] = useToolState('checkIban', '');
  const [batch, setBatch] = useState(0);

  const generated = useMemo(() => {
    void batch;
    const rnd = Math.random;
    return {
      cards: (['Visa', 'Mastercard', 'American Express'] as const).map((brand) => ({ label: brand, value: generateCard(brand, rnd), valid: true })),
      ibans: Array.from({ length: 4 }, () => ({ label: country, value: formatIban(generateIban(country, rnd)), valid: true })),
    };
  }, [batch, country]);

  const groupTitles: Record<StringGroup, string> = {
    whitespace: tr('Empty and whitespace'),
    unicode: tr('Accents, emoji and combining characters'),
    invisible: tr('Invisible and control characters'),
    injection: tr('Injection payloads (test your own inputs only)'),
    special: tr('Values that look like other types'),
    long: tr('Long values'),
  };

  const list = (items: EdgeValue[], testId?: string) => (
    <ul className="divide-y-2 divide-[var(--line-soft)]" data-testid={testId}>
      {items.map((item, i) => (
        <li key={`${item.label}-${i}`} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2">
          <span className="w-56 shrink-0 text-xs font-bold text-[var(--ink-2)]">{tr(item.label, item.vars)}</span>
          <code className="min-w-0 flex-1 font-mono text-sm break-all">{display(item.value, tr('(empty string)'))}</code>
          {item.value.length > PREVIEW_LIMIT && (
            <span className="font-mono text-[11px] text-[var(--ink-3)]">{tr('{n} characters', { n: item.value.length })}</span>
          )}
          {item.valid !== undefined && (
            <span className={`jk-badge ${item.valid ? 'text-[var(--success)]' : 'text-[var(--danger)]'}`}>
              {item.valid ? t.common.valid : t.common.invalid}
            </span>
          )}
          <CopyButton text={item.value} className="shrink-0 px-2 py-0.5 text-xs" />
        </li>
      ))}
    </ul>
  );

  const tabs: Array<[Tab, string]> = [
    ['boundaries', tr('Boundaries')],
    ['payments', tr('Cards and IBAN')],
    ['strings', tr('Tricky strings')],
    ['dates', tr('Dates')],
    ['emails', tr('Emails')],
  ];

  const numberInput = (id: string, label: string, value: number, set: (v: number) => void) => (
    <div>
      <label htmlFor={id} className="jk-label mb-1.5 block">{label}</label>
      <input id={id} type="number" value={value} onChange={(e) => set(Number(e.target.value) || 0)} className="jk-input w-28" />
    </div>
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2" role="tablist">
        {tabs.map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={`jk-btn text-xs ${tab === id ? 'jk-btn-primary' : ''}`}>
            {label}
          </button>
        ))}
      </div>

      {tab === 'boundaries' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <section>
            <h2 className="mb-2 font-black">{tr('Number range')}</h2>
            <div className="mb-3 flex gap-3">
              {numberInput('ec-min', 'min', min, setMin)}
              {numberInput('ec-max', 'max', max, setMax)}
            </div>
            {list(numberBoundaries(min, max), 'number-boundaries')}
          </section>
          <section>
            <h2 className="mb-2 font-black">{tr('Text length')}</h2>
            <div className="mb-3 flex gap-3">
              {numberInput('ec-minlen', tr('Minimum length'), minLen, setMinLen)}
              {numberInput('ec-maxlen', tr('Maximum length'), maxLen, setMaxLen)}
            </div>
            {list(lengthBoundaries(minLen, maxLen))}
          </section>
        </div>
      )}

      {tab === 'payments' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <section className="space-y-3">
            <h2 className="font-black">{tr('Test cards')}</h2>
            <p className="text-xs text-[var(--ink-3)]">{tr('Public test numbers from payment providers. They pass the Luhn check but never charge real money.')}</p>
            {list(TEST_CARDS)}
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black">{tr('Random Luhn-valid numbers')}</h3>
              <button type="button" className="jk-btn text-xs" onClick={() => setBatch((b) => b + 1)}>{tr('Regenerate')}</button>
            </div>
            {list(generated.cards)}
            <div>
              <label htmlFor="ec-card" className="jk-label mb-1.5 block">{tr('Check a card number')}</label>
              <input id="ec-card" value={checkCard} onChange={(e) => setCheckCard(e.target.value)} className="jk-input w-full font-mono" placeholder="4111 1111 1111 1111" />
              {checkCard.trim() && (
                <p className={`mt-1 text-sm font-bold ${luhnValid(checkCard) ? 'text-[var(--success)]' : 'text-[var(--danger)]'}`} data-testid="card-check">
                  {luhnValid(checkCard) ? tr('Passes the Luhn check') : tr('Fails the Luhn check')}
                </p>
              )}
            </div>
          </section>
          <section className="space-y-3">
            <h2 className="font-black">IBAN</h2>
            <div className="flex items-end gap-3">
              <div>
                <label htmlFor="ec-country" className="jk-label mb-1.5 block">{tr('Country')}</label>
                <select id="ec-country" value={country} onChange={(e) => setCountry(e.target.value)} className="jk-select">
                  {Object.keys(IBAN_FORMATS).map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <button type="button" className="jk-btn text-xs" onClick={() => setBatch((b) => b + 1)}>{tr('Regenerate')}</button>
            </div>
            <p className="text-xs text-[var(--ink-3)]">{tr('Random IBANs with a correct checksum. The bank and account numbers are invented.')}</p>
            {list(generated.ibans, 'ibans')}
            <div>
              <label htmlFor="ec-iban" className="jk-label mb-1.5 block">{tr('Check an IBAN')}</label>
              <input id="ec-iban" value={checkIban} onChange={(e) => setCheckIban(e.target.value)} className="jk-input w-full font-mono" placeholder="DE89 3704 0044 0532 0130 00" />
              {checkIban.trim() && (
                <p className={`mt-1 text-sm font-bold ${ibanValid(checkIban) ? 'text-[var(--success)]' : 'text-[var(--danger)]'}`} data-testid="iban-check">
                  {ibanValid(checkIban) ? tr('Valid IBAN checksum') : tr('Invalid IBAN')}
                </p>
              )}
            </div>
          </section>
        </div>
      )}

      {tab === 'strings' && (
        <div className="space-y-6">
          {(Object.keys(STRING_GROUPS) as StringGroup[]).map((group) => (
            <section key={group}>
              <h2 className="mb-1 font-black">{groupTitles[group]}</h2>
              {list(STRING_GROUPS[group])}
            </section>
          ))}
        </div>
      )}

      {tab === 'dates' && (
        <section className="space-y-2">
          <p className="text-xs text-[var(--ink-3)]">{tr('"Valid" means a calendar-correct date; whether your system should accept it depends on its rules.')}</p>
          {list(DATE_CASES)}
        </section>
      )}

      {tab === 'emails' && (
        <section className="space-y-2">
          <p className="text-xs text-[var(--ink-3)]">{tr('Validity follows the email standard (RFC 5321/5322). Many real systems are stricter, which is worth testing too.')}</p>
          {list(EMAIL_CASES)}
        </section>
      )}
    </div>
  );
}
