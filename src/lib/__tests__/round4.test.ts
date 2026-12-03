import { describe, expect, it } from 'vitest';
import { formatSql, minifySql } from '../sql';
import { jsonToXml, xmlToJson } from '../xml-json';
import { canonical, diffJson, summarizeChanges } from '../json-diff';
import { buildUrl, parseUrl } from '../url-tools';
import { HTTP_STATUSES, findStatuses } from '../http-status';
import { inferRegex, testExamples } from '../regex-infer';

describe('sql', () => {
  it('formats with dialect, keyword case and indent', () => {
    expect(formatSql('select id,name from users where active=1 and age>18 order by name', { dialect: 'postgresql', keywordCase: 'upper', indent: 2 })).toBe(
      'SELECT\n  id,\n  name\nFROM\n  users\nWHERE\n  active = 1\n  AND age > 18\nORDER BY\n  name',
    );
    expect(formatSql('', { dialect: 'sql', keywordCase: 'upper', indent: 2 })).toBe('');
    expect(() => formatSql('select (', { dialect: 'sql', keywordCase: 'upper', indent: 2 })).toThrow();
  });

  it('minifies without touching strings and drops comments', () => {
    expect(minifySql("SELECT  a,\n  b -- note\nFROM t\nWHERE s = 'x  , y' /* c */ AND n = 'it''s'")).toBe(
      "SELECT a, b FROM t WHERE s = 'x  , y' AND n = 'it''s'",
    );
  });
});

describe('xml and json', () => {
  const xml = `<?xml version="1.0"?>
<order id="42" paid="true">
  <item sku="PEN">2</item>
  <item sku="INK">1</item>
  <note>gift</note>
</order>`;

  it('converts XML to JSON with attributes and typed values', () => {
    expect(xmlToJson(xml, { attributes: true, parseValues: true })).toEqual({
      order: {
        '@_id': 42,
        '@_paid': true,
        item: [{ '#text': 2, '@_sku': 'PEN' }, { '#text': 1, '@_sku': 'INK' }],
        note: 'gift',
      },
    });
    expect(xmlToJson(xml, { attributes: false, parseValues: false })).toEqual({ order: { item: ['2', '1'], note: 'gift' } });
  });

  it('reports XML errors with line numbers', () => {
    expect(() => xmlToJson('<a>\n<b></a>', { attributes: true, parseValues: true })).toThrow(/Line \d+/);
  });

  it('converts JSON to XML, wrapping several top-level keys in a root', () => {
    expect(jsonToXml({ order: { '@_id': 1, item: ['a', 'b'] } })).toBe(
      '<?xml version="1.0" encoding="UTF-8"?>\n<order id="1">\n  <item>a</item>\n  <item>b</item>\n</order>\n',
    );
    expect(jsonToXml({ a: 1, b: 2 })).toContain('<root>\n  <a>1</a>\n  <b>2</b>\n</root>');
    expect(() => jsonToXml({ '1bad': 1 })).toThrow(/not a valid XML element name/);
    expect(() => jsonToXml('text')).toThrow();
  });

  it('round-trips through JSON', () => {
    const back = jsonToXml(xmlToJson(xml, { attributes: true, parseValues: false }));
    expect(xmlToJson(back, { attributes: true, parseValues: true })).toEqual(xmlToJson(xml, { attributes: true, parseValues: true }));
  });
});

describe('json diff', () => {
  it('ignores key order', () => {
    expect(diffJson({ a: 1, b: { c: 2, d: 3 } }, { b: { d: 3, c: 2 }, a: 1 })).toEqual([]);
    expect(canonical({ b: 1, a: [{ y: 1, x: 2 }] })).toBe('{"a":[{"x":2,"y":1}],"b":1}');
  });

  it('reports added, removed and changed paths', () => {
    const changes = diffJson(
      { id: 1, name: 'Ana', tags: ['a', 'b'], 'odd key': 1, address: { city: 'Lisbon' } },
      { id: 2, name: 'Ana', tags: ['a'], address: { city: 'Lisbon', zip: '1000' } },
    );
    expect(changes).toEqual([
      { path: '$.id', type: 'changed', before: 1, after: 2 },
      { path: '$.tags[1]', type: 'removed', before: 'b' },
      { path: '$["odd key"]', type: 'removed', before: 1 },
      { path: '$.address.zip', type: 'added', after: '1000' },
    ]);
    expect(summarizeChanges(changes)).toEqual({ added: 1, removed: 2, changed: 1 });
  });

  it('optionally ignores array order', () => {
    expect(diffJson([1, 2, 3], [3, 1, 2], { ignoreArrayOrder: true })).toEqual([]);
    expect(diffJson([1, 2, 2], [2, 4, 1], { ignoreArrayOrder: true })).toEqual([
      { path: '$[2]', type: 'removed', before: 2 },
      { path: '$[1]', type: 'added', after: 4 },
    ]);
    expect(diffJson([1, 2], [2, 1])).toHaveLength(2);
  });

  it('treats type changes as changes', () => {
    expect(diffJson({ a: '1' }, { a: 1 })).toEqual([{ path: '$.a', type: 'changed', before: '1', after: 1 }]);
  });
});

