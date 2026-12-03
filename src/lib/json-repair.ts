/** Repair the almost-JSON that language models often return. */
import { msg } from '../i18n/msg';

export type FixCode =
  | 'fences'
  | 'surrounding-text'
  | 'comments'
  | 'single-quotes'
  | 'smart-quotes'
  | 'unquoted-keys'
  | 'unquoted-values'
  | 'python-literals'
  | 'special-numbers'
  | 'trailing-commas'
  | 'missing-commas'
  | 'newlines-in-strings'
  | 'truncated';

export const FIX_MESSAGES: Record<FixCode, string> = {
  fences: msg('Removed the Markdown code fence'),
  'surrounding-text': msg('Removed text before or after the JSON'),
  comments: msg('Removed comments'),
  'single-quotes': msg('Changed single quotes to double quotes'),
  'smart-quotes': msg('Changed curly quotes to straight quotes'),
  'unquoted-keys': msg('Added quotes around keys'),
  'unquoted-values': msg('Added quotes around bare text values'),
  'python-literals': msg('Changed True/False/None to true/false/null'),
  'special-numbers': msg('Changed NaN, Infinity or undefined to null'),
  'trailing-commas': msg('Removed trailing commas'),
  'missing-commas': msg('Added missing commas between items'),
  'newlines-in-strings': msg('Escaped line breaks inside strings'),
  truncated: msg('Closed strings and brackets left open (the output was cut off)'),
};

export interface RepairResult {
  /** Pretty-printed JSON when parsing succeeded. */
  output: string;
  value?: unknown;
  fixes: FixCode[];
  error?: string;
}

const OPEN_QUOTES: Record<string, string> = { '"': '"', "'": "'", '“': '”', '‘': '’', '”': '”' };

/** Pick the JSON part out of a model reply: a ```json block, or from the first { / [ to its partner. */
function extract(input: string, fixes: Set<FixCode>): string {
  let text = input.trim();
  const fence = text.match(/```[a-zA-Z0-9]*\s*\n([\s\S]*?)(?:```|$)/);
  if (fence) {
    fixes.add('fences');
    if (text.slice(0, fence.index).trim() || text.slice((fence.index ?? 0) + fence[0].length).trim()) fixes.add('surrounding-text');
    text = fence[1].trim();
  }
  const start = text.search(/[{[]/);
  if (start > 0) {
    fixes.add('surrounding-text');
    text = text.slice(start);
  }
  // Cut trailing prose after the matching closing bracket.
  let depth = 0;
  let quote: string | null = null;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quote) {
      if (ch === '\\') i++;
      else if (ch === quote || (quote === '”' && ch === '"')) quote = null;
    } else if (OPEN_QUOTES[ch]) quote = OPEN_QUOTES[ch];
    else if (ch === '{' || ch === '[') depth++;
    else if (ch === '}' || ch === ']') {
      depth--;
      if (depth === 0) {
        if (text.slice(i + 1).trim()) fixes.add('surrounding-text');
        return text.slice(0, i + 1);
      }
    }
  }
  return text;
}

const isSpace = (ch: string | undefined) => ch !== undefined && /\s/.test(ch);

