/** Edge-case values testers reach for: boundaries, test cards, IBANs, tricky strings, dates and emails. */
import { msg } from '../i18n/msg';

export interface EdgeValue {
  value: string;
  /** Short label, e.g. "min - 1" or "Visa". Descriptive labels are marked with msg() and may use {placeholders}. */
  label: string;
  vars?: Record<string, string | number>;
  /** Whether a correct implementation should accept the value. Undefined when it depends on the rules. */
  valid?: boolean;
}

const cp = (...points: number[]) => String.fromCodePoint(...points);

// ---------- Boundaries ----------

export function numberBoundaries(min: number, max: number): EdgeValue[] {
  if (!Number.isFinite(min) || !Number.isFinite(max) || min > max) return [];
  const mid = Math.floor((min + max) / 2);
  const rows: EdgeValue[] = [
    { label: 'min - 1', value: String(min - 1), valid: false },
    { label: 'min', value: String(min), valid: true },
    { label: 'min + 1', value: String(min + 1), valid: true },
    { label: 'mid', value: String(mid), valid: true },
    { label: 'max - 1', value: String(max - 1), valid: true },
    { label: 'max', value: String(max), valid: true },
    { label: 'max + 1', value: String(max + 1), valid: false },
  ];
  // Drop duplicates for tiny ranges (min === max etc.), keeping the first label.
  return rows.filter((r, i) => rows.findIndex((o) => o.value === r.value) === i);
}

export function lengthBoundaries(minLen: number, maxLen: number, char = 'a'): EdgeValue[] {
  if (!Number.isInteger(minLen) || !Number.isInteger(maxLen) || minLen < 0 || minLen > maxLen) return [];
  const rows: EdgeValue[] = [];
  if (minLen > 0) rows.push({ label: msg('length {n}'), vars: { n: minLen - 1 }, value: char.repeat(minLen - 1), valid: false });
  rows.push({ label: msg('length {n}'), vars: { n: minLen }, value: char.repeat(minLen), valid: true });
  if (maxLen !== minLen) rows.push({ label: msg('length {n}'), vars: { n: maxLen }, value: char.repeat(maxLen), valid: true });
  rows.push({ label: msg('length {n}'), vars: { n: maxLen + 1 }, value: char.repeat(maxLen + 1), valid: false });
  return rows;
}

// ---------- Cards (Luhn) ----------

export function luhnValid(number: string): boolean {
  const digits = number.replace(/[\s-]/g, '');
  if (!/^\d{12,19}$/.test(digits)) return false;
  let sum = 0;
  for (let i = 0; i < digits.length; i++) {
    let d = Number(digits[digits.length - 1 - i]);
    if (i % 2 === 1) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
  }
  return sum % 10 === 0;
}

function luhnCheckDigit(partial: string): string {
  for (let d = 0; d <= 9; d++) if (luhnValid(partial + d)) return String(d);
  throw new Error('unreachable');
}

/** Public test numbers documented by payment providers; they never charge real money. */
export const TEST_CARDS: EdgeValue[] = [
  { label: 'Visa', value: '4111 1111 1111 1111', valid: true },
  { label: 'Visa', value: '4242 4242 4242 4242', valid: true },
  { label: 'Mastercard', value: '5555 5555 5555 4444', valid: true },
  { label: msg('Mastercard (2-series)'), value: '2223 0031 2200 3222', valid: true },
  { label: 'American Express', value: '3782 822463 10005', valid: true },
  { label: 'Discover', value: '6011 1111 1111 1117', valid: true },
  { label: 'JCB', value: '3530 1113 3330 0000', valid: true },
  { label: 'Diners Club', value: '3056 9300 0902 0004', valid: true },
  { label: msg('Luhn fails'), value: '4111 1111 1111 1112', valid: false },
  { label: msg('Too short'), value: '4111 1111 111', valid: false },
];

const BRANDS: Record<string, { prefixes: string[]; length: number }> = {
  Visa: { prefixes: ['4'], length: 16 },
  Mastercard: { prefixes: ['51', '52', '53', '54', '55'], length: 16 },
  'American Express': { prefixes: ['34', '37'], length: 15 },
};

export function generateCard(brand: keyof typeof BRANDS, rnd: () => number): string {
  const { prefixes, length } = BRANDS[brand];
  let body = prefixes[Math.floor(rnd() * prefixes.length)];
  while (body.length < length - 1) body += Math.floor(rnd() * 10);
  return body + luhnCheckDigit(body);
}

// ---------- IBAN (mod 97) ----------

