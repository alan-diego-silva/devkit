/** Gherkin (.feature) formatter and linter, with keywords for en, pt, es, fr and de. */
import { msg } from '../i18n/msg';

export type GherkinLang = 'en' | 'pt' | 'es' | 'fr' | 'de';

interface Keywords {
  feature: string[];
  rule: string[];
  background: string[];
  scenario: string[];
  outline: string[];
  examples: string[];
  given: string[];
  when: string[];
  then: string[];
  and: string[];
  but: string[];
}

export const KEYWORDS: Record<GherkinLang, Keywords> = {
  en: {
    feature: ['Feature', 'Business Need', 'Ability'],
    rule: ['Rule'],
    background: ['Background'],
    scenario: ['Scenario', 'Example'],
    outline: ['Scenario Outline', 'Scenario Template'],
    examples: ['Examples', 'Scenarios'],
    given: ['Given'],
    when: ['When'],
    then: ['Then'],
    and: ['And'],
    but: ['But'],
  },
  pt: {
    feature: ['Funcionalidade', 'Característica', 'Caracteristica'],
    rule: ['Regra'],
    background: ['Contexto', 'Cenário de Fundo', 'Cenario de Fundo', 'Fundo'],
    scenario: ['Cenário', 'Cenario', 'Exemplo'],
    outline: ['Esquema do Cenário', 'Esquema do Cenario', 'Delineação do Cenário', 'Delineacao do Cenario'],
    examples: ['Exemplos', 'Cenários', 'Cenarios'],
    given: ['Dado', 'Dada', 'Dados', 'Dadas'],
    when: ['Quando'],
    then: ['Então', 'Entao'],
    and: ['E'],
    but: ['Mas'],
  },
  es: {
    feature: ['Característica', 'Necesidad del negocio', 'Requisito'],
    rule: ['Regla'],
    background: ['Antecedentes'],
    scenario: ['Escenario', 'Ejemplo'],
    outline: ['Esquema del escenario'],
    examples: ['Ejemplos'],
    given: ['Dado', 'Dada', 'Dados', 'Dadas'],
    when: ['Cuando'],
    then: ['Entonces'],
    and: ['Y', 'E'],
    but: ['Pero'],
  },
  fr: {
    feature: ['Fonctionnalité'],
    rule: ['Règle'],
    background: ['Contexte'],
    scenario: ['Scénario', 'Exemple'],
    outline: ['Plan du scénario', 'Plan du Scénario'],
    examples: ['Exemples'],
    given: ['Étant données', 'Étant donnés', 'Étant donnée', 'Étant donné que', 'Étant donné', 'Etant donné que', 'Etant donné', 'Sachant que', "Sachant qu'", 'Sachant', 'Soit'],
    when: ["Lorsqu'", 'Lorsque', 'Quand'],
    then: ['Alors', 'Donc'],
    and: ['Et que', "Et qu'", 'Et'],
    but: ['Mais que', "Mais qu'", 'Mais'],
  },
  de: {
    feature: ['Funktionalität', 'Funktion'],
    rule: ['Regel'],
    background: ['Grundlage', 'Hintergrund', 'Voraussetzungen', 'Vorbedingungen'],
    scenario: ['Szenario', 'Beispiel'],
    outline: ['Szenariogrundriss', 'Szenarien'],
    examples: ['Beispiele'],
    given: ['Gegeben seien', 'Gegeben sei', 'Angenommen'],
    when: ['Wenn'],
    then: ['Dann'],
    and: ['Und'],
    but: ['Aber'],
  },
};

type LineKind = 'language' | 'comment' | 'tag' | 'feature' | 'rule' | 'background' | 'scenario' | 'outline' | 'examples' | 'step' | 'table' | 'docstring' | 'blank' | 'text';
type StepType = 'given' | 'when' | 'then' | 'and' | 'but' | 'star';

interface Line {
  no: number;
  kind: LineKind;
  raw: string;
  text: string;
  /** For block keywords: the name after the colon. For steps: the step type. */
  name?: string;
  step?: StepType;
}

