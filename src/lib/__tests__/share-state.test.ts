import { describe, expect, it } from 'vitest';
import {
  addHistoryEntry,
  decodeShareHash,
  encodeShareHash,
  parseHistory,
  pickCompatible,
  summarizeValues,
  type HistoryEntry,
} from '../share-state';

describe('share links', () => {
  it('round-trips values through the fragment, including unicode and newlines', () => {
    const values = { input: '{"name":"Grüße 🚀"}\n\tline 2', indent: '4', sortKeys: true, count: 7 };
    const hash = encodeShareHash(values);
    expect(hash.startsWith('#s=')).toBe(true);
    expect(hash.slice(1)).not.toMatch(/[\s#&?]/);
    expect(decodeShareHash(hash)).toEqual(values);
  });

  it.each(['', '#', '#s=', '#s=not-valid-lz', '#/tool/jwt-decoder', '#other=abc'])('rejects %j', (hash) => {
    expect(decodeShareHash(hash)).toBeNull();
  });

  it('rejects fragments that decode to something other than an object', () => {
    expect(decodeShareHash(encodeShareHash([1, 2] as never))).toBeNull();
  });
});

describe('pickCompatible', () => {
  it('accepts values of the same type and rejects others', () => {
    expect(pickCompatible('abc', 'default')).toBe('abc');
    expect(pickCompatible(42, 'default')).toBe('default');
    expect(pickCompatible(true, false)).toBe(true);
    expect(pickCompatible('yes', false)).toBe(false);
    expect(pickCompatible(undefined, 5)).toBe(5);
    expect(pickCompatible(null, 5)).toBe(5);
    expect(pickCompatible({}, [1])).toEqual([1]);
  });

  it('merges objects key by key and ignores unknown keys', () => {
    const fallback = { length: 16, upper: true, symbols: false };
    expect(pickCompatible({ length: 32, upper: 'nope', evil: 1 }, fallback)).toEqual({
      length: 32,
      upper: true,
      symbols: false,
    });
  });
});

describe('history', () => {
  const v = (input: string) => ({ input });

  it('adds newest first and skips a repeat of the latest entry', () => {
    let list: HistoryEntry[] = [];
    list = addHistoryEntry(list, v('a'), 1);
    list = addHistoryEntry(list, v('b'), 2);
    const same = addHistoryEntry(list, v('b'), 3);
    expect(same).toBe(list);
    expect(list.map((e) => e.values.input)).toEqual(['b', 'a']);
  });

  it('moves an older duplicate to the top and caps the length', () => {
    let list: HistoryEntry[] = [];
    for (let i = 0; i < 25; i++) list = addHistoryEntry(list, v(String(i)), i);
    expect(list).toHaveLength(20);
    expect(list[0].values.input).toBe('24');
    list = addHistoryEntry(list, v('10'), 99);
    expect(list[0]).toEqual({ at: 99, values: v('10') });
    expect(list.filter((e) => e.values.input === '10')).toHaveLength(1);
  });

  it('parses stored history defensively', () => {
    expect(parseHistory(null)).toEqual([]);
    expect(parseHistory('not json')).toEqual([]);
    expect(parseHistory('{"a":1}')).toEqual([]);
    expect(parseHistory('[{"at":1,"values":{"x":1}},{"at":"bad"},null]')).toEqual([{ at: 1, values: { x: 1 } }]);
  });

  it('summarizes with the longest text value on one line', () => {
    expect(summarizeValues({ mode: 'pretty', input: '{\n  "a": 1\n}' })).toBe('{ "a": 1 }');
    expect(summarizeValues({ input: 'x'.repeat(200) }, 10)).toBe('xxxxxxxxx…');
    expect(summarizeValues({ count: 5 })).toBe('{"count":5}');
  });
});
