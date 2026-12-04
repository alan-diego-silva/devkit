import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { SUPPORTED_LOCALES, loadLocale, translate } from '../../i18n';
import { ALL_LOCALES as LOCALES } from '../../i18n/all-locales';
import { UI_STRINGS } from '../../i18n/ui-strings';

const TOOLS_DIR = path.resolve('src/tools');
const LIB_DIR = path.resolve('src/lib');

function sources(root: string): string[] {
  const out: string[] = [];
  (function walk(dir: string) {
    for (const f of fs.readdirSync(dir)) {
      const p = path.join(dir, f);
      if (f === '__tests__') continue;
      if (fs.statSync(p).isDirectory()) walk(p);
      else if (/\.tsx?$/.test(p)) out.push(fs.readFileSync(p, 'utf8'));
    }
  })(root);
  return out;
}

const toolSources = () => sources(TOOLS_DIR);

/** Turn the source text of a single-quoted literal into its runtime value. */
const unescape = (literal: string) =>
  literal.replace(/\\(.)/g, (_, c: string) => ({ n: '\n', t: '\t' })[c as 'n' | 't'] ?? c);

/** Literal first arguments of tr('…') and msg('…'), plus preset `label: '…'` entries. */
function usedStrings(): string[] {
  const found = new Set<string>();
  // Tools use tr()/msg(); lib modules may mark user-visible labels with msg().
  const TR = /\btr\('((?:[^'\\]|\\.)*)'/g;
  const MSG = /\bmsg\('((?:[^'\\]|\\.)*)'/g;
  const LABEL = /\blabel: '((?:[^'\\]|\\.)*)'/g;
  const TRN = /\btrn\('((?:[^'\\]|\\.)*)',\s*'((?:[^'\\]|\\.)*)'/g;
  for (const src of toolSources()) {
    for (const re of [TR, MSG, LABEL]) for (const m of src.matchAll(re)) found.add(unescape(m[1]));
    for (const m of src.matchAll(TRN)) [m[1], m[2]].forEach((s) => found.add(unescape(s)));
  }
  for (const src of sources(LIB_DIR)) for (const m of src.matchAll(MSG)) found.add(unescape(m[1]));
  return [...found];
}

describe('i18n', () => {
  it('offers only Western European languages', () => {
    expect(SUPPORTED_LOCALES).toEqual(['en', 'fr', 'de', 'es', 'pt']);
    for (const code of SUPPORTED_LOCALES) expect(LOCALES[code].meta.dir).toBe('ltr');
  });

  it('has no leftover translation rows from removed tools', () => {
    const used = new Set(usedStrings());
    expect(Object.keys(UI_STRINGS).filter((k) => !used.has(k))).toEqual([]);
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

  it('translates with placeholders and falls back to English', async () => {
    await loadLocale('de');
    expect(translate('de', 'Matches ({count})', { count: 3 })).toBe('Treffer (3)');
    expect(translate('en', 'Matches ({count})', { count: 3 })).toBe('Matches (3)');
    expect(translate('fr', 'Not in the table')).toBe('Not in the table');
  });
});
