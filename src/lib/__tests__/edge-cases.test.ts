import { describe, expect, it } from 'vitest';
import { createRng } from '../mock-data';
import {
  IBAN_FORMATS,
  STRING_GROUPS,
  TEST_CARDS,
  formatIban,
  generateCard,
  generateIban,
  ibanValid,
  lengthBoundaries,
  luhnValid,
  numberBoundaries,
} from '../edge-cases';

describe('edge cases', () => {
  it('builds number boundaries and drops duplicates in tiny ranges', () => {
    expect(numberBoundaries(18, 65).map((r) => `${r.label}=${r.value}:${r.valid}`)).toEqual([
      'min - 1=17:false', 'min=18:true', 'min + 1=19:true', 'mid=41:true', 'max - 1=64:true', 'max=65:true', 'max + 1=66:false',
    ]);
    expect(numberBoundaries(5, 5).map((r) => r.value)).toEqual(['4', '5', '6']);
    expect(numberBoundaries(10, 1)).toEqual([]);
  });

  it('builds string length boundaries', () => {
    expect(lengthBoundaries(3, 10).map((r) => [r.value.length, r.valid])).toEqual([[2, false], [3, true], [10, true], [11, false]]);
    expect(lengthBoundaries(0, 2).map((r) => r.value.length)).toEqual([0, 2, 3]);
  });

  it('knows which public test cards pass Luhn', () => {
    for (const card of TEST_CARDS) expect(luhnValid(card.value), card.value).toBe(card.valid);
  });

  it('generates Luhn-valid cards for each brand', () => {
    const rnd = createRng(3);
    for (let i = 0; i < 50; i++) {
      const visa = generateCard('Visa', rnd);
      expect(visa).toMatch(/^4\d{15}$/);
      expect(luhnValid(visa)).toBe(true);
      const amex = generateCard('American Express', rnd);
      expect(amex).toMatch(/^3[47]\d{13}$/);
      expect(luhnValid(amex)).toBe(true);
    }
  });

  it('validates real-format IBANs and generates valid ones for every country', () => {
    expect(ibanValid('DE89 3704 0044 0532 0130 00')).toBe(true);
    expect(ibanValid('GB82 WEST 1234 5698 7654 32')).toBe(true);
    expect(ibanValid('PT50 0002 0123 1234 5678 9015 4')).toBe(true);
    expect(ibanValid('DE89 3704 0044 0532 0130 01')).toBe(false);
    expect(ibanValid('DE89 3704 0044 0532 0130')).toBe(false);
    const rnd = createRng(9);
    for (const country of Object.keys(IBAN_FORMATS)) {
      for (let i = 0; i < 20; i++) {
        const iban = generateIban(country, rnd);
        expect(ibanValid(iban), iban).toBe(true);
        expect(formatIban(iban).replace(/\s/g, '')).toBe(iban);
      }
    }
  });

  it('includes invisible characters as real code points', () => {
    const invisible = Object.fromEntries(STRING_GROUPS.invisible.map((v) => [v.label, v.value]));
    expect(invisible['zero-width space'].codePointAt(2)).toBe(0x200b);
    expect(invisible['right-to-left override']).toContain(String.fromCodePoint(0x202e));
    expect(STRING_GROUPS.long.find((v) => v.vars?.n === '65536')?.value).toHaveLength(65536);
    const unicode = Object.fromEntries(STRING_GROUPS.unicode.map((v) => [v.label, v.value]));
    expect(unicode['NFD (e + combining acute)'].normalize('NFC')).toBe(unicode.NFC);
  });
});
