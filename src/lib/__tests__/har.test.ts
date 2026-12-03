import { describe, expect, it } from 'vitest';
import { entryToCurl, filterEntries, parseHar, summarize } from '../har';
import { parseCurl } from '../curl';

const har = JSON.stringify({
  log: {
    version: '1.2',
    entries: [
      {
        startedDateTime: '2026-12-01T10:00:00.000Z',
        time: 120,
        _resourceType: 'document',
        request: { method: 'GET', url: 'https://shop.test/', headers: [{ name: 'Accept', value: 'text/html' }] },
        response: { status: 200, statusText: 'OK', headers: [], content: { size: 5000, mimeType: 'text/html; charset=utf-8', text: '<html></html>' }, bodySize: 1800 },
      },
      {
        startedDateTime: '2026-12-01T10:00:00.200Z',
        time: 900,
        _resourceType: 'fetch',
        request: {
          method: 'POST',
          url: 'https://api.shop.test/cart?x=1',
          headers: [{ name: 'Content-Type', value: 'application/json' }, { name: ':authority', value: 'api.shop.test' }, { name: 'Cookie', value: "a='1'" }],
          postData: { mimeType: 'application/json', text: '{"sku":"PEN"}' },
        },
        response: {
          status: 500,
          statusText: 'Internal Server Error',
          headers: [{ name: 'Content-Type', value: 'application/json' }],
          content: { size: 30, mimeType: 'application/json', text: btoa('{"error":"boom"}'), encoding: 'base64' },
        },
      },
      {
        startedDateTime: '2026-12-01T10:00:00.300Z',
        time: 50,
        request: { method: 'GET', url: 'https://cdn.shop.test/logo.png', headers: [] },
        response: { status: 0, headers: [], content: { size: 0, mimeType: 'image/png' } },
      },
    ],
  },
});

describe('har', () => {
  const entries = parseHar(har);

  it('parses entries with types, sizes and decoded bodies', () => {
    expect(entries).toHaveLength(3);
    expect(entries[0]).toMatchObject({ method: 'GET', host: 'shop.test', path: '/', status: 200, type: 'document', size: 1800, mimeType: 'text/html' });
    expect(entries[1]).toMatchObject({ type: 'fetch', status: 500, requestBody: '{"sku":"PEN"}', responseBody: '{"error":"boom"}', size: 30 });
    expect(entries[2]).toMatchObject({ type: 'image', status: 0 });
  });

  it('filters by status class, failures, type and text', () => {
    expect(filterEntries(entries, { text: '', status: 'failed', type: 'all' }).map((e) => e.index)).toEqual([1, 2]);
    expect(filterEntries(entries, { text: '', status: '5xx', type: 'all' }).map((e) => e.index)).toEqual([1]);
    expect(filterEntries(entries, { text: 'cart', status: 'all', type: 'all' }).map((e) => e.index)).toEqual([1]);
    expect(filterEntries(entries, { text: 'post', status: 'all', type: 'all' }).map((e) => e.index)).toEqual([1]);
    expect(filterEntries(entries, { text: '', status: 'all', type: 'image' }).map((e) => e.index)).toEqual([2]);
  });

  it('summarizes requests, failures, bytes, duration and slowest', () => {
    const s = summarize(entries);
    expect(s).toMatchObject({ requests: 3, failed: 2, bytes: 1830, durationMs: 1100 });
    expect(s.slowest?.index).toBe(1);
    expect(summarize([])).toEqual({ requests: 0, failed: 0, bytes: 0, durationMs: 0 });
  });

  it('turns an entry into a curl command that parses back', () => {
    const cmd = entryToCurl(entries[1]);
    expect(cmd).not.toContain(':authority');
    const back = parseCurl(cmd);
    expect(back.method).toBe('POST');
    expect(back.url).toBe('https://api.shop.test/cart?x=1');
    expect(back.body).toBe('{"sku":"PEN"}');
    expect(back.headers).toContainEqual(['Cookie', "a='1'"]);
  });

  it('rejects files that are not HAR', () => {
    expect(() => parseHar('nope')).toThrow(/Not valid JSON/);
    expect(() => parseHar('{"log":{}}')).toThrow(/No log.entries/);
  });
});