/** BBAN layout per country: a = letter, n = digit, c = letter or digit (digits used). */
export const IBAN_FORMATS: Record<string, string> = {
  DE: 'nnnnnnnnnnnnnnnnnn',
  FR: 'nnnnnnnnnnccccccccccccc'.replace(/c/g, 'n'),
  ES: 'nnnnnnnnnnnnnnnnnnnn',
  PT: 'nnnnnnnnnnnnnnnnnnnnn',
  IT: 'annnnnnnnnnnnnnnnnnnnnn',
  NL: 'aaaannnnnnnnnn',
  BE: 'nnnnnnnnnnnn',
  AT: 'nnnnnnnnnnnnnnnn',
  CH: 'nnnnnnnnnnnnnnnnn',
  GB: 'aaaannnnnnnnnnnnnn',
  IE: 'aaaannnnnnnnnnnnnn',
};

function mod97(numeric: string): number {
  let rest = 0;
  for (let i = 0; i < numeric.length; i += 7) rest = Number(String(rest) + numeric.slice(i, i + 7)) % 97;
  return rest;
}

const toNumeric = (s: string) => s.replace(/[A-Z]/g, (ch) => String(ch.charCodeAt(0) - 55));

export function ibanValid(iban: string): boolean {
  const s = iban.replace(/\s/g, '').toUpperCase();
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{8,30}$/.test(s)) return false;
  const format = IBAN_FORMATS[s.slice(0, 2)];
  if (format && s.length !== format.length + 4) return false;
  return mod97(toNumeric(s.slice(4) + s.slice(0, 4))) === 1;
}

export function generateIban(country: string, rnd: () => number): string {
  const format = IBAN_FORMATS[country];
  if (!format) throw new Error(`Unsupported country ${country}`);
  const bban = [...format].map((c) => (c === 'a' ? String.fromCharCode(65 + Math.floor(rnd() * 26)) : String(Math.floor(rnd() * 10)))).join('');
  const check = 98 - mod97(toNumeric(`${bban}${country}00`));
  return `${country}${String(check).padStart(2, '0')}${bban}`;
}

export const formatIban = (iban: string) => iban.replace(/(.{4})/g, '$1 ').trim();

// ---------- Strings ----------

export type StringGroup = 'whitespace' | 'unicode' | 'invisible' | 'injection' | 'special' | 'long';

export const STRING_GROUPS: Record<StringGroup, EdgeValue[]> = {
  whitespace: [
    { label: msg('empty'), value: '' },
    { label: msg('single space'), value: ' ' },
    { label: msg('tab'), value: '\t' },
    { label: msg('newline'), value: '\n' },
    { label: msg('leading spaces'), value: '   value' },
    { label: msg('trailing spaces'), value: 'value   ' },
    { label: msg('CRLF inside'), value: 'line1\r\nline2' },
  ],
  unicode: [
    { label: msg('accents'), value: 'Ünïcödé çàé ñ ß' },
    { label: msg('NFD (e + combining acute)'), value: `Jose${cp(0x301)}` },
    { label: 'NFC', value: 'José' },
    { label: msg('stacked combining marks'), value: `Z${cp(0x30d, 0x30e, 0x304, 0x305)}a${cp(0x33f, 0x311, 0x306)}l${cp(0x310, 0x352)}g${cp(0x357, 0x351)}o` },
    { label: msg('emoji'), value: '👍🎉🚀' },
    { label: msg('emoji with skin tone'), value: `👋${cp(0x1f3fd)}` },
    { label: msg('ZWJ family emoji'), value: cp(0x1f468, 0x200d, 0x1f469, 0x200d, 0x1f467) },
    { label: msg('flag'), value: cp(0x1f1e7, 0x1f1f7) },
    { label: msg('astral plane (outside BMP)'), value: cp(0x1d400, 0x1d401, 0x1d402) },
  ],
  invisible: [
    { label: msg('zero-width space'), value: `ab${cp(0x200b)}cd` },
    { label: msg('non-breaking space'), value: `10${cp(0xa0)}EUR` },
    { label: msg('soft hyphen'), value: `pass${cp(0xad)}word` },
    { label: msg('byte order mark'), value: `${cp(0xfeff)}value` },
    { label: msg('right-to-left override'), value: `invoice${cp(0x202e)}fdp.exe` },
    { label: msg('null character'), value: `ab${cp(0)}cd` },
  ],
  injection: [
    { label: msg('SQL quote'), value: "' OR '1'='1" },
    { label: msg('SQL statement'), value: "'; DROP TABLE users;--" },
    { label: msg('HTML script'), value: '<script>alert(1)</script>' },
    { label: msg('HTML attribute'), value: '"><img src=x onerror=alert(1)>' },
    { label: msg('template expression'), value: '{{7*7}} ${7*7} <%= 7*7 %>' },
    { label: msg('path traversal'), value: '../../../etc/passwd' },
    { label: msg('format string'), value: '%s%s%s%n' },
    { label: msg('CSV formula'), value: '=HYPERLINK("http://example.com")' },
  ],
  special: [
    { label: 'null', value: 'null' },
    { label: 'undefined', value: 'undefined' },
    { label: 'NaN', value: 'NaN' },
    { label: msg('boolean text'), value: 'false' },
    { label: msg('negative zero'), value: '-0' },
    { label: msg('leading zeros'), value: '007' },
    { label: msg('float overflow'), value: '1e309' },
    { label: msg('beyond safe integer'), value: '9007199254740993' },
    { label: msg('int32 underflow'), value: '-2147483649' },
    { label: msg('decimal comma'), value: '1,5' },
  ],
  long: [
    { label: msg('{n} characters'), vars: { n: '255' }, value: 'x'.repeat(255) },
    { label: msg('{n} characters'), vars: { n: '256' }, value: 'x'.repeat(256) },
    { label: msg('{n} characters'), vars: { n: '1024' }, value: 'x'.repeat(1024) },
    { label: msg('{n} characters'), vars: { n: '65536' }, value: 'x'.repeat(65536) },
    { label: msg('one long word (no spaces)'), value: 'Supercalifragilisticexpialidocious'.repeat(8) },
  ],
};

