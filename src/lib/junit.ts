import { XMLParser } from 'fast-xml-parser';

export type CaseStatus = 'passed' | 'failed' | 'error' | 'skipped';

export interface TestCase {
  suite: string;
  name: string;
  classname: string;
  time: number;
  status: CaseStatus;
  message: string;
  details: string;
}

export interface TestSuite {
  name: string;
  time: number;
  cases: TestCase[];
}

export interface Totals {
  tests: number;
  passed: number;
  failed: number;
  errors: number;
  skipped: number;
  time: number;
}

export interface JunitReport {
  suites: TestSuite[];
  totals: Totals;
}

type Node = Record<string, unknown>;
const ARRAYS = new Set(['testsuite', 'testcase', 'failure', 'error', 'skipped']);

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  textNodeName: '#text',
  trimValues: true,
  parseAttributeValue: false,
  isArray: (name) => ARRAYS.has(name),
});

const text = (v: unknown): string => {
  if (typeof v === 'string') return v;
  if (typeof v === 'number') return String(v);
  if (v && typeof v === 'object' && '#text' in (v as Node)) return String((v as Node)['#text']);
  return '';
};
const attr = (n: Node, key: string) => (n[`@_${key}`] === undefined ? '' : String(n[`@_${key}`]));
const seconds = (n: Node) => {
  const t = Number(attr(n, 'time').replace(',', '.'));
  return Number.isFinite(t) ? t : 0;
};

function readCase(c: Node, suite: string): TestCase {
  const failure = (c.failure as Node[] | undefined)?.[0];
  const error = (c.error as Node[] | undefined)?.[0];
  const skipped = (c.skipped as Node[] | undefined)?.[0];
  const problem = failure ?? error ?? skipped;
  const status: CaseStatus = failure ? 'failed' : error ? 'error' : skipped !== undefined ? 'skipped' : 'passed';
  const problemNode = typeof problem === 'object' && problem ? problem : {};
  return {
    suite,
    name: attr(c, 'name'),
    classname: attr(c, 'classname'),
    time: seconds(c),
    status,
    message: attr(problemNode, 'message') || (typeof problem === 'string' ? problem : ''),
    details: text(problem),
  };
}

function collectSuites(node: Node, out: TestSuite[], parentName = '') {
  for (const s of (node.testsuite as Node[] | undefined) ?? []) {
    const name = attr(s, 'name') || parentName || 'Suite';
    const cases = ((s.testcase as Node[] | undefined) ?? []).map((c) => readCase(c, name));
    if (cases.length) out.push({ name, time: seconds(s), cases });
    collectSuites(s, out, name); // nested suites (Maven, pytest)
  }
}

export function parseJunit(xml: string): JunitReport {
  if (!xml.trim()) throw new Error('Empty input');
  let doc: Node;
  try {
    doc = parser.parse(xml) as Node;
  } catch (e) {
    throw new Error(`Invalid XML: ${e instanceof Error ? e.message : String(e)}`);
  }
  const suites: TestSuite[] = [];
  const root = (doc.testsuites as Node | undefined) ?? doc;
  collectSuites(typeof root === 'object' ? root : {}, suites);
  if (!suites.length) throw new Error('No <testsuite> with <testcase> elements found');

  const all = suites.flatMap((s) => s.cases);
  const count = (st: CaseStatus) => all.filter((c) => c.status === st).length;
  const suiteTime = suites.reduce((sum, s) => sum + s.time, 0);
  return {
    suites,
    totals: {
      tests: all.length,
      passed: count('passed'),
      failed: count('failed'),
      errors: count('error'),
      skipped: count('skipped'),
      time: suiteTime || all.reduce((sum, c) => sum + c.time, 0),
    },
  };
}

export function slowestCases(report: JunitReport, n = 5): TestCase[] {
  return report.suites.flatMap((s) => s.cases).sort((a, b) => b.time - a.time).slice(0, n);
}
