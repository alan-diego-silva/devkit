import { useMemo } from 'react';
import { CopyButton } from '../../components/CopyButton';
import { buildPrompt, estimateTokens, type PromptLabels, type PromptStyle } from '../../lib/prompt-builder';
import { msg, useI18n } from '../../i18n';
import { useToolOutput, useToolState } from '../../hooks/useToolState';

interface Template {
  id: string;
  label: string;
  role: string;
  task: string;
  constraints: string;
  outputFormat: string;
}

const TEMPLATES: Template[] = [
  {
    id: 'code-review',
    label: msg('Code review'),
    role: msg('You are a senior software engineer doing a careful code review.'),
    task: msg('Review the code below for bugs, security issues, performance problems and readability. Prioritize the issues by severity.'),
    constraints: msg('Quote the exact lines you are commenting on\nSuggest a concrete fix for each issue\nDo not rewrite code that is already fine'),
    outputFormat: msg('A list of findings, most severe first. For each one: severity, location, problem and suggested fix.'),
  },
  {
    id: 'unit-tests',
    label: msg('Unit tests'),
    role: msg('You are an experienced developer who writes thorough, readable unit tests.'),
    task: msg('Write unit tests for the code below. Cover normal cases, edge cases and error handling.'),
    constraints: msg('Use the testing framework the project already uses\nTest one behavior per test, with a descriptive name\nDo not test private implementation details'),
    outputFormat: msg('The complete test file in one code block, followed by a short list of the cases covered.'),
  },
  {
    id: 'test-cases',
    label: msg('Test cases'),
    role: msg('You are a senior QA engineer.'),
    task: msg('Design test cases for the feature described below.'),
    constraints: msg('Include positive, negative and boundary cases\nUse equivalence partitioning and boundary value analysis\nFlag any requirement that is ambiguous'),
    outputFormat: msg('A table with the columns: ID, title, preconditions, steps, expected result, priority.'),
  },
  {
    id: 'bug-report',
    label: msg('Bug report'),
    role: msg('You are a QA engineer who writes clear, reproducible bug reports.'),
    task: msg('Turn the notes below into a complete bug report.'),
    constraints: msg('Use neutral, factual language\nSeparate the observed behavior from the expected behavior\nList anything that is still unknown'),
    outputFormat: msg('Title, environment, steps to reproduce, expected result, actual result, severity and attachments needed.'),
  },
  {
    id: 'explain-code',
    label: msg('Explain code'),
    role: msg('You are a patient senior developer explaining code to a new team member.'),
    task: msg('Explain what the code below does, step by step.'),
    constraints: msg('Start with a one-sentence summary\nExplain why, not only what\nPoint out anything surprising or risky'),
    outputFormat: msg('A short summary, then a numbered walkthrough.'),
  },
  {
    id: 'test-data',
    label: msg('Test data'),
    role: msg('You are a test data specialist.'),
    task: msg('Generate realistic test data for the schema described below.'),
    constraints: msg('Include valid records and edge cases: empty values, maximum lengths, special characters and unicode\nDo not use real people\'s personal data\nMark which records should be rejected'),
    outputFormat: msg('A JSON array, followed by a short note on what each edge case tests.'),
  },
];