export function repairJson(input: string): RepairResult {
  if (!input.trim()) return { output: '', fixes: [], error: 'Empty input' };
  try {
    const value = JSON.parse(input);
    return { output: JSON.stringify(value, null, 2), value, fixes: [] };
  } catch {
    // fall through to repair
  }

  const fixes = new Set<FixCode>();
  const src = extract(input, fixes);
  let out = '';
  const stack: string[] = [];
  let i = 0;

  /** Next significant character after position j (skips whitespace and comments). */
  const peek = (j: number): string | undefined => {
    while (j < src.length) {
      if (isSpace(src[j])) j++;
      else if (src.startsWith('//', j)) j = src.indexOf('\n', j) === -1 ? src.length : src.indexOf('\n', j);
      else if (src.startsWith('/*', j)) j = src.indexOf('*/', j) === -1 ? src.length : src.indexOf('*/', j) + 2;
      else return src[j];
    }
    return undefined;
  };
  /** Last significant character already written. */
  const lastOut = () => out.trimEnd().slice(-1);
  /** Insert a comma when two values follow each other without one. */
  const needsComma = () => {
    const last = lastOut();
    return last !== '' && !'[{,:'.includes(last);
  };

  const readString = (open: string) => {
    const close = OPEN_QUOTES[open];
    if (open === "'") fixes.add('single-quotes');
    if (open !== '"' && open !== "'") fixes.add('smart-quotes');
    if (needsComma() && stack.length) {
      fixes.add('missing-commas');
      out += ',';
    }
    out += '"';
    i++;
    while (i < src.length) {
      const ch = src[i];
      if (ch === '\\') {
        out += ch + (src[i + 1] ?? '');
        i += 2;
        continue;
      }
      if (ch === close || (close === '”' && ch === '"')) {
        out += '"';
        i++;
        return;
      }
      if (ch === '"') out += '\\"';
      else if (ch === '\n') {
        fixes.add('newlines-in-strings');
        out += '\\n';
      } else if (ch === '\r') {
        // dropped, \n carries the line break
      } else if (ch === '\t') out += '\\t';
      else out += ch;
      i++;
    }
    fixes.add('truncated');
    out += '"';
  };

  while (i < src.length) {
    const ch = src[i];
    if (isSpace(ch)) {
      out += ch;
      i++;
    } else if (src.startsWith('//', i) || src.startsWith('#', i)) {
      fixes.add('comments');
      const end = src.indexOf('\n', i);
      i = end === -1 ? src.length : end;
    } else if (src.startsWith('/*', i)) {
      fixes.add('comments');
      const end = src.indexOf('*/', i);
      i = end === -1 ? src.length : end + 2;
    } else if (OPEN_QUOTES[ch]) {
      readString(ch);
    } else if (ch === '{' || ch === '[') {
      if (needsComma() && stack.length) {
        fixes.add('missing-commas');
        out += ',';
      }
      stack.push(ch === '{' ? '}' : ']');
      out += ch;
      i++;
    } else if (ch === '}' || ch === ']') {
      if (lastOut() === ',') {
        fixes.add('trailing-commas');
        out = out.trimEnd().slice(0, -1);
      }
      if (stack.length) stack.pop();
      out += ch;
      i++;
    } else if (ch === ',') {
      const next = peek(i + 1);
      if (next === '}' || next === ']' || next === undefined) fixes.add('trailing-commas');
      else if (lastOut() !== ',') out += ',';
      i++;
    } else if (/[-\d.]/.test(ch)) {
      const m = src.slice(i).match(/^-?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/);
      const num = m ? m[0] : ch;
      if (needsComma() && stack.length) {
        fixes.add('missing-commas');
        out += ',';
      }
      out += num.startsWith('.') ? `0${num}` : num.startsWith('-.') ? `-0${num.slice(1)}` : num.endsWith('.') ? num.slice(0, -1) : num;
      i += num.length;
    } else if (/[A-Za-z_$]/.test(ch)) {
      const word = src.slice(i).match(/^[A-Za-z_$][\w$-]*/)![0];
      i += word.length;
      const isKey = peek(i) === ':';
      if (needsComma() && stack.length) {
        fixes.add('missing-commas');
        out += ',';
      }
      if (isKey) {
        fixes.add('unquoted-keys');
        out += JSON.stringify(word);
      } else if (word === 'true' || word === 'false' || word === 'null') out += word;
      else if (word === 'True' || word === 'False' || word === 'None') {
        fixes.add('python-literals');
        out += word === 'None' ? 'null' : word.toLowerCase();
      } else if (word === 'NaN' || word === 'Infinity' || word === 'undefined') {
        fixes.add('special-numbers');
        out += 'null';
      } else {
        fixes.add('unquoted-values');
        out += JSON.stringify(word);
      }
    } else {
      out += ch;
      i++;
    }
  }

  if (stack.length) {
    fixes.add('truncated');
    // A dangling key or colon can't be completed sensibly; drop it.
    out = out.trimEnd().replace(/,\s*$/, '').replace(/,?\s*"[^"]*"\s*:\s*$/, '');
    if (lastOut() === ':') out = out.trimEnd().slice(0, -1);
    while (stack.length) out += stack.pop();
  }

  try {
    const value = JSON.parse(out);
    return { output: JSON.stringify(value, null, 2), value, fixes: [...fixes] };
  } catch (e) {
    return { output: out, fixes: [...fixes], error: e instanceof Error ? e.message : String(e) };
  }
}
