import 'reflect-metadata';
import { describe, expect, it } from 'vitest';
import * as x509 from '@peculiar/x509';
import { filterLog, LEVELS, messageShape, normalizeLevel, parseLine, parseLog, summarizeLog, type Level } from '../logs';
import { compareEnv, looksLikePlaceholder, maskValue, parseDotenv } from '../dotenv';
import { chainProblems, decodeCertificates, splitPem } from '../x509';
import { analyzeCsv, detectDelimiter, isMixed, problemRowsCsv, valueType } from '../csv-stats';

describe('logs', () => {
  it('parses plain, JSON (pino) and logfmt lines', () => {
    expect(parseLine('2026-12-01T10:00:00.123Z ERROR [api] Payment failed for order 42', 1)).toMatchObject({
      level: 'error',
      time: '2026-12-01T10:00:00.123Z',
      message: '[api] Payment failed for order 42',
    });
    expect(parseLine('{"level":50,"time":1764583200000,"msg":"db timeout"}', 2)).toMatchObject({ level: 'error', message: 'db timeout', time: '2025-12-01T10:00:00.000Z' });
    expect(parseLine('{"severity":"WARNING","message":"slow query"}', 3)).toMatchObject({ level: 'warn', message: 'slow query' });
    expect(parseLine('time=2026-12-01T10:00:00Z level=info msg="user logged in" user=ana', 4)).toMatchObject({ level: 'info', message: 'user logged in', time: '2026-12-01T10:00:00Z' });
    expect(parseLine('Dec  1 10:00:00 host sshd[123]: Accepted publickey', 5)).toMatchObject({ level: 'unknown', time: 'Dec  1 10:00:00' });
    expect(normalizeLevel('CRITICAL')).toBe('fatal');
    expect(normalizeLevel(10)).toBe('trace');
  });

  it('attaches stack traces to the entry above', () => {
    const { entries } = parseLog('ERROR boom\n    at a (x.js:1)\n    at b (y.js:2)\nCaused by: other\nINFO ok\n\n');
    expect(entries).toHaveLength(2);
    expect(entries[0].raw.split('\n')).toHaveLength(4);
    expect(entries[1].line).toBe(5);
  });

  it('groups repeated errors by shape and counts levels', () => {
    const log = [
      'ERROR order 1001 failed for user 3f2b1c4d-1111-2222-3333-444455556666',
      'ERROR order 1002 failed for user 9a8b7c6d-1111-2222-3333-444455556666',
      'WARN cache miss "home"',
      'ERROR timeout after 3000 ms',
      'INFO started',
    ].join('\n');
    const s = summarizeLog(parseLog(log).entries);
    expect(s.counts.error).toBe(3);
    expect(s.counts.warn).toBe(1);
    expect(s.topErrors[0]).toMatchObject({ shape: 'order <n> failed for user <uuid>', count: 2 });
    expect(messageShape('[payments] Payment failed for order 7')).toBe(messageShape('Payment failed for order 8'));
    expect(messageShape('GET 10.0.0.1 took 12.5 ms id=0xdeadbeef "x"')).toBe('GET <ip> took <n> ms id=<hex> "…"');
  });

  it('filters by level, text and regex', () => {
    const { entries } = parseLog('ERROR a\nWARN b\nINFO c error-like');
    const all = new Set<Level>(LEVELS);
    expect(filterLog(entries, new Set<Level>(['error', 'warn']), '', false)).toHaveLength(2);
    expect(filterLog(entries, all, 'ERROR', false)).toHaveLength(2);
    expect(filterLog(entries, all, '^WARN', true)).toHaveLength(1);
    expect(() => filterLog(entries, all, '(', true)).toThrow();
  });
});

describe('dotenv', () => {
  const env = parseDotenv(`# comment
export API_URL=https://api.example.com
DB_PASSWORD="p@ss # not a comment"
MULTI="line1
line2"
SINGLE='raw \\n stays'
EMPTY=
TOKEN=abc # trailing comment
TOKEN=again
not a valid line
`);

  it('parses quotes, export, comments and multi-line values', () => {
    const map = Object.fromEntries(env.entries.map((e) => [e.key, e.value]));
    expect(map).toMatchObject({
      API_URL: 'https://api.example.com',
      DB_PASSWORD: 'p@ss # not a comment',
      MULTI: 'line1\nline2',
      SINGLE: 'raw \\n stays',
      EMPTY: '',
    });
    expect(env.duplicates).toEqual(['TOKEN']);
    expect(env.invalid).toEqual([{ line: 10, text: 'not a valid line' }]);
    expect(env.entries.find((e) => e.key === 'TOKEN')?.value).toBe('abc');
  });

  it('compares with the example and ignores placeholders', () => {
    const example = parseDotenv('API_URL=https://api.example.com\nDB_PASSWORD=changeme\nEMPTY=x\nREDIS_URL=\nLOG_LEVEL=info\n');
    const actual = parseDotenv('API_URL=https://staging.example.com\nDB_PASSWORD=secret123\nEMPTY=\nLOG_LEVEL=info\nDEBUG=true\n');
    expect(compareEnv(actual, example).map((r) => `${r.key}:${r.status}`)).toEqual([
      'REDIS_URL:missing',
      'EMPTY:empty',
      'DEBUG:extra',
      'API_URL:differs',
      'DB_PASSWORD:ok',
      'LOG_LEVEL:ok',
    ]);
    expect(looksLikePlaceholder('your_api_key_here')).toBe(true);
    expect(looksLikePlaceholder('<token>')).toBe(true);
    expect(looksLikePlaceholder('info')).toBe(false);
  });

  it('masks values but shows their length', () => {
    expect(maskValue('secret123')).toBe('•••••••• (9)');
    expect(maskValue('ab')).toBe('••• (2)');
    expect(maskValue('')).toBe('');
  });
});

