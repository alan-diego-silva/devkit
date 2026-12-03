import { describe, expect, it } from 'vitest';
import { FIELD_TYPES, generateRows, parseSchema, rowsToCsv, rowsToSql } from '../mock-data';

describe('mock data', () => {
  it('parses fields, arguments and comments, and reports bad lines', () => {
    const { fields, errors } = parseSchema('id: id\nage: int(18, 99)  # adults\nstatus: enum(active, banned)\n\nbad line\nx: nope\ny: enum()');
    expect(fields).toEqual([
      { name: 'id', type: 'id', args: [] },
      { name: 'age', type: 'int', args: ['18', '99'] },
      { name: 'status', type: 'enum', args: ['active', 'banned'] },
    ]);
    expect(errors).toHaveLength(3);
    expect(errors[0]).toMatch(/Line 5/);
    expect(errors[1]).toMatch(/unknown type "nope"/);
  });

  it('is reproducible for the same seed and different for another', () => {
    const { fields } = parseSchema('name: fullName\nemail: email\nscore: float(0, 10)');
    expect(generateRows(fields, 5, 42)).toEqual(generateRows(fields, 5, 42));
    expect(generateRows(fields, 5, 42)).not.toEqual(generateRows(fields, 5, 43));
  });

  it('respects ranges, enums and formats', () => {
    const { fields } = parseSchema(
      'id: id\nage: int(18, 20)\nstatus: enum(a, b)\nuuid: uuid\nemail: email\nday: date(2024, 2024)\nip: ipv4\nok: boolean\nwhen: datetime',
    );
    const rows = generateRows(fields, 200, 7);
    rows.forEach((r, i) => {
      expect(r.id).toBe(i + 1);
      expect(r.age).toBeGreaterThanOrEqual(18);
      expect(r.age).toBeLessThanOrEqual(20);
      expect(['a', 'b']).toContain(r.status);
      expect(r.uuid).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
      expect(r.email).toMatch(/^[a-z]+\.[a-z]+\d+@[a-z.]+$/);
      expect(String(r.day).startsWith('2024-')).toBe(true);
      expect(r.ip).toMatch(/^(192\.0\.2|198\.51\.100|203\.0\.113)\.\d+$/);
      expect(typeof r.ok).toBe('boolean');
      expect(r.when).toMatch(/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/);
    });
  });

  it('generates every supported type without throwing', () => {
    const schema = FIELD_TYPES.map((t) => `f_${t}: ${t}${t === 'enum' ? '(x)' : ''}`).join('\n');
    const { fields, errors } = parseSchema(schema);
    expect(errors).toEqual([]);
    expect(Object.keys(generateRows(fields, 1, 1)[0])).toHaveLength(FIELD_TYPES.length);
  });

  it('exports CSV with quoting and SQL with escaping', () => {
    const fields = parseSchema('name: word\nnote: word\nn: int\nok: boolean').fields;
    const rows = [{ name: 'a,b', note: 'say "hi"', n: 3, ok: true }];
    expect(rowsToCsv(rows, fields)).toBe('name,note,n,ok\n"a,b","say ""hi""",3,true');
    expect(rowsToSql([{ name: "O'Neil", note: 'x', n: 3, ok: false }], fields, 'users')).toBe(
      `INSERT INTO "users" ("name", "note", "n", "ok") VALUES\n  ('O''Neil', 'x', 3, FALSE);`,
    );
    expect(rowsToSql([], fields, 'users')).toBe('');
  });
});
