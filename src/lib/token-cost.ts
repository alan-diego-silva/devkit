/** Rough token and cost estimates for pasting text into an LLM. Prices are per million tokens. */

export interface ModelPrice {
  name: string;
  input: number;
  output: number;
}

/** Anthropic list prices (USD per 1M tokens) as of June 2026. Users can edit or add rows. */
export const DEFAULT_PRICES: ModelPrice[] = [
  { name: 'Claude Fable 5.1', input: 10, output: 50 },
  { name: 'Claude Opus 5.5', input: 4, output: 20 },
  { name: 'Claude Sonnet 5', input: 2, output: 10 },
  { name: 'Claude Haiku 4.5', input: 1, output: 5 },
];

export const PRICES_AS_OF = '2026-06';
export const PRICING_URL = 'https://www.anthropic.com/pricing';

export interface TextStats {
  characters: number;
  words: number;
  lines: number;
  /** Middle estimate; real tokenizers vary by model and language. */
  tokens: number;
  tokensLow: number;
  tokensHigh: number;
}

/**
 * Blend of two common rules of thumb: ~4 characters per token and ~0.75 words per token.
 * Code, non-English text and long numbers usually take more tokens, so the high end is wider.
 */
export function textStats(text: string): TextStats {
  const characters = [...text].length;
  const words = (text.match(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu) ?? []).length;
  const lines = text ? text.split('\n').length : 0;
  if (!characters) return { characters, words, lines, tokens: 0, tokensLow: 0, tokensHigh: 0 };
  const byChars = characters / 4;
  const byWords = words / 0.75;
  const symbols = (text.match(/[^\p{L}\p{N}\s]/gu) ?? []).length;
  const tokens = Math.max(1, Math.round((byChars + byWords) / 2 + symbols * 0.25));
  return {
    characters,
    words,
    lines,
    tokens,
    tokensLow: Math.max(1, Math.round(tokens * 0.8)),
    tokensHigh: Math.round(tokens * 1.35),
  };
}

export function costUsd(inputTokens: number, outputTokens: number, price: Pick<ModelPrice, 'input' | 'output'>): number {
  return (inputTokens * price.input + outputTokens * price.output) / 1_000_000;
}

/** Keep only well-formed rows (values may come from a share link or storage). */
export function sanitizePrices(value: unknown): ModelPrice[] {
  if (!Array.isArray(value)) return DEFAULT_PRICES;
  return value
    .filter(
      (p): p is ModelPrice =>
        typeof p === 'object' &&
        p !== null &&
        typeof (p as ModelPrice).name === 'string' &&
        Number.isFinite((p as ModelPrice).input) &&
        Number.isFinite((p as ModelPrice).output),
    )
    .map((p) => ({ name: p.name, input: Math.max(0, p.input), output: Math.max(0, p.output) }));
}

export function formatUsd(value: number, locale = 'en'): string {
  const digits = value === 0 ? 2 : value < 0.01 ? 5 : value < 1 ? 4 : 2;
  return new Intl.NumberFormat(locale, { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: digits }).format(value);
}
