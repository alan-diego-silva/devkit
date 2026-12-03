import { describe, expect, it } from 'vitest';
import { buildPrompt, constraintList, estimateTokens, fence, type PromptLabels, type PromptSpec } from '../prompt-builder';

const labels: PromptLabels = {
  task: 'Task',
  context: 'Context',
  input: 'Input',
  constraints: 'Constraints',
  outputFormat: 'Output format',
  examples: 'Examples',
  askQuestions: 'Ask if unclear.',
  showReasoning: 'Explain your reasoning.',
};

const spec = (over: Partial<PromptSpec> = {}): PromptSpec => ({
  role: 'You are a QA engineer.',
  task: 'Design test cases.',
  context: '',
  input: '',
  constraints: '',
  outputFormat: '',
  examples: '',
  askQuestions: false,
  showReasoning: false,
  ...over,
});

describe('prompt builder', () => {
  it('builds Markdown with only the filled sections', () => {
    const out = buildPrompt(spec({ outputFormat: 'A table.' }), 'markdown', labels);
    expect(out).toBe('You are a QA engineer.\n\n## Task\n\nDesign test cases.\n\n## Output format\n\nA table.');
    expect(out).not.toContain('## Context');
  });

  it('builds XML tags with snake_case names', () => {
    const out = buildPrompt(spec({ input: 'login form', outputFormat: 'JSON' }), 'xml', labels);
    expect(out).toBe(
      'You are a QA engineer.\n\n<task>\nDesign test cases.\n</task>\n\n<input>\nlogin form\n</input>\n\n<output_format>\nJSON\n</output_format>',
    );
  });

  it('fences pasted input in Markdown so it cannot break the prompt', () => {
    const out = buildPrompt(spec({ input: 'const a = 1;' }), 'markdown', labels);
    expect(out).toContain('## Input\n\n```\nconst a = 1;\n```');
    expect(fence('has ``` inside')).toBe('````\nhas ``` inside\n````');
  });

  it('normalizes constraint bullets and appends the toggles', () => {
    expect(
      constraintList({ constraints: '- one\n* two\n3) three\n\n  four  ', askQuestions: true, showReasoning: true }, labels),
    ).toEqual(['one', 'two', 'three', 'four', 'Explain your reasoning.', 'Ask if unclear.']);
    const out = buildPrompt(spec({ constraints: 'Be brief', askQuestions: true }), 'markdown', labels);
    expect(out).toContain('## Constraints\n\n- Be brief\n- Ask if unclear.');
  });

  it('returns an empty prompt for an empty spec', () => {
    expect(buildPrompt(spec({ role: ' ', task: '' }), 'xml', labels)).toBe('');
  });

  it('estimates tokens', () => {
    expect(estimateTokens('')).toBe(0);
    expect(estimateTokens('abcd')).toBe(1);
    expect(estimateTokens('abcde')).toBe(2);
  });
});
