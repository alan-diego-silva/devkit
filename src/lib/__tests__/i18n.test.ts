import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { LOCALES, SUPPORTED_LOCALES, translate } from '../../i18n';
import { UI_STRINGS } from '../../i18n/ui-strings';

const TOOLS_DIR = path.resolve('src/tools');

function toolSources(): string[] {
  const out: string[] = [];
  (function walk(dir: string) {
    for (const f of fs.readdirSync(dir)) {
      const p = path.join(dir, f);
      if (fs.statSync(p).isDirectory()) walk(p);
      else if (p.endsWith('.tsx')) out.push(fs.readFileSync(p, 'utf8'));
    }
  })(TOOLS_DIR);
  return out;
}

/** Turn the source text of a single-quoted literal into its runtime value. */
const unescape = (literal: string) =>
  literal.replace(/\\(.)/g, (_, c: string) => ({ n: '\n', t: '\t' })[c as 'n' | 't'] ?? c);

/** Literal first arguments of tr('…') and msg('…'), plus preset `label: '…'` entries. */
function usedStrings(): string[] {
  const found = new Set<string>();
  for (const src of toolSources()) {
    for (const re of [/\btr\('((?:[^'\\]|\\.)*)'/g, /\bmsg\('((?:[^'\\]|\\.)*)'/g, /\blabel: '((?:[^'\\]|\\.)*)'/g]) {
      for (const m of src.matchAll(re)) found.add(unescape(m[1]));
    }
  }
  return [...found];
}

describe('i18n', () => {
  it('offers only Western European languages', () => {
    expect(SUPPORTED_LOCALES).toEqual(['en', 'fr', 'de', 'es', 'pt']);
    for (const code of SUPPORTED_LOCALES) expect(LOCALES[code].meta.dir).toBe('ltr');
  });

  it('has a translation row for every tr() string used by tools', () => {
    const missing = usedStrings().filter((s) => !(s in UI_STRINGS));
    expect(missing).toEqual([]);
  });

  it('keeps placeholders intact in every translation', () => {
    for (const [key, row] of Object.entries(UI_STRINGS)) {
      const placeholders = (key.match(/\{\w+\}/g) ?? []).sort();
      for (const value of Object.values(row)) {
        expect((value.match(/\{\w+\}/g) ?? []).sort(), `${key} → ${value}`).toEqual(placeholders);
      }
    }
  });

  it('contains no CJK, Arabic or other non-Latin scripts in any locale text', () => {
    // Arabic, Thai, Japanese kana, CJK ideographs, Korean Hangul
    const nonLatin = /[\u0600-\u06ff\u0e00-\u0e7f\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uac00-\ud7af]/;
    const all = JSON.stringify([LOCALES, UI_STRINGS]);
    expect(all.match(nonLatin)).toBeNull();
    for (const src of toolSources()) expect(src.match(nonLatin)).toBeNull();
  });

  it('translates with placeholders and falls back to English', () => {
    expect(translate('de', 'Matches ({count})', { count: 3 })).toBe('Treffer (3)');
    expect(translate('en', 'Matches ({count})', { count: 3 })).toBe('Matches (3)');
    expect(translate('fr', 'Not in the table')).toBe('Not in the table');
  });
});
