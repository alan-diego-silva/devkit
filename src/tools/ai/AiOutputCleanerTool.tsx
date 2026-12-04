import { useMemo } from 'react';
import { CopyButton } from '../../components/CopyButton';
import { cleanText, countIssues, extractCodeBlocks, stripMarkdown } from '../../lib/ai-output';
import { FIX_MESSAGES, repairJson } from '../../lib/json-repair';
import { useI18n } from '../../i18n';
import { useToolOutput, useToolState } from '../../hooks/useToolState';

const CODE_1 = `export function slugify(title: string): string {
  return title.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-');
}`;
const CODE_2 = "expect(slugify('Hello World')).toBe('hello-world');";
const FENCE = '```';

function sample(tr: (s: string) => string) {
  return [
    tr('Sure! Here’s a small helper and a test for it:'),
    '',
    `${FENCE}ts\n${CODE_1}\n${FENCE}`,
    '',
    tr('**Why this works:** it lowercases the title and replaces every run of other characters with a single “-”.'),
    '',
    `${FENCE}ts\n${CODE_2}\n${FENCE}`,
    '',
    tr('Let me know if you’d like more examples!'),
  ].join('\n');
}

type Mode = 'code' | 'text' | 'json';

export default function AiOutputCleanerTool() {
  const { t, tr, trn } = useI18n();
  const [input, setInput] = useToolState('input', () => sample(tr));
  const [mode, setMode] = useToolState<Mode>('mode', 'code');
  const [straightQuotes, setStraightQuotes] = useToolState('straightQuotes', true);
  const [removeInvisible, setRemoveInvisible] = useToolState('removeInvisible', true);
  const [collapseBlankLines, setCollapseBlankLines] = useToolState('collapseBlankLines', true);

  const issues = useMemo(() => countIssues(input), [input]);
  const cleaned = useMemo(
    () => cleanText(input, { straightQuotes, removeInvisible, collapseBlankLines, trimLines: true }),
    [input, straightQuotes, removeInvisible, collapseBlankLines],
  );

  const result = useMemo(() => {
    if (mode === 'code') {
      const blocks = extractCodeBlocks(cleaned);
      return { output: blocks.map((b) => b.code).join('\n\n'), note: trn('{count} code block found', '{count} code blocks found', blocks.length), fixes: [] as string[], error: '' };
    }
    if (mode === 'json') {
      const r = repairJson(cleaned);
      return { output: r.output, note: '', fixes: r.fixes.map((f) => tr(FIX_MESSAGES[f])), error: r.error ?? '' };
    }
    return { output: stripMarkdown(cleaned), note: '', fixes: [], error: '' };
  }, [cleaned, mode, tr]);
  useToolOutput(mode === 'json' ? 'json' : 'text', result.error ? '' : result.output);

  const toggle = (id: string, label: string, checked: boolean, set: (v: boolean) => void, count?: number) => (
    <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-bold" htmlFor={id}>
      <input id={id} type="checkbox" checked={checked} onChange={(e) => set(e.target.checked)} />
      <span>
        {label}
        {count ? ` (${count})` : ''}
      </span>
    </label>
  );

  const tabs: Array<[Mode, string]> = [
    ['code', tr('Extract code')],
    ['text', tr('Plain text (remove Markdown)')],
    ['json', tr('Extract JSON')],
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2" role="tablist">
        {tabs.map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={mode === id} onClick={() => setMode(id)} className={`jk-btn text-xs ${mode === id ? 'jk-btn-primary' : ''}`}>
            {label}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-4">
        {toggle('ao-quotes', tr('Straighten curly quotes'), straightQuotes, setStraightQuotes, issues.smartQuotes)}
        {toggle('ao-invisible', tr('Remove invisible characters'), removeInvisible, setRemoveInvisible, issues.invisible)}
        {toggle('ao-blank', tr('Collapse blank lines'), collapseBlankLines, setCollapseBlankLines)}
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <div>
          <label htmlFor="ao-input" className="jk-label mb-1.5 block">{tr('AI reply')}</label>
          <textarea id="ao-input" rows={18} value={input} onChange={(e) => setInput(e.target.value)} className="jk-textarea text-xs" />
        </div>
        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <span className="jk-label">
              {t.common.output}
              {result.note && ` · ${result.note}`}
            </span>
            <CopyButton text={result.output} className="px-2.5 py-1 text-xs" />
          </div>
          <textarea readOnly rows={18} value={result.output} data-testid="cleaner-output" className="jk-textarea font-mono text-xs" />
          {result.error && <p className="mt-2 font-mono text-xs text-[var(--danger)]">{t.common.error}: {result.error}</p>}
          {result.fixes.length > 0 && (
            <ul className="mt-2 space-y-0.5 text-xs text-[var(--ink-2)]">
              {result.fixes.map((f) => (
                <li key={f}>✓ {f}</li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
