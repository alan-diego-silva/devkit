import Ajv, { type ErrorObject } from 'ajv';
import Ajv2020 from 'ajv/dist/2020';
import addFormats from 'ajv-formats';
import { inferShape, type Shape } from './json-to-types';

export type JsonSchema = Record<string, unknown>;

const DRAFT_07 = 'http://json-schema.org/draft-07/schema#';

function shapeToSchema(s: Shape): JsonSchema {
  switch (s.kind) {
    case 'object': {
      const properties: Record<string, JsonSchema> = {};
      const required: string[] = [];
      for (const [key, f] of s.fields) {
        properties[key] = shapeToSchema(f.shape);
        if (!f.optional) required.push(key);
      }
      return { type: 'object', properties, ...(required.length ? { required } : {}) };
    }
    case 'array':
      return s.of.kind === 'unknown' ? { type: 'array' } : { type: 'array', items: shapeToSchema(s.of) };
    case 'union': {
      const simple = s.options.every((o) => o.kind !== 'object' && o.kind !== 'array' && o.kind !== 'union');
      return simple ? { type: s.options.map((o) => o.kind) } : { anyOf: s.options.map(shapeToSchema) };
    }
    case 'unknown':
      return {};
    default:
      return { type: s.kind };
  }
}

/** Draft-07 schema describing a JSON sample. Array items are merged so optional keys leave `required`. */
export function generateSchema(value: unknown): JsonSchema {
  return { $schema: DRAFT_07, ...shapeToSchema(inferShape(value)) };
}

export interface SchemaError {
  path: string;
  message: string;
  keyword: string;
}

export interface ValidationResult {
  valid: boolean;
  errors: SchemaError[];
}

function describe(e: ErrorObject): SchemaError {
  const path = e.instancePath || '/';
  let message = e.message ?? 'is invalid';
  if (e.keyword === 'additionalProperties') message += `: "${(e.params as { additionalProperty: string }).additionalProperty}"`;
  if (e.keyword === 'enum') message += `: ${JSON.stringify((e.params as { allowedValues: unknown[] }).allowedValues)}`;
  return { path, message, keyword: e.keyword };
}

/** Validate with Ajv; draft 2020-12 schemas get the matching engine, everything else uses draft-07. */
export function validateJson(schema: JsonSchema, data: unknown): ValidationResult {
  const is2020 = typeof schema.$schema === 'string' && schema.$schema.includes('2020-12');
  const ajv = is2020 ? new Ajv2020({ allErrors: true, strict: false }) : new Ajv({ allErrors: true, strict: false });
  addFormats(ajv);
  const validate = ajv.compile(schema);
  const valid = validate(data) as boolean;
  return { valid, errors: (validate.errors ?? []).map(describe) };
}
