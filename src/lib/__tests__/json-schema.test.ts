import { describe, expect, it } from 'vitest';
import { generateSchema, validateJson } from '../json-schema';

describe('json schema', () => {
  const sample = {
    id: 1,
    email: 'ana@example.com',
    tags: ['a'],
    items: [{ sku: 'A', qty: 1 }, { sku: 'B', qty: 2, note: 'x' }],
    deleted: null as string | null,
  };

  it('generates a draft-07 schema with required keys and merged items', () => {
    expect(generateSchema(sample)).toEqual({
      $schema: 'http://json-schema.org/draft-07/schema#',
      type: 'object',
      properties: {
        id: { type: 'number' },
        email: { type: 'string' },
        tags: { type: 'array', items: { type: 'string' } },
        items: {
          type: 'array',
          items: {
            type: 'object',
            properties: { sku: { type: 'string' }, qty: { type: 'number' }, note: { type: 'string' } },
            required: ['sku', 'qty'],
          },
        },
        deleted: { type: 'null' },
      },
      required: ['id', 'email', 'tags', 'items', 'deleted'],
    });
    expect(generateSchema([1, 'a'])).toMatchObject({ type: 'array', items: { type: ['number', 'string'] } });
  });

  it('validates the sample against its own generated schema', () => {
    expect(validateJson(generateSchema(sample), sample)).toEqual({ valid: true, errors: [] });
  });

  it('reports every error with its path', () => {
    const schema = {
      type: 'object',
      properties: {
        email: { type: 'string', format: 'email' },
        age: { type: 'integer', minimum: 18 },
        role: { enum: ['admin', 'qa'] },
      },
      required: ['email', 'age'],
      additionalProperties: false,
    };
    const result = validateJson(schema, { email: 'nope', age: 12.5, role: 'boss', extra: 1 });
    expect(result.valid).toBe(false);
    const byPath = Object.fromEntries(result.errors.map((e) => [`${e.path}:${e.keyword}`, e.message]));
    expect(byPath['/email:format']).toMatch(/email/);
    expect(byPath['/age:type']).toMatch(/integer/);
    expect(byPath['/age:minimum']).toMatch(/18/);
    expect(byPath['/role:enum']).toContain('["admin","qa"]');
    expect(byPath['/:additionalProperties']).toContain('"extra"');
  });

  it('supports draft 2020-12 schemas', () => {
    const schema = { $schema: 'https://json-schema.org/draft/2020-12/schema', type: 'array', prefixItems: [{ type: 'string' }, { type: 'number' }] };
    expect(validateJson(schema, ['a', 1]).valid).toBe(true);
    expect(validateJson(schema, [1, 'a']).valid).toBe(false);
  });

  it('throws on an invalid schema', () => {
    expect(() => validateJson({ type: 'nonsense' }, 1)).toThrow();
  });
});