// ---------- Dates & emails ----------

export const DATE_CASES: EdgeValue[] = [
  { label: msg('leap day'), value: '2024-02-29', valid: true },
  { label: msg('not a leap year'), value: '2023-02-29', valid: false },
  { label: msg('century, not leap'), value: '2100-02-29', valid: false },
  { label: msg('leap century'), value: '2000-02-29', valid: true },
  { label: msg('month 13'), value: '2026-13-01', valid: false },
  { label: msg('day 0'), value: '2026-01-00', valid: false },
  { label: msg('Unix epoch'), value: '1970-01-01T00:00:00Z', valid: true },
  { label: msg('before epoch'), value: '1969-12-31T23:59:59Z', valid: true },
  { label: msg('32-bit overflow (Y2038)'), value: '2038-01-19T03:14:08Z', valid: true },
  { label: msg('far future'), value: '9999-12-31', valid: true },
  { label: msg('year 1'), value: '0001-01-01', valid: true },
  { label: msg('EU DST gap (does not exist locally)'), value: '2026-03-29T02:30:00 Europe/Lisbon', valid: false },
  { label: msg('EU DST overlap (happens twice)'), value: '2026-10-25T01:30:00 Europe/Lisbon' },
  { label: msg('leap second'), value: '2016-12-31T23:59:60Z' },
  { label: msg('offset +14:00'), value: '2026-01-01T00:00:00+14:00', valid: true },
  { label: msg('end of month 31 → 30'), value: '2026-04-31', valid: false },
];

export const EMAIL_CASES: EdgeValue[] = [
  { label: msg('plus addressing'), value: 'ana+test@example.com', valid: true },
  { label: msg('subdomain'), value: 'first.last@mail.example.co.uk', valid: true },
  { label: msg('apostrophe'), value: "o'brien@example.com", valid: true },
  { label: msg('long TLD'), value: 'qa@example.technology', valid: true },
  { label: msg('digits only local part'), value: '1234567890@example.com', valid: true },
  { label: msg('quoted local part'), value: '"john doe"@example.com', valid: true },
  { label: msg('IP literal'), value: 'user@[192.0.2.1]', valid: true },
  { label: msg('internationalized domain'), value: 'ana@exämple.de', valid: true },
  { label: msg('missing @'), value: 'plainaddress', valid: false },
  { label: msg('missing local part'), value: '@example.com', valid: false },
  { label: msg('missing domain'), value: 'ana@', valid: false },
  { label: msg('double dot'), value: 'ana..silva@example.com', valid: false },
  { label: msg('leading dot'), value: '.ana@example.com', valid: false },
  { label: msg('space'), value: 'ana silva@example.com', valid: false },
  { label: msg('two @'), value: 'ana@silva@example.com', valid: false },
  { label: msg('domain starts with hyphen'), value: 'ana@-example.com', valid: false },
];