export function detectLanguage(source: string): GherkinLang {
  const m = source.match(/^\s*#\s*language\s*:\s*([a-z-]+)/im);
  const code = m?.[1].toLowerCase().slice(0, 2);
  return code && code in KEYWORDS ? (code as GherkinLang) : 'en';
}

const startsWithKeyword = (text: string, words: string[], colon: boolean): string | undefined => {
  // Longest keyword first so "Scenario Outline" wins over "Scenario".
  for (const w of [...words].sort((a, b) => b.length - a.length)) {
    if (colon ? text.startsWith(`${w}:`) : w.endsWith("'") ? text.startsWith(w) : text === w || text.startsWith(`${w} `)) return w;
  }
  return undefined;
};

function classify(source: string, lang: GherkinLang): Line[] {
  const kw = KEYWORDS[lang];
  const lines: Line[] = [];
  let inDoc: string | null = null;
  source.replace(/\r\n?/g, '\n').split('\n').forEach((raw, i) => {
    const text = raw.trim();
    const no = i + 1;
    if (inDoc !== null) {
      lines.push({ no, kind: 'docstring', raw, text });
      if (text.startsWith(inDoc)) inDoc = null;
      return;
    }
    if (text.startsWith('"""') || text.startsWith('```')) {
      inDoc = text.slice(0, 3);
      lines.push({ no, kind: 'docstring', raw, text });
      return;
    }
    if (!text) return lines.push({ no, kind: 'blank', raw, text });
    if (/^#\s*language\s*:/i.test(text)) return lines.push({ no, kind: 'language', raw, text });
    if (text.startsWith('#')) return lines.push({ no, kind: 'comment', raw, text });
    if (text.startsWith('@')) return lines.push({ no, kind: 'tag', raw, text });
    if (text.startsWith('|')) return lines.push({ no, kind: 'table', raw, text });
    const blocks: Array<[LineKind, string[]]> = [
      ['feature', kw.feature], ['rule', kw.rule], ['background', kw.background], ['outline', kw.outline], ['examples', kw.examples], ['scenario', kw.scenario],
    ];
    for (const [kind, words] of blocks) {
      const w = startsWithKeyword(text, words, true);
      if (w) return lines.push({ no, kind, raw, text, name: text.slice(w.length + 1).trim() });
    }
    if (text.startsWith('* ')) return lines.push({ no, kind: 'step', raw, text, step: 'star' });
    for (const st of ['given', 'when', 'then', 'and', 'but'] as const) {
      if (startsWithKeyword(text, kw[st], false)) return lines.push({ no, kind: 'step', raw, text, step: st });
    }
    lines.push({ no, kind: 'text', raw, text });
  });
  if (inDoc !== null) lines.push({ no: -1, kind: 'docstring', raw: '', text: '' }); // marker for unclosed doc string
  return lines;
}

function splitRow(text: string): string[] {
  const inner = text.trim().replace(/^\|/, '').replace(/\|$/, '');
  const cells: string[] = [];
  let cur = '';
  for (let i = 0; i < inner.length; i++) {
    if (inner[i] === '\\' && i + 1 < inner.length) {
      cur += inner[i] + inner[++i];
    } else if (inner[i] === '|') {
      cells.push(cur.trim());
      cur = '';
    } else cur += inner[i];
  }
  cells.push(cur.trim());
  return cells;
}

/** Display width that counts each code point once (accents and emoji don't break alignment as badly). */
const width = (s: string) => [...s.normalize('NFC')].length;

function formatTable(rows: string[][], indent: string): string[] {
  const cols = Math.max(...rows.map((r) => r.length));
  const widths = Array.from({ length: cols }, (_, c) => Math.max(...rows.map((r) => width(r[c] ?? ''))));
  return rows.map((r) => `${indent}| ${widths.map((w, c) => (r[c] ?? '') + ' '.repeat(w - width(r[c] ?? ''))).join(' | ')} |`);
}

/** "Feature:   Checkout" -> "Feature: Checkout". */
const header = (l: Line) => l.text.replace(/:\s*/, ': ').trimEnd();

export function formatGherkin(source: string): string {
  const lang = detectLanguage(source);
  const lines = classify(source, lang).filter((l) => l.no !== -1);
  const out: string[] = [];
  const pad = (n: number) => '  '.repeat(n);
  let inRule = false;
  let level = 0; // indent of the current block's children
  let pendingTags: string[] = [];
  let docBase: number | null = null;
  let docIndent = '';

  const blankBefore = () => {
    if (out.length && out[out.length - 1] !== '') out.push('');
  };
  const flushTags = (indent: number) => {
    for (const t of pendingTags) out.push(pad(indent) + t.split(/\s+/).join(' '));
    pendingTags = [];
  };

  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    switch (l.kind) {
      case 'language':
        out.push(l.text);
        break;
      case 'blank':
        if (out.length && out[out.length - 1] !== '' && !pendingTags.length) out.push('');
        break;
      case 'comment':
        out.push(pad(level) + l.text);
        break;
      case 'tag':
        pendingTags.push(l.text);
        break;
      case 'feature':
        inRule = false;
        if (out.length && out[out.length - 1] !== '' && !/^#\s*language/i.test(out[out.length - 1])) out.push('');
        flushTags(0);
        out.push(header(l));
        level = 1;
        break;
      case 'rule':
        inRule = true;
        blankBefore();
        flushTags(1);
        out.push(pad(1) + header(l));
        level = 2;
        break;
      case 'background':
      case 'scenario':
      case 'outline': {
        const base = inRule ? 2 : 1;
        blankBefore();
        flushTags(base);
        out.push(pad(base) + header(l));
        level = base + 1;
        break;
      }
      case 'examples': {
        const base = (inRule ? 2 : 1) + 1;
        blankBefore();
        flushTags(base);
        out.push(pad(base) + header(l));
        level = base + 1;
        break;
      }
      case 'step': {
        const base = inRule ? 3 : 2;
        out.push(pad(base) + l.text.replace(/\s+/g, ' '));
        level = base;
        break;
      }
      case 'table': {
        const rows: string[][] = [];
        let j = i;
        for (; j < lines.length && lines[j].kind === 'table'; j++) rows.push(splitRow(lines[j].text));
        const prev = out[out.length - 1] ?? '';
        const indent = prev.trim() && !prev.trim().endsWith(':') ? level + 1 : level;
        out.push(...formatTable(rows, pad(indent)));
        i = j - 1;
        break;
      }
      case 'docstring': {
        if (docBase === null) {
          docBase = l.raw.length - l.raw.trimStart().length;
          docIndent = pad(level + 1);
          out.push(docIndent + l.text);
        } else if (l.text === '"""' || l.text === '```' || (l.text.startsWith(out[out.length - 1]?.trim().slice(0, 3) ?? '') && /^("""|```)$/.test(l.text))) {
          out.push(docIndent + l.text);
          docBase = null;
        } else {
          // Keep the content's own indentation relative to the opening delimiter.
          const lead = l.raw.length - l.raw.trimStart().length;
          out.push(docIndent + ' '.repeat(Math.max(0, lead - docBase)) + l.raw.trimStart());
        }
        break;
      }
      case 'text':
        out.push(pad(level) + l.text);
        break;
    }
  }
  flushTags(level);
  while (out.length && out[out.length - 1] === '') out.pop();
  return out.join('\n') + '\n';
}

export type IssueCode =
  | 'no-feature'
  | 'multiple-features'
  | 'no-steps'
  | 'no-then'
  | 'given-after-when'
  | 'duplicate-name'
  | 'outline-no-examples'
  | 'unknown-placeholder'
  | 'unused-column'
  | 'table-columns'
  | 'unclosed-docstring'
  | 'unnamed-scenario';

export interface Issue {
  line: number;
  severity: 'error' | 'warning';
  code: IssueCode;
  params?: Record<string, string | number>;
}

export const ISSUE_MESSAGES: Record<IssueCode, string> = {
  'no-feature': msg('No Feature line found'),
  'multiple-features': msg('Only one Feature is allowed per file'),
  'no-steps': msg('Scenario "{name}" has no steps'),
  'no-then': msg('Scenario "{name}" has no Then step, so nothing is verified'),
  'given-after-when': msg('Given step after When/Then: split this into separate scenarios'),
  'duplicate-name': msg('Duplicate scenario name "{name}" (first used on line {first})'),
  'outline-no-examples': msg('Scenario Outline "{name}" has no Examples table'),
  'unknown-placeholder': msg('Placeholder <{name}> is not a column in Examples'),
  'unused-column': msg('Examples column "{name}" is never used in the steps'),
  'table-columns': msg('Row has {count} cells, expected {expected}'),
  'unclosed-docstring': msg('Doc string is never closed'),
  'unnamed-scenario': msg('Scenario has no name'),
};

interface ScenarioInfo {
  line: number;
  name: string;
  outline: boolean;
  steps: Array<{ line: number; type: StepType; text: string }>;
  examples: Array<{ line: number; header: string[] }>;
}

export function lintGherkin(source: string): Issue[] {
  const lang = detectLanguage(source);
  const lines = classify(source, lang);
  const issues: Issue[] = [];
  const features = lines.filter((l) => l.kind === 'feature');
  if (!features.length) issues.push({ line: 1, severity: 'error', code: 'no-feature' });
  features.slice(1).forEach((f) => issues.push({ line: f.no, severity: 'error', code: 'multiple-features' }));
  if (lines.some((l) => l.no === -1)) {
    const open = [...lines].reverse().find((l) => l.kind === 'docstring' && l.no !== -1 && /^("""|```)/.test(l.text));
    issues.push({ line: open?.no ?? lines.length, severity: 'error', code: 'unclosed-docstring' });
  }

  // Table shape
  let tableWidth: number | null = null;
  for (const l of lines) {
    if (l.kind !== 'table') {
      tableWidth = null;
      continue;
    }
    const cells = splitRow(l.text).length;
    if (tableWidth === null) tableWidth = cells;
    else if (cells !== tableWidth) issues.push({ line: l.no, severity: 'error', code: 'table-columns', params: { count: cells, expected: tableWidth } });
  }

  // Scenarios
  const scenarios: ScenarioInfo[] = [];
  let current: ScenarioInfo | null = null;
  let inExamples: { line: number; header: string[] } | null = null;
  for (const l of lines) {
    if (l.kind === 'scenario' || l.kind === 'outline') {
      current = { line: l.no, name: l.name ?? '', outline: l.kind === 'outline', steps: [], examples: [] };
      scenarios.push(current);
      inExamples = null;
    } else if (l.kind === 'background' || l.kind === 'rule' || l.kind === 'feature') {
      current = null;
      inExamples = null;
    } else if (l.kind === 'examples' && current) {
      inExamples = { line: l.no, header: [] };
      current.examples.push(inExamples);
    } else if (l.kind === 'table' && inExamples && !inExamples.header.length) {
      inExamples.header = splitRow(l.text);
    } else if (l.kind === 'step' && current && !inExamples) {
      current.steps.push({ line: l.no, type: l.step!, text: l.text });
    }
  }

  const seen = new Map<string, number>();
  for (const s of scenarios) {
    if (!s.name) issues.push({ line: s.line, severity: 'warning', code: 'unnamed-scenario' });
    else if (seen.has(s.name.toLowerCase())) {
      issues.push({ line: s.line, severity: 'warning', code: 'duplicate-name', params: { name: s.name, first: seen.get(s.name.toLowerCase())! } });
    } else seen.set(s.name.toLowerCase(), s.line);

    if (!s.steps.length) {
      issues.push({ line: s.line, severity: 'warning', code: 'no-steps', params: { name: s.name } });
      continue;
    }
    // Resolve And/But to the previous main step type.
    let last: StepType = 'given';
    let sawWhenOrThen = false;
    let hasThen = false;
    for (const step of s.steps) {
      const type: StepType = step.type === 'and' || step.type === 'but' || step.type === 'star' ? last : step.type;
      if (type === 'given' && sawWhenOrThen && step.type === 'given') {
        issues.push({ line: step.line, severity: 'warning', code: 'given-after-when' });
      }
      if (type === 'when' || type === 'then') sawWhenOrThen = true;
      if (type === 'then') hasThen = true;
      last = type;
    }
    if (!hasThen) issues.push({ line: s.line, severity: 'warning', code: 'no-then', params: { name: s.name } });

    if (s.outline) {
      const header = s.examples.find((e) => e.header.length)?.header;
      if (!header) {
        issues.push({ line: s.line, severity: 'error', code: 'outline-no-examples', params: { name: s.name } });
        continue;
      }
      const used = new Set<string>();
      for (const step of s.steps) {
        for (const m of step.text.matchAll(/<([^<>]+)>/g)) {
          used.add(m[1]);
          if (!header.includes(m[1])) issues.push({ line: step.line, severity: 'error', code: 'unknown-placeholder', params: { name: m[1] } });
        }
      }
      const examplesLine = s.examples[0].line;
      for (const col of header) if (!used.has(col)) issues.push({ line: examplesLine, severity: 'warning', code: 'unused-column', params: { name: col } });
    }
  }
  return issues.sort((a, b) => a.line - b.line);
}
