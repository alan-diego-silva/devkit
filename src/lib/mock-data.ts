/**
 * Seeded fake-data generator. Same schema + seed always gives the same rows, so test fixtures are
 * reproducible. Data is invented and never belongs to real people.
 */

export const FIELD_TYPES = [
  'id',
  'uuid',
  'firstName',
  'lastName',
  'fullName',
  'email',
  'username',
  'phone',
  'int',
  'float',
  'boolean',
  'date',
  'datetime',
  'city',
  'country',
  'company',
  'jobTitle',
  'street',
  'zip',
  'url',
  'ipv4',
  'color',
  'word',
  'sentence',
  'enum',
] as const;

export type FieldType = (typeof FIELD_TYPES)[number];

export interface FieldSpec {
  name: string;
  type: FieldType;
  /** Numeric min/max for int/float, year range for date/datetime, values for enum. */
  args: string[];
}

export interface SchemaParseResult {
  fields: FieldSpec[];
  errors: string[];
}

const FIRST = ['Ana', 'Bruno', 'Carla', 'Daniel', 'Elena', 'Felix', 'Greta', 'Hugo', 'Inês', 'João', 'Klara', 'Lucas', 'Marie', 'Nina', 'Oscar', 'Paula', 'Rafael', 'Sofia', 'Thomas', 'Valentina', 'Mateo', 'Léa', 'Jonas', 'Lucía', 'Pedro', 'Emma', 'Noah', 'Chloé', 'Lars', 'Beatriz'];
const LAST = ['Silva', 'Müller', 'Martin', 'García', 'Rossi', 'Dubois', 'Schmidt', 'Fernández', 'Costa', 'Bernard', 'Weber', 'López', 'Santos', 'Moreau', 'Fischer', 'Martínez', 'Pereira', 'Laurent', 'Becker', 'Romero', 'Oliveira', 'Lefebvre', 'Wagner', 'Sánchez'];
const CITIES = ['Lisbon', 'Porto', 'Madrid', 'Barcelona', 'Paris', 'Lyon', 'Berlin', 'Munich', 'Hamburg', 'Vienna', 'Zurich', 'Amsterdam', 'Brussels', 'Rome', 'Milan', 'Dublin', 'London', 'São Paulo', 'Rio de Janeiro', 'Buenos Aires', 'Mexico City', 'Toronto', 'New York', 'Chicago'];
const COUNTRIES = ['Portugal', 'Spain', 'France', 'Germany', 'Austria', 'Switzerland', 'Netherlands', 'Belgium', 'Italy', 'Ireland', 'United Kingdom', 'Brazil', 'Argentina', 'Mexico', 'Canada', 'United States'];
const COMPANY_A = ['Blue', 'North', 'Bright', 'Iron', 'Green', 'Swift', 'Silver', 'Prime', 'Clear', 'Red'];
const COMPANY_B = ['Harbor', 'Peak', 'Field', 'Stone', 'Bridge', 'Wave', 'Forge', 'Path', 'Lake', 'Works'];
const COMPANY_SUFFIX = ['Ltd', 'GmbH', 'S.A.', 'SAS', 'Inc', 'Lda', 'BV', 'AG'];
const JOBS = ['QA Engineer', 'Software Engineer', 'Product Manager', 'Designer', 'Data Analyst', 'DevOps Engineer', 'Support Specialist', 'Engineering Manager', 'Test Automation Engineer', 'Frontend Developer', 'Backend Developer', 'Scrum Master'];
const STREETS = ['Main Street', 'Rua Augusta', 'Calle Mayor', 'Rue de la Paix', 'Hauptstraße', 'Station Road', 'Avenida Paulista', 'Via Roma', 'Kerkstraat', 'High Street'];
const WORDS = ['alpha', 'bravo', 'cache', 'delta', 'event', 'field', 'graph', 'hook', 'index', 'job', 'kernel', 'layer', 'module', 'node', 'order', 'patch', 'query', 'route', 'schema', 'token', 'update', 'value', 'widget', 'yield', 'zone'];
const DOMAINS = ['example.com', 'example.org', 'example.net', 'test.dev', 'mail.test'];

/** mulberry32: tiny, fast, good enough for test data. */
export function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const normalizeAscii = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').replace(/ß/g, 'ss').toLowerCase();

/**
 * Parse a schema with one field per line: `name: type` or `name: type(arg, arg)`.
 * Examples: `age: int(18, 99)`, `status: enum(active, banned)`, `signup: date(2020, 2026)`.
 */
