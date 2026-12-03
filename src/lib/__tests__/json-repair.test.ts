import { describe, expect, it } from 'vitest';
import { repairJson } from '../json-repair';

const ok = (input: string) => {
  const r = repairJson(input);
  expect(r.error, `${input}\n→ ${r.output}`).toBeUndefined();
  return r;
};

describe('json repair', () => {
  it('leaves valid JSON untouched', () => {
    const r = ok('{"a":1,"b":[true,null]}');
    expect(r.fixes).toEqual([]);
    expect(r.value).toEqual({ a: 1, b: [true, null] });
  });

  it('strips code fences and surrounding chat text', () => {
    const r = ok('Sure! Here is the data:\n```json\n{"name": "Ana", "age": 30}\n```\nLet me know if you need more.');
    expect(r.value).toEqual({ name: 'Ana', age: 30 });
    expect(r.fixes).toEqual(expect.arrayContaining(['fences', 'surrounding-text']));
  });

  it('extracts JSON from prose without a fence', () => {
    expect(ok('The result is {"ok": true}. Hope that helps!').value).toEqual({ ok: true });
  });

  it('fixes JavaScript-style objects', () => {
    const r = ok(`{
      // user record
      name: 'Ana Silva',
      tags: ['qa', 'dev',],
      /* nested */ address: { city: "Lisbon", },
    }`);
    expect(r.value).toEqual({ name: 'Ana Silva', tags: ['qa', 'dev'], address: { city: 'Lisbon' } });
    expect(r.fixes).toEqual(expect.arrayContaining(['comments', 'unquoted-keys', 'single-quotes', 'trailing-commas']));
  });

  it('fixes curly quotes, Python literals and special numbers', () => {
    const r = ok('{“title”: “It’s fine”, "active": True, "deleted": None, "score": NaN}');
    expect(r.value).toEqual({ title: 'It’s fine', active: true, deleted: null, score: null });
    expect(r.fixes).toEqual(expect.arrayContaining(['smart-quotes', 'python-literals', 'special-numbers']));
  });

  it('escapes raw line breaks and inner double quotes inside strings', () => {
    const r = ok("{'text': 'line one\nshe said \"hi\"'}");
    expect(r.value).toEqual({ text: 'line one\nshe said "hi"' });
    expect(r.fixes).toContain('newlines-in-strings');
  });

  it('adds missing commas between items', () => {
    expect(ok('[1 2 3]').value).toEqual([1, 2, 3]);
    expect(ok('{"a": 1\n"b": 2}').value).toEqual({ a: 1, b: 2 });
    expect(ok('[{"a":1} {"a":2}]').value).toEqual([{ a: 1 }, { a: 2 }]);
  });

  it('closes output that was cut off', () => {
    const r = ok('{"items": [{"id": 1, "name": "Pen"}, {"id": 2, "name": "Penc');
    expect(r.value).toEqual({ items: [{ id: 1, name: 'Pen' }, { id: 2, name: 'Penc' }] });
    expect(r.fixes).toContain('truncated');
    expect(ok('{"a": 1, "b":').value).toEqual({ a: 1 });
    expect(ok('[1, 2,').value).toEqual([1, 2]);
  });

  it('quotes bare words used as values and normalizes odd numbers', () => {
    expect(ok('{status: active, ratio: .5, n: 3.}').value).toEqual({ status: 'active', ratio: 0.5, n: 3 });
  });

  it('reports what it cannot fix', () => {
    expect(repairJson('').error).toBeTruthy();
    expect(repairJson('{"a": }').error).toBeTruthy();
  });
});
