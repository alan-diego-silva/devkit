import { describe, expect, it } from 'vitest';
import { parseJunit, slowestCases } from '../junit';

const REPORT = `<?xml version="1.0" encoding="UTF-8"?>
<testsuites name="jest tests" tests="5" failures="1" errors="1" time="3.2">
  <testsuite name="cart.test.ts" tests="3" time="1.5">
    <testcase classname="Cart" name="adds an item" time="0.2"/>
    <testcase classname="Cart" name="applies coupon" time="0.9">
      <failure message="expected 90 to be 81" type="AssertionError">AssertionError: expected 90 to be 81
    at cart.test.ts:42:7</failure>
    </testcase>
    <testcase classname="Cart" name="removes item" time="0.4"><skipped/></testcase>
  </testsuite>
  <testsuite name="api.test.ts" time="1.7">
    <testcase classname="API" name="GET /orders" time="1.1">
      <error message="ECONNREFUSED"/>
    </testcase>
    <testcase classname="API" name="POST /orders" time="0.6"/>
  </testsuite>
</testsuites>`;

describe('junit', () => {
  it('parses suites, cases, statuses and messages', () => {
    const r = parseJunit(REPORT);
    expect(r.suites.map((s) => [s.name, s.cases.length])).toEqual([['cart.test.ts', 3], ['api.test.ts', 2]]);
    expect(r.totals).toEqual({ tests: 5, passed: 2, failed: 1, errors: 1, skipped: 1, time: 3.2 });
    const failed = r.suites[0].cases[1];
    expect(failed).toMatchObject({ status: 'failed', message: 'expected 90 to be 81', classname: 'Cart', time: 0.9 });
    expect(failed.details).toContain('cart.test.ts:42:7');
    expect(r.suites[1].cases[0]).toMatchObject({ status: 'error', message: 'ECONNREFUSED' });
    expect(r.suites[0].cases[2].status).toBe('skipped');
  });

  it('accepts a single root testsuite and nested suites', () => {
    const single = parseJunit('<testsuite name="one"><testcase name="a" time="0,5"/></testsuite>');
    expect(single.totals).toMatchObject({ tests: 1, passed: 1, time: 0.5 });
    const nested = parseJunit('<testsuites><testsuite name="outer"><testsuite name="inner"><testcase name="x"/></testsuite></testsuite></testsuites>');
    expect(nested.suites.map((s) => s.name)).toEqual(['inner']);
  });

  it('lists the slowest cases', () => {
    expect(slowestCases(parseJunit(REPORT), 2).map((c) => c.name)).toEqual(['GET /orders', 'applies coupon']);
  });

  it('rejects empty or unrelated XML', () => {
    expect(() => parseJunit('')).toThrow(/Empty/);
    expect(() => parseJunit('<html><body/></html>')).toThrow(/No <testsuite>/);
  });
});