describe('url tools', () => {
  it('parses every part and decodes values', () => {
    const r = parseUrl('https://ana:s%40fe@api.example.com:8443/v1/caf%C3%A9?q=hello%20world&tag=a&tag=b#top%20part');
    expect(r.parts).toEqual({
      protocol: 'https',
      username: 'ana',
      password: 's@fe',
      hostname: 'api.example.com',
      port: '8443',
      pathname: '/v1/café',
      hash: 'top part',
    });
    expect(r.params).toEqual([['q', 'hello world'], ['tag', 'a'], ['tag', 'b']]);
    expect(r.assumedScheme).toBe(false);
  });

  it('adds https when the scheme is missing and rejects garbage', () => {
    expect(parseUrl('example.com/path').assumedScheme).toBe(true);
    expect(() => parseUrl('')).toThrow();
    expect(() => parseUrl('http://')).toThrow();
  });

  it('rebuilds the URL with encoded parameters', () => {
    const { parts, params } = parseUrl('https://example.com/search?q=a');
    expect(buildUrl(parts, [...params, ['city', 'São Paulo'], ['', 'ignored']])).toBe('https://example.com/search?q=a&city=S%C3%A3o+Paulo');
    expect(buildUrl({ ...parts, pathname: '/new path', hash: 'x y' }, [])).toBe('https://example.com/new%20path#x%20y');
  });
});

describe('http status', () => {
  it('has unique codes in order', () => {
    const codes = HTTP_STATUSES.map((s) => s.code);
    expect(new Set(codes).size).toBe(codes.length);
    expect([...codes].sort((a, b) => a - b)).toEqual(codes);
  });

  it('searches by code prefix, name, explanation and class', () => {
    expect(findStatuses('42', null).map((s) => s.code)).toEqual([422, 425, 428, 429]);
    expect(findStatuses('gateway', null).map((s) => s.code)).toEqual([502, 504]);
    expect(findStatuses('', 3).every((s) => s.code >= 300 && s.code < 400)).toBe(true);
    expect(findStatuses('rate limit', null).map((s) => s.code)).toEqual([429]);
  });
});

describe('regex inference', () => {
  it('builds a single shape with exact or ranged lengths', () => {
    expect(inferRegex(['2024-01-15', '1999-12-31']).pattern).toBe('^\\d{4}-\\d{2}-\\d{2}$');
    expect(inferRegex(['AB-123', 'XY-9876']).pattern).toBe('^[A-Z]{2}-\\d{3,4}$');
    expect(inferRegex(['user@example.com', 'qa.team@test.dev']).pattern).toBe('^(?:[a-z]{4}@[a-z]{7}\\.[a-z]{3}|[a-z]{2}\\.[a-z]{4}@[a-z]{4}\\.[a-z]{3})$');
  });

  it('merges letter case when shapes differ only by case', () => {
    expect(inferRegex(['Lisbon', 'PORTO', 'madrid']).pattern).toBe('^[A-Za-z]{5,6}$');
  });

  it('tests positives and negatives', () => {
    const { pattern } = inferRegex(['PT-1234', 'DE-5678']);
    expect(testExamples(pattern, ['FR-0001', 'pt-1234', 'PT-12', 'PT-12345'])).toEqual([
      { value: 'FR-0001', matches: true },
      { value: 'pt-1234', matches: false },
      { value: 'PT-12', matches: false },
      { value: 'PT-12345', matches: false },
    ]);
    expect(inferRegex([]).pattern).toBe('');
    expect(inferRegex(['a1'], false).pattern).toBe('[a-z]\\d');
  });
});
