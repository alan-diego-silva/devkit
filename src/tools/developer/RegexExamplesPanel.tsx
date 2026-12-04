import { useMemo } from 'react';
import { CopyButton } from '../../components/CopyButton';
import { inferRegex, testExamples } from '../../lib/regex-infer';
import { useI18n } from '../../i18n';
import { useToolState } from '../../hooks/useToolState';

const lines = (s: string) => s.split('\n').map((l) => l.replace(/\r$/, '')).filter((l) => l.length > 0);

/** "From examples" tab of the regex tester. `onUse` sends the pattern and examples to the "Test" tab. */
export function RegexExamplesPanel({ onUse }: { onUse: (pattern: string, testText: string) => void }) {
  const { tr, trn } = useI18n();
  const [positive, setPositive] = useToolState('positive', 'PT-1234\nDE-5678\nFR-0042');
  const [negative, setNegative] = useToolState('negative', 'pt-1234\nPT-12\nPT-12345\nPT1234');
  const [anchors, setAnchors] = useToolState('anchors', true);

  const result = useMemo(() => {
    const pos = lines(positive);
    const neg = lines(negative);
    const inferred = inferRegex(pos, anchors);
    let tests: { pos: ReturnType<typeof testExamples>; neg: ReturnType<typeof testExamples> } = { pos: [], neg: [] };
    try {
      tests = { pos: testExamples(inferred.pattern, pos), neg: testExamples(inferred.pattern, neg) };
    } catch {
      // An inferred pattern is always valid; this guards odd inputs.
    }
    return { ...inferred, ...tests };
  }, [positive, negative, anchors]);

  const failures = result.pos.filter((r) => !r.matches).length + result.neg.filter((r) => r.matches).length;

  const row = (r: { value: string; matches: boolean }, shouldMatch: boolean) => {
    const ok = r.matches === shouldMatch;
    return (
      <li key={r.value} className="flex gap-2 font-mono text-xs">
        <span className={ok ? 'text-[var(--success)]' : 'text-[var(--danger)]'}>{ok ? '✓' : '✗'}</span>
        <span className="break-all">{r.value}</span>
      </li>
    );
  };

  return (
    <div className="space-y-5">
      <div className="grid gap-5 lg:grid-cols-2">
        <div>
          <label htmlFor="rx-pos" className="jk-label mb-1.5 block">{tr('Should match (one per line)')}</label>
          <textarea id="rx-pos" rows={8} value={positive} onChange={(e) => setPositive(e.target.value)} className="jk-textarea font-mono text-xs" spellCheck={false} />
        </div>
        <div>
          <label htmlFor="rx-neg" className="jk-label mb-1.5 block">{tr('Should not match (optional)')}</label>
          <textarea id="rx-neg" rows={8} value={negative} onChange={(e) => setNegative(e.target.value)} className="jk-textarea font-mono text-xs" spellCheck={false} />
        </div>
      </div>
      <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-bold">
        <input type="checkbox" checked={anchors} onChange={(e) => setAnchors(e.target.checked)} />
        <span>{tr('Match the whole value (^…$)')}</span>
      </label>

      <section className="jk-card-flat space-y-3 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <code className="font-mono text-base font-black break-all" data-testid="inferred-regex">{result.pattern || '-'}</code>
          <div className="flex gap-2">
            <CopyButton text={result.pattern} className="px-2.5 py-1 text-xs" />
            {result.pattern && (
              <button
                type="button"
                className="jk-btn px-2.5 py-1 text-xs"
                onClick={() => onUse(result.pattern, [...lines(positive), ...lines(negative)].join('\n'))}
              >
                {tr('Use this pattern')}
              </button>
            )}
          </div>
        </div>
        {result.shapes > 1 && <p className="text-xs text-[var(--ink-3)]">{tr('The examples have {count} different shapes, so the pattern lists alternatives. Add more examples for a tighter pattern.', { count: result.shapes })}</p>}
        <p className={`text-sm font-bold ${failures ? 'text-[var(--danger)]' : 'text-[var(--success)]'}`} data-testid="regex-check">
          {failures ? trn('{count} example is not handled correctly', '{count} examples are not handled correctly', failures) : tr('All examples are handled correctly')}
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <ul className="space-y-0.5">{result.pos.map((r) => row(r, true))}</ul>
          <ul className="space-y-0.5">{result.neg.map((r) => row(r, false))}</ul>
        </div>
        <p className="text-xs text-[var(--ink-3)]">{tr('Generated patterns are a starting point: review them before using them in production validation.')}</p>
      </section>
    </div>
  );
}