describe('x509', () => {
  async function selfSigned(days: number, cn = 'devkit.test') {
    const alg = { name: 'ECDSA', namedCurve: 'P-256', hash: 'SHA-256' } as const;
    const keys = await crypto.subtle.generateKey(alg, true, ['sign', 'verify']);
    const now = Date.now();
    const cert = await x509.X509CertificateGenerator.createSelfSigned({
      serialNumber: '01ab',
      name: `CN=${cn}, O=DevKit`,
      notBefore: new Date(now - 86_400_000),
      notAfter: new Date(now + days * 86_400_000),
      keys,
      signingAlgorithm: alg,
      extensions: [
        new x509.BasicConstraintsExtension(true, undefined, true),
        new x509.SubjectAlternativeNameExtension([{ type: 'dns', value: cn }, { type: 'dns', value: `www.${cn}` }]),
      ],
    });
    return cert.toString('pem');
  }

  it('decodes subject, names, key, validity and fingerprints', async () => {
    const pem = await selfSigned(365);
    const [c] = await decodeCertificates(`some text\n${pem}\nmore text`);
    expect(c.subject).toBe('CN=devkit.test, O=DevKit');
    expect(c.names).toEqual(['dns:devkit.test', 'dns:www.devkit.test']);
    expect(c.key).toBe('ECDSA P-256');
    expect(c.signature).toMatch(/ECDSA/);
    expect(c.isCA).toBe(true);
    expect(c.selfSigned).toBe(true);
    expect(c.status).toBe('valid');
    expect(c.daysLeft).toBeGreaterThan(360);
    expect(c.sha256.split(':')).toHaveLength(32);
    expect(c.serial).toBe('01AB');
  });

  it('flags expiring and expired certificates', async () => {
    const pem = await selfSigned(10);
    expect((await decodeCertificates(pem))[0].status).toBe('expiring');
    const later = new Date(Date.now() + 20 * 86_400_000);
    expect((await decodeCertificates(pem, later))[0].status).toBe('expired');
  });

  it('reads DER bytes, splits chains and checks their order', async () => {
    const a = await selfSigned(100, 'a.test');
    const b = await selfSigned(100, 'b.test');
    expect(splitPem(`${a}\n${b}`)).toHaveLength(2);
    const certs = await decodeCertificates(`${a}\n${b}`);
    expect(chainProblems(certs)).toEqual([0]);
    const der = new Uint8Array(new x509.X509Certificate(a).rawData);
    expect((await decodeCertificates(der))[0].subject).toBe('CN=a.test, O=DevKit');
    await expect(decodeCertificates('nothing here')).rejects.toThrow(/No certificate/);
  });
});

describe('csv stats', () => {
  const csv = `id;name;email;age;active;signup
1;Ana;ana@example.com;34;true;2026-01-15
2;Lukas;lukas@example.com;29;false;2026-02-01
3;Léa;not-an-email;;yes;2026-03-10
1;Ana;ana@example.com;34;true;2026-01-15
4;Mateo;mateo@example.com;forty;no
`;

  it('detects the delimiter and infers column types', () => {
    expect(detectDelimiter(csv)).toBe(';');
    expect(detectDelimiter('a,b\n1,2')).toBe(',');
    expect(detectDelimiter('a\tb\n1\t2')).toBe('\t');
    const a = analyzeCsv(csv);
    const col = Object.fromEntries(a.columns.map((c) => [c.name, c]));
    expect(a.rowCount).toBe(5);
    expect(col.id).toMatchObject({ type: 'integer', min: 1, max: 4, distinct: 4 });
    expect(col.email.type).toBe('email');
    expect(isMixed(col.email)).toBe(true);
    expect(col.age).toMatchObject({ type: 'integer', empty: 1 });
    expect(isMixed(col.age)).toBe(true);
    expect(col.active.type).toBe('boolean');
    expect(col.signup).toMatchObject({ type: 'date', empty: 1 }); // the short last row has no signup
  });

  it('finds duplicate and ragged rows with row numbers', () => {
    const a = analyzeCsv(csv);
    expect(a.duplicates).toEqual([{ row: 5, firstSeen: 2 }]);
    expect(a.ragged).toEqual([{ row: 6, cells: 5 }]);
    expect(problemRowsCsv(a).split('\n')).toEqual(['row;id;name;email;age;active;signup', '5;1;Ana;ana@example.com;34;true;2026-01-15', '6;4;Mateo;mateo@example.com;forty;no']);
  });

  it('classifies values and handles decimals with commas', () => {
    expect(valueType('3,5')).toBe('decimal');
    expect(valueType('-12')).toBe('integer');
    expect(valueType('15/01/2026')).toBe('date');
    const a = analyzeCsv('price\n1\n2,5\n3.5', { delimiter: ';' });
    expect(a.columns[0]).toMatchObject({ type: 'decimal', min: 1, max: 3.5 });
    expect(() => analyzeCsv('')).toThrow(/empty/);
  });
});