/** "Build" tab of the prompt tool. `onSave` adds the generated prompt to the library. */
export function PromptBuildPanel({ onSave }: { onSave: (title: string, body: string) => void }) {
  const { tr } = useI18n();
  const first = TEMPLATES[0];

  const [template, setTemplate] = useToolState('template', first.id);
  const [style, setStyle] = useToolState<PromptStyle>('style', 'xml');
  const [role, setRole] = useToolState('role', () => tr(first.role));
  const [task, setTask] = useToolState('task', () => tr(first.task));
  const [context, setContext] = useToolState('context', '');
  const [input, setInput] = useToolState('input', '');
  const [constraints, setConstraints] = useToolState('constraints', () => tr(first.constraints));
  const [outputFormat, setOutputFormat] = useToolState('outputFormat', () => tr(first.outputFormat));
  const [examples, setExamples] = useToolState('examples', '');
  const [askQuestions, setAskQuestions] = useToolState('askQuestions', true);
  const [showReasoning, setShowReasoning] = useToolState('showReasoning', false);

  const applyTemplate = (id: string) => {
    setTemplate(id);
    const tpl = TEMPLATES.find((t) => t.id === id);
    if (!tpl) return;
    setRole(tr(tpl.role));
    setTask(tr(tpl.task));
    setConstraints(tr(tpl.constraints));
    setOutputFormat(tr(tpl.outputFormat));
  };

  const labels: PromptLabels = {
    task: tr('Task'),
    context: tr('Context'),
    input: tr('Input'),
    constraints: tr('Constraints'),
    outputFormat: tr('Output format'),
    examples: tr('Examples'),
    askQuestions: tr('If anything is unclear, ask me clarifying questions before you start.'),
    showReasoning: tr('Explain your reasoning briefly before giving the final answer.'),
  };

  const prompt = useMemo(
    () =>
      buildPrompt(
        { role, task, context, input, constraints, outputFormat, examples, askQuestions, showReasoning },
        style,
        labels,
      ),
    // labels change only with the language, which tr already tracks
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [role, task, context, input, constraints, outputFormat, examples, askQuestions, showReasoning, style, tr],
  );
  useToolOutput('text', prompt);

  const field = (id: string, label: string, value: string, set: (v: string) => void, rows: number, placeholder = '', mono = false) => (
    <div>
      <label htmlFor={`pb-${id}`} className="jk-label mb-1.5 block">
        {label}
      </label>
      <textarea
        id={`pb-${id}`}
        rows={rows}
        value={value}
        placeholder={placeholder}
        onChange={(e) => set(e.target.value)}
        className={`jk-textarea ${mono ? 'font-mono' : ''}`}
      />
    </div>
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end gap-4">
        <div>
          <label htmlFor="pb-template" className="jk-label mb-1.5 block">
            {tr('Template')}
          </label>
          <select id="pb-template" value={template} onChange={(e) => applyTemplate(e.target.value)} className="jk-input">
            {TEMPLATES.map((t) => (
              <option key={t.id} value={t.id}>
                {tr(t.label)}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="pb-style" className="jk-label mb-1.5 block">
            {tr('Prompt style')}
          </label>
          <select id="pb-style" value={style} onChange={(e) => setStyle(e.target.value as PromptStyle)} className="jk-input">
            <option value="xml">{tr('XML tags')}</option>
            <option value="markdown">Markdown</option>
          </select>
        </div>
        <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-bold">
          <input type="checkbox" checked={askQuestions} onChange={(e) => setAskQuestions(e.target.checked)} />
          <span>{tr('Ask clarifying questions')}</span>
        </label>
        <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-bold">
          <input type="checkbox" checked={showReasoning} onChange={(e) => setShowReasoning(e.target.checked)} />
          <span>{tr('Explain reasoning first')}</span>
        </label>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="space-y-4">
          {field('role', tr('Role'), role, setRole, 2)}
          {field('task', tr('Task'), task, setTask, 3)}
          {field('context', tr('Context'), context, setContext, 3, tr('Project, audience, goal, what you already tried…'))}
          {field('input', tr('Input'), input, setInput, 6, tr('Paste code, data or notes here…'), true)}
          {field('constraints', tr('Constraints'), constraints, setConstraints, 4, tr('One constraint per line'))}
          {field('output', tr('Output format'), outputFormat, setOutputFormat, 2)}
          {field('examples', tr('Examples'), examples, setExamples, 3, tr('Optional: an example of the answer you want'), true)}
        </div>

        <div className="lg:sticky lg:top-4 lg:self-start">
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
            <span className="jk-label">{tr('Generated prompt')}</span>
            <div className="flex items-center gap-3">
              <span className="font-mono text-xs text-[var(--ink-3)]" data-testid="token-estimate">
                {tr('≈ {count} tokens', { count: estimateTokens(prompt) })}
              </span>
              <CopyButton text={prompt} className="px-2.5 py-1 text-xs" />
              <button
                type="button"
                className="jk-btn px-2.5 py-1 text-xs"
                disabled={!prompt}
                onClick={() => onSave(tr(TEMPLATES.find((tpl) => tpl.id === template)?.label ?? 'Prompt'), prompt)}
              >
                {tr('Save to library')}
              </button>
            </div>
          </div>
          <textarea
            readOnly
            rows={28}
            value={prompt}
            data-testid="generated-prompt"
            className="jk-textarea font-mono text-xs"
          />
        </div>
      </div>
    </div>
  );
}