export function parseSchema(text: string): SchemaParseResult {
  const fields: FieldSpec[] = [];
  const errors: string[] = [];
  text.split('\n').forEach((raw, i) => {
    const line = raw.replace(/#.*$/, '').trim();
    if (!line) return;
    const m = line.match(/^([A-Za-z_][\w-]*)\s*:\s*([A-Za-z][A-Za-z0-9]*)\s*(?:\((.*)\))?\s*$/);
    if (!m) {
      errors.push(`Line ${i + 1}: expected "name: type"`);
      return;
    }
    const [, name, rawType, rawArgs] = m;
    const type = FIELD_TYPES.find((t) => t.toLowerCase() === rawType.toLowerCase());
    if (!type) {
      errors.push(`Line ${i + 1}: unknown type "${rawType}"`);
      return;
    }
    const args = rawArgs ? rawArgs.split(',').map((a) => a.trim()).filter(Boolean) : [];
    if (type === 'enum' && args.length === 0) {
      errors.push(`Line ${i + 1}: enum needs values, e.g. enum(a, b)`);
      return;
    }
    fields.push({ name, type, args });
  });
  return { fields, errors };
}

export type Row = Record<string, string | number | boolean>;

export function generateRows(fields: FieldSpec[], count: number, seed: number): Row[] {
  const rnd = createRng(seed);
  const int = (min: number, max: number) => Math.floor(rnd() * (max - min + 1)) + min;
  const pick = <T,>(list: readonly T[]) => list[Math.floor(rnd() * list.length)];
  const hex = (n: number) => Array.from({ length: n }, () => Math.floor(rnd() * 16).toString(16)).join('');
  const num = (s: string | undefined, fallback: number) => {
    const v = Number(s);
    return s !== undefined && Number.isFinite(v) ? v : fallback;
  };

  const rows: Row[] = [];
  for (let i = 0; i < count; i++) {
    // Names are shared within a row so email/username match the person.
    const first = pick(FIRST);
    const last = pick(LAST);
    const row: Row = {};
    for (const f of fields) {
      const [a0, a1] = f.args;
      switch (f.type) {
        case 'id':
          row[f.name] = i + 1;
          break;
        case 'uuid':
          row[f.name] = `${hex(8)}-${hex(4)}-4${hex(3)}-${pick(['8', '9', 'a', 'b'])}${hex(3)}-${hex(12)}`;
          break;
        case 'firstName':
          row[f.name] = first;
          break;
        case 'lastName':
          row[f.name] = last;
          break;
        case 'fullName':
          row[f.name] = `${first} ${last}`;
          break;
        case 'email':
          row[f.name] = `${normalizeAscii(first)}.${normalizeAscii(last)}${int(1, 99)}@${pick(DOMAINS)}`;
          break;
        case 'username':
          row[f.name] = `${normalizeAscii(first)}_${normalizeAscii(last).slice(0, 4)}${int(10, 999)}`;
          break;
        case 'phone':
          row[f.name] = `+${pick(['351', '34', '33', '49', '39', '55', '1'])} ${int(200, 999)} ${int(100, 999)} ${int(100, 999)}`;
          break;
        case 'int':
          row[f.name] = int(num(a0, 0), num(a1, 1000));
          break;
        case 'float': {
          const min = num(a0, 0);
          const max = num(a1, 1000);
          row[f.name] = Math.round((min + rnd() * (max - min)) * 100) / 100;
          break;
        }
        case 'boolean':
          row[f.name] = rnd() < 0.5;
          break;
        case 'date':
        case 'datetime': {
          const from = Date.UTC(num(a0, 2020), 0, 1);
          const to = Date.UTC(num(a1, 2026), 11, 31, 23, 59, 59);
          const iso = new Date(from + Math.floor(rnd() * (to - from))).toISOString();
          row[f.name] = f.type === 'date' ? iso.slice(0, 10) : `${iso.slice(0, 19)}Z`;
          break;
        }
        case 'city':
          row[f.name] = pick(CITIES);
          break;
        case 'country':
          row[f.name] = pick(COUNTRIES);
          break;
        case 'company':
          row[f.name] = `${pick(COMPANY_A)}${pick(COMPANY_B)} ${pick(COMPANY_SUFFIX)}`;
          break;
        case 'jobTitle':
          row[f.name] = pick(JOBS);
          break;
        case 'street':
          row[f.name] = `${pick(STREETS)} ${int(1, 250)}`;
          break;
        case 'zip':
          row[f.name] = String(int(10000, 99999));
          break;
        case 'url':
          row[f.name] = `https://${pick(DOMAINS)}/${pick(WORDS)}/${int(1, 9999)}`;
          break;
        case 'ipv4':
          // Documentation ranges (RFC 5737) so generated addresses never hit real hosts.
          row[f.name] = `${pick(['192.0.2', '198.51.100', '203.0.113'])}.${int(1, 254)}`;
          break;
        case 'color':
          row[f.name] = `#${hex(6)}`;
          break;
        case 'word':
          row[f.name] = pick(WORDS);
          break;
        case 'sentence': {
          const words = Array.from({ length: int(5, 10) }, () => pick(WORDS)).join(' ');
          row[f.name] = `${words[0].toUpperCase()}${words.slice(1)}.`;
          break;
        }
        case 'enum':
          row[f.name] = pick(f.args);
          break;
      }
    }
    rows.push(row);
  }
  return rows;
}

const csvCell = (v: string | number | boolean) => {
  const s = String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export function rowsToCsv(rows: Row[], fields: FieldSpec[], delimiter = ','): string {
  const header = fields.map((f) => csvCell(f.name)).join(delimiter);
  const body = rows.map((r) => fields.map((f) => csvCell(r[f.name])).join(delimiter));
  return [header, ...body].join('\n');
}

const sqlIdent = (s: string) => `"${s.replace(/"/g, '""')}"`;
const sqlValue = (v: string | number | boolean) =>
  typeof v === 'number' ? String(v) : typeof v === 'boolean' ? (v ? 'TRUE' : 'FALSE') : `'${v.replace(/'/g, "''")}'`;

export function rowsToSql(rows: Row[], fields: FieldSpec[], table: string): string {
  if (!rows.length) return '';
  const cols = fields.map((f) => sqlIdent(f.name)).join(', ');
  const values = rows.map((r) => `  (${fields.map((f) => sqlValue(r[f.name])).join(', ')})`).join(',\n');
  return `INSERT INTO ${sqlIdent(table || 'test_data')} (${cols}) VALUES\n${values};`;
}
