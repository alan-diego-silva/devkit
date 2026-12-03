import { format, type SqlLanguage } from 'sql-formatter';

export const SQL_DIALECTS: Array<[SqlLanguage, string]> = [
  ['sql', 'Standard SQL'],
  ['postgresql', 'PostgreSQL'],
  ['mysql', 'MySQL'],
  ['mariadb', 'MariaDB'],
  ['sqlite', 'SQLite'],
  ['tsql', 'SQL Server (T-SQL)'],
  ['plsql', 'Oracle (PL/SQL)'],
  ['bigquery', 'BigQuery'],
  ['snowflake', 'Snowflake'],
  ['redshift', 'Redshift'],
];

export type KeywordCase = 'upper' | 'lower' | 'preserve';

export interface SqlOptions {
  dialect: SqlLanguage;
  keywordCase: KeywordCase;
  indent: number;
}

export function formatSql(sql: string, o: SqlOptions): string {
  if (!sql.trim()) return '';
  return format(sql, { language: o.dialect, keywordCase: o.keywordCase, tabWidth: o.indent, linesBetweenQueries: 1 });
}

/** One-line version for logs and code strings. Keeps string literals and quoted identifiers intact. */
export function minifySql(sql: string): string {
  let out = '';
  let quote: string | null = null;
  for (let i = 0; i < sql.length; i++) {
    const ch = sql[i];
    if (quote) {
      out += ch;
      if (ch === quote) {
        // A doubled quote ('it''s') is an escaped quote, not the end of the string.
        if (sql[i + 1] === quote) out += sql[++i];
        else quote = null;
      }
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') {
      quote = ch;
      out += ch;
    } else if (ch === '-' && sql[i + 1] === '-') {
      while (i < sql.length && sql[i] !== '\n') i++;
      if (!out.endsWith(' ')) out += ' ';
    } else if (ch === '/' && sql[i + 1] === '*') {
      const end = sql.indexOf('*/', i + 2);
      i = end === -1 ? sql.length : end + 1;
      if (!out.endsWith(' ')) out += ' ';
    } else if (/\s/.test(ch)) {
      if (!out.endsWith(' ')) out += ' ';
    } else out += ch;
  }
  return out.trim();
}
