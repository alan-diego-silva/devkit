import { describe, expect, it } from 'vitest';
import { DEFAULT_PRICES, costUsd, formatUsd, sanitizePrices, textStats } from '../token-cost';

describe('token cost', () => {
  it('estimates tokens within a plausible range', () => {
    expect(textStats('')).toEqual({ characters: 0, words: 0, lines: 0, tokens: 0, tokensLow: 0, tokensHigh: 0 });
    const prose = 'The quick brown fox jumps over the lazy dog. '.repeat(20).trim();
    const s = textStats(prose);
    expect(s.words).toBe(180);
    // Real tokenizers give roughly 200-260 tokens for this text.
    expect(s.tokens).toBeGreaterThan(180);
    expect(s.tokens).toBeLessThan(300);
    expect(s.tokensLow).toBeLessThan(s.tokens);
    expect(s.tokensHigh).toBeGreaterThan(s.tokens);
  });

  it('counts accented words and emoji as characters, not bytes', () => {
    const s = textStats('Olá, café com pão 🍞');
    expect(s.words).toBe(4);
    expect(s.characters).toBe(19);
    expect(s.lines).toBe(1);
  });

  it('computes cost per million tokens', () => {
    expect(costUsd(1_000_000, 0, { input: 4, output: 20 })).toBe(4);
    expect(costUsd(2000, 1000, { input: 4, output: 20 })).toBeCloseTo(0.028, 10);
  });

  it('keeps only well-formed price rows', () => {
    expect(sanitizePrices('nope')).toBe(DEFAULT_PRICES);
    expect(sanitizePrices([{ name: 'A', input: 1, output: 2 }, { name: 'B', input: 'x' }, null, { name: 'C', input: -3, output: 1 }])).toEqual([
      { name: 'A', input: 1, output: 2 },
      { name: 'C', input: 0, output: 1 },
    ]);
  });

  it('formats small amounts with enough precision', () => {
    expect(formatUsd(0)).toBe('$0.00');
    expect(formatUsd(0.00042)).toBe('$0.00042');
    expect(formatUsd(0.028)).toBe('$0.028');
    expect(formatUsd(12.5)).toBe('$12.50');
  });
});
