/** Infer TypeScript interfaces or Zod schemas from a JSON sample. */

export type Shape =
  | { kind: 'string' | 'number' | 'boolean' | 'null' | 'unknown' }
  | { kind: 'array'; of: Shape }
  | { kind: 'object'; hint: string; fields: Map<string, { shape: Shape; optional: boolean }> }
  | { kind: 'union'; options: Shape[] };

export function inferShape(value: unknown, hint = 'Root'): Shape {
  if (value === null) return { kind: 'null' };
  if (Array.isArray(value)) {
    const items = value.map((v) => inferShape(v, singular(hint)));
    return { kind: 'array', of: items.length ? items.reduce(mergeShapes) : { kind: 'unknown' } };
  }
  if (typeof value === 'object') {
    const fields = new Map<string, { shape: Shape; optional: boolean }>();
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      fields.set(k, { shape: inferShape(v, k), optional: false });
    }
    return { kind: 'object', hint, fields };
  }
  if (typeof value === 'string') return { kind: 'string' };
  if (typeof value === 'number') return { kind: 'number' };
  if (typeof value === 'boolean') return { kind: 'boolean' };
  return { kind: 'unknown' };
}

function mergeShapes(a: Shape, b: Shape): Shape {
  if (a.kind === 'unknown') return b;
  if (b.kind === 'unknown') return a;
  if (a.kind === 'object' && b.kind === 'object') {
    const fields = new Map<string, { shape: Shape; optional: boolean }>();
    for (const key of new Set([...a.fields.keys(), ...b.fields.keys()])) {
      const fa = a.fields.get(key);
      const fb = b.fields.get(key);
      if (fa && fb) fields.set(key, { shape: mergeShapes(fa.shape, fb.shape), optional: fa.optional || fb.optional });
      else fields.set(key, { shape: (fa ?? fb)!.shape, optional: true });
    }
    return { kind: 'object', hint: a.hint, fields };
  }
  if (a.kind === 'array' && b.kind === 'array') return { kind: 'array', of: mergeShapes(a.of, b.of) };
  if (a.kind === b.kind && a.kind !== 'union') return a;

  const options = [...(a.kind === 'union' ? a.options : [a]), ...(b.kind === 'union' ? b.options : [b])];
  const merged: Shape[] = [];
  for (const opt of options) {
    const same = merged.findIndex((m) => m.kind === opt.kind);
    if (same === -1) merged.push(opt);
    else merged[same] = mergeShapes(merged[same], opt);
  }
  return merged.length === 1 ? merged[0] : { kind: 'union', options: merged };
}

export function pascalCase(s: string): string {
  const words = s.replace(/([a-z0-9])([A-Z])/g, '$1 $2').split(/[^A-Za-z0-9]+/).filter(Boolean);
  const name = words.map((w) => w[0].toUpperCase() + w.slice(1)).join('');
  if (!name) return 'Item';
  return /^[0-9]/.test(name) ? `T${name}` : name;
}

function singular(s: string): string {
  if (/ies$/i.test(s) && s.length > 4) return s.slice(0, -3) + 'y';
  if (/(ss|us)$/i.test(s)) return s;
  if (/s$/i.test(s) && s.length > 3) return s.slice(0, -1);
  return `${s}Item`;
}

const IDENT = /^[A-Za-z_$][\w$]*$/;
const key = (k: string) => (IDENT.test(k) ? k : JSON.stringify(k));

/** Assign unique type names to every object shape, children before parents. */
function nameObjects(root: Shape, rootName: string): Array<{ name: string; shape: Extract<Shape, { kind: 'object' }> }> {
  const out: Array<{ name: string; shape: Extract<Shape, { kind: 'object' }> }> = [];
  const used = new Set<string>();
  const names = new Map<Shape, string>();

  const visit = (s: Shape, isRoot: boolean) => {
    if (s.kind === 'array') return visit(s.of, false);
    if (s.kind === 'union') return s.options.forEach((o) => visit(o, false));
    if (s.kind !== 'object') return;
    for (const f of s.fields.values()) visit(f.shape, false);
    let base = isRoot ? pascalCase(rootName) : pascalCase(s.hint);
    let name = base;
    for (let i = 2; used.has(name); i++) name = `${base}${i}`;
    base = name;
    used.add(name);
    names.set(s, name);
    out.push({ name, shape: s });
  };
  visit(root, true);
  return out.map((o) => ({ ...o, name: names.get(o.shape)! }));
}

export interface TypeOptions {
  rootName: string;
}

export function toTypeScript(value: unknown, { rootName }: TypeOptions): string {
  const root = inferShape(value, rootName);
  const objects = nameObjects(root, rootName);
  const nameOf = new Map(objects.map((o) => [o.shape as Shape, o.name]));

  const ts = (s: Shape): string => {
    switch (s.kind) {
      case 'object':
        return nameOf.get(s)!;
      case 'array': {
        const inner = ts(s.of);
        return s.of.kind === 'union' ? `Array<${inner}>` : `${inner}[]`;
      }
      case 'union':
        return s.options.map(ts).join(' | ');
      default:
        return s.kind;
    }
  };

  const blocks = objects.map(({ name, shape }) => {
    const lines = [...shape.fields].map(([k, f]) => `  ${key(k)}${f.optional ? '?' : ''}: ${ts(f.shape)};`);
    return `export interface ${name} {\n${lines.join('\n')}\n}`;
  });
  if (root.kind !== 'object') blocks.push(`export type ${pascalCase(rootName)} = ${ts(root)};`);
  return blocks.join('\n\n');
}

export function toZod(value: unknown, { rootName }: TypeOptions): string {
  const root = inferShape(value, rootName);
  const objects = nameObjects(root, rootName);
  const nameOf = new Map(objects.map((o) => [o.shape as Shape, `${o.name}Schema`]));

  const zod = (s: Shape): string => {
    switch (s.kind) {
      case 'object':
        return nameOf.get(s)!;
      case 'array':
        return `z.array(${zod(s.of)})`;
      case 'union': {
        const nonNull = s.options.filter((o) => o.kind !== 'null');
        const base = nonNull.length === 1 ? zod(nonNull[0]) : `z.union([${nonNull.map(zod).join(', ')}])`;
        return nonNull.length < s.options.length ? `${base}.nullable()` : base;
      }
      default:
        return `z.${s.kind}()`;
    }
  };

  const blocks = objects.map(({ name, shape }) => {
    const lines = [...shape.fields].map(([k, f]) => `  ${key(k)}: ${zod(f.shape)}${f.optional ? '.optional()' : ''},`);
    return `export const ${name}Schema = z.object({\n${lines.join('\n')}\n});\nexport type ${name} = z.infer<typeof ${name}Schema>;`;
  });
  if (root.kind !== 'object') {
    const n = pascalCase(rootName);
    blocks.push(`export const ${n}Schema = ${zod(root)};\nexport type ${n} = z.infer<typeof ${n}Schema>;`);
  }
  return `import { z } from 'zod';\n\n${blocks.join('\n\n')}`;
}
