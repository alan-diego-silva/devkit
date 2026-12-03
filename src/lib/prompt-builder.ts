export type PromptStyle = 'markdown' | 'xml';

export interface PromptSpec {
  role: string;
  task: string;
  context: string;
  input: string;
  /** One constraint per line; leading bullets are optional. */
  constraints: string;
  outputFormat: string;
  examples: string;
  askQuestions: boolean;
  showReasoning: boolean;
}

/** Section headings and toggle sentences, already translated into the prompt's language. */
export interface PromptLabels {
  task: string;
  context: string;
  input: string;
  constraints: string;
  outputFormat: string;
  examples: string;
  askQuestions: string;
  showReasoning: string;
}

const XML_TAGS = {
  task: 'task',
  context: 'context',
  input: 'input',
  constraints: 'constraints',
  outputFormat: 'output_format',
  examples: 'examples',
} as const;

type Section = keyof typeof XML_TAGS;

export function constraintList(spec: Pick<PromptSpec, 'constraints' | 'askQuestions' | 'showReasoning'>, labels: Pick<PromptLabels, 'askQuestions' | 'showReasoning'>): string[] {
  const items = spec.constraints
    .split('\n')
    .map((l) => l.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, '').trim())
    .filter(Boolean);
  if (spec.showReasoning) items.push(labels.showReasoning);
  if (spec.askQuestions) items.push(labels.askQuestions);
  return items;
}

/** Wrap pasted material in a code fence that cannot be closed early by backticks inside it. */
export function fence(text: string): string {
  const longestRun = Math.max(2, ...(text.match(/`+/g) ?? []).map((run) => run.length));
  const ticks = '`'.repeat(longestRun + 1);
  return `${ticks}\n${text}\n${ticks}`;
}

export function buildPrompt(spec: PromptSpec, style: PromptStyle, labels: PromptLabels): string {
  const constraints = constraintList(spec, labels);
  const sections: Array<[Section, string]> = [
    ['task', spec.task.trim()],
    ['context', spec.context.trim()],
    ['input', spec.input.trim()],
    ['constraints', constraints.map((c) => `- ${c}`).join('\n')],
    ['outputFormat', spec.outputFormat.trim()],
    ['examples', spec.examples.trim()],
  ];

  const parts: string[] = [];
  if (spec.role.trim()) parts.push(spec.role.trim());

  for (const [key, body] of sections) {
    if (!body) continue;
    if (style === 'xml') {
      const tag = XML_TAGS[key];
      parts.push(`<${tag}>\n${body}\n</${tag}>`);
    } else {
      const content = key === 'input' || key === 'examples' ? fence(body) : body;
      parts.push(`## ${labels[key]}\n\n${content}`);
    }
  }
  return parts.join('\n\n');
}

/** Rough token count (about 4 characters per token for English-like text). Good enough for a budget hint. */
export function estimateTokens(text: string): number {
  return text ? Math.ceil(text.length / 4) : 0;
}
