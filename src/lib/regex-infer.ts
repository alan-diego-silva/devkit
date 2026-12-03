/** Infer a regular expression from example strings. */

type Kind = 'digit' | 'upper' | 'lower' | 'letter' | 'alnum' | 'space' | 'literal';

interface Token {
  kind: Kind;
  /** Literal text (for literals) or run length. */
  text: string;
}

const kindOf = (ch: string): Kind => {
  if (/\d/.test(ch)) return 'digit';
  if (/\p{Lu}/u.test(ch)) return 'upper';
  if (/\p{Ll}/u.test(ch)) return 'lower';
  if (/\s/.test(ch)) return 'space';
  return 'literal';
};

function tokenize(s: string): Token[] {
  const tokens: Token[] = [];
  for (const ch of s) {
    const kind = kindOf(ch);
    const last = tokens[tokens.length - 1];
    if (last && last.kind === kind && kind !== 'literal') last.text += ch;
    else tokens.push({ kind, text: ch });
  }
  return tokens;
}

/** Merge adjacent upper/lower runs into letter runs, so "Lisbon" and "PORTO" share a shape. */
function loosen(tokens: Token[]): Token[] {
  const out: Token[] = [];
  for (const t of tokens) {
    const kind: Kind = t.kind === 'upper' || t.kind === 'lower' ? 'letter' : t.kind;
    const last = out[out.length - 1];
    if (last && last.kind === kind && kind !== 'literal') last.text += t.text;
    else out.push({ kind, text: t.text });
  }
  return out;
}

const shape = (tokens: Token[]) => tokens.map((t) => (t.kind === 'literal' ? `L:${t.text}` : t.kind)).join('|');

const CLASS: Record<Exclude<Kind, 'literal'>, string> = {
  digit: '\\d',
  upper: '[A-Z]',
  lower: '[a-z]',
  letter: '[A-Za-z]',
  alnum: '[A-Za-z0-9]',
  space: '\\s',
};

// Only syntax characters may be escaped in Unicode mode; a hyphen outside a class needs no escape.
const escapeLiteral = (s: string) => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');

function quantifier(lengths: number[]): string {
  const min = Math.min(...lengths);
  const max = Math.max(...lengths);
  if (min === max) return min === 1 ? '' : `{${min}}`;
  return max - min > 8 ? (min <= 1 ? '+' : `{${min},}`) : `{${min},${max}}`;
}

/** Pattern for a group of examples that share one token shape. */
function patternFor(group: Token[][]): string {
  return group[0]
    .map((t, i) => {
      if (t.kind === 'literal') return escapeLiteral(t.text);
      return CLASS[t.kind] + quantifier(group.map((tokens) => [...tokens[i].text].length));
    })
    .join('');
}

export interface InferResult {
  pattern: string;
  /** How many alternative shapes were needed. 1 means all examples share one structure. */
  shapes: number;
}

export function inferRegex(examples: string[], anchors = true): InferResult {
  const list = [...new Set(examples.filter((e) => e.length > 0))];
  if (!list.length) return { pattern: '', shapes: 0 };

  const group = (prepare: (s: string) => Token[]) => {
    const groups = new Map<string, Token[][]>();
    for (const ex of list) {
      const tokens = prepare(ex);
      const key = shape(tokens);
      groups.set(key, [...(groups.get(key) ?? []), tokens]);
    }
    return [...groups.values()];
  };
  // Keep exact letter case unless merging upper/lower runs actually reduces the number of shapes.
  const strict = group(tokenize);
  const loose = group((s) => loosen(tokenize(s)));
  const chosen = loose.length < strict.length ? loose : strict;
  const parts = chosen.map(patternFor);
  const body = parts.length === 1 ? parts[0] : `(?:${parts.join('|')})`;
  return { pattern: anchors ? `^${body}$` : body, shapes: chosen.length };
}

export function testExamples(pattern: string, examples: string[]): Array<{ value: string; matches: boolean }> {
  if (!pattern) return examples.map((value) => ({ value, matches: false }));
  const re = new RegExp(pattern, 'u');
  return examples.map((value) => ({ value, matches: re.test(value) }));
}
