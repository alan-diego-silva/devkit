import { describe, expect, it } from 'vitest';
import { pascalCase, toTypeScript, toZod } from '../json-to-types';

const sample = {
  id: 1,
  name: 'Ana',
  tags: ['a', 'b'],
  address: { city: 'Lisbon', zip: '1000' },
  orders: [
    { id: 10, total: 9.5, coupon: null },
    { id: 11, total: 20, coupon: 'SAVE', note: 'gift' },
  ],
  'content-type': 'json',
};

describe('json to types', () => {
  it('generates nested interfaces with optional and nullable fields', () => {
    expect(toTypeScript(sample, { rootName: 'User' })).toBe(
      [
        'export interface Address {\n  city: string;\n  zip: string;\n}',
        'export interface Order {\n  id: number;\n  total: number;\n  coupon: null | string;\n  note?: string;\n}',
        'export interface User {\n  id: number;\n  name: string;\n  tags: string[];\n  address: Address;\n  orders: Order[];\n  "content-type": string;\n}',
      ].join('\n\n'),
    );
  });

  it('generates Zod schemas in dependency order', () => {
    const out = toZod(sample, { rootName: 'User' });
    expect(out.startsWith("import { z } from 'zod';")).toBe(true);
    expect(out).toContain('coupon: z.string().nullable(),');
    expect(out).toContain('note: z.string().optional(),');
    expect(out).toContain('orders: z.array(OrderSchema),');
    expect(out.indexOf('export const OrderSchema')).toBeLessThan(out.indexOf('export const UserSchema'));
    expect(out).toContain('export type User = z.infer<typeof UserSchema>;');
  });

  it('handles root arrays, mixed arrays, empty arrays and name clashes', () => {
    expect(toTypeScript([1, 'a'], { rootName: 'Data' })).toBe('export type Data = Array<number | string>;');
    expect(toTypeScript({ list: [] }, { rootName: 'Root' })).toBe('export interface Root {\n  list: unknown[];\n}');
    const clash = toTypeScript({ item: { a: 1 }, other: { item: { b: 2 } } }, { rootName: 'Root' });
    // First object found keeps the plain name; later ones get a number.
    expect(clash).toContain('export interface Item {\n  a: number;\n}');
    expect(clash).toContain('export interface Item2 {\n  b: number;\n}');
    expect(clash).toContain('item: Item2;');
  });

  it('builds PascalCase names', () => {
    expect(pascalCase('user_profile')).toBe('UserProfile');
    expect(pascalCase('createdAt')).toBe('CreatedAt');
    expect(pascalCase('2fa-codes')).toBe('T2faCodes');
    expect(pascalCase('---')).toBe('Item');
  });
});
