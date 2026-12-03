/** Structural JSON comparison: key order never matters, array order optionally. */

export type ChangeType = 'added' | 'removed' | 'changed';

export interface Change {
  path: string;
  type: ChangeType;
  before?: unknown;
  after?: unknown;
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const IDENT = /^[A-Za-z_$][\w$]*$/;
const keyPath = (base: string, key: string) => (IDENT.test(key) ? `${base}.${key}` : `${base}[${JSON.stringify(key)}]`);

/** Canonical JSON with sorted keys, so equal values compare equal regardless of key order. */
export function canonical(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(canonical).join(',')}]`;
  if (isObject(v)) return `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${canonical(v[k])}`).join(',')}}`;
  return JSON.stringify(v);
}

export function diffJson(a: unknown, b: unknown, opts: { ignoreArrayOrder?: boolean } = {}, path = '$'): Change[] {
  if (canonical(a) === canonical(b)) return [];

  if (isObject(a) && isObject(b)) {
    const changes: Change[] = [];
    const keys = [...new Set([...Object.keys(a), ...Object.keys(b)])];
    for (const k of keys) {
      const p = keyPath(path, k);
      if (!(k in b)) changes.push({ path: p, type: 'removed', before: a[k] });
      else if (!(k in a)) changes.push({ path: p, type: 'added', after: b[k] });
      else changes.push(...diffJson(a[k], b[k], opts, p));
    }
    return changes;
  }

  if (Array.isArray(a) && Array.isArray(b)) {
    if (opts.ignoreArrayOrder) {
      // Compare as multisets: report items that only exist on one side.
      const left = a.map(canonical);
      const right = b.map(canonical);
      const changes: Change[] = [];
      const remaining = [...right];
      left.forEach((c, i) => {
        const j = remaining.indexOf(c);
        if (j >= 0) remaining.splice(j, 1);
        else changes.push({ path: `${path}[${i}]`, type: 'removed', before: a[i] });
      });
      const used = new Set<number>();
      for (const c of remaining) {
        const idx = right.findIndex((r, k) => r === c && !used.has(k));
        used.add(idx);
        changes.push({ path: `${path}[${idx}]`, type: 'added', after: b[idx] });
      }
      return changes;
    }
    const changes: Change[] = [];
    const len = Math.max(a.length, b.length);
    for (let i = 0; i < len; i++) {
      const p = `${path}[${i}]`;
      if (i >= b.length) changes.push({ path: p, type: 'removed', before: a[i] });
      else if (i >= a.length) changes.push({ path: p, type: 'added', after: b[i] });
      else changes.push(...diffJson(a[i], b[i], opts, p));
    }
    return changes;
  }

  return [{ path, type: 'changed', before: a, after: b }];
}

export function summarizeChanges(changes: Change[]) {
  return {
    added: changes.filter((c) => c.type === 'added').length,
    removed: changes.filter((c) => c.type === 'removed').length,
    changed: changes.filter((c) => c.type === 'changed').length,
  };
}
