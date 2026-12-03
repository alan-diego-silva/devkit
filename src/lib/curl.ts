/** Parse a curl command line and turn it into fetch, axios or Python requests code. */

export interface CurlRequest {
  method: string;
  url: string;
  headers: Array<[string, string]>;
  body?: string;
  form?: Array<[string, string]>;
  warnings: string[];
}

/** Split a command line like a POSIX shell (plus Windows `^` line continuations). */
export function tokenize(command: string): string[] {
  const src = command.replace(/\\\r?\n/g, ' ').replace(/\^\r?\n/g, ' ');
  const tokens: string[] = [];
  let cur = '';
  let inToken = false;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (c === "'" ) {
      const end = src.indexOf("'", i + 1);
      if (end === -1) throw new Error('Unclosed single quote');
      cur += src.slice(i + 1, end);
      i = end;
      inToken = true;
    } else if (c === '$' && src[i + 1] === "'") {
      // ANSI-C quoting: $'line\nbreak'
      let j = i + 2;
      for (; j < src.length && src[j] !== "'"; j++) {
        if (src[j] === '\\' && j + 1 < src.length) {
          const n = src[++j];
          cur += n === 'n' ? '\n' : n === 't' ? '\t' : n === 'r' ? '\r' : n;
        } else cur += src[j];
      }
      if (j >= src.length) throw new Error('Unclosed $\' quote');
      i = j;
      inToken = true;
    } else if (c === '"') {
      let j = i + 1;
      for (; j < src.length && src[j] !== '"'; j++) {
        if (src[j] === '\\' && '"\\$`'.includes(src[j + 1])) cur += src[++j];
        else cur += src[j];
      }
      if (j >= src.length) throw new Error('Unclosed double quote');
      i = j;
      inToken = true;
    } else if (c === '\\' && i + 1 < src.length) {
      cur += src[++i];
      inToken = true;
    } else if (/\s/.test(c)) {
      if (inToken) tokens.push(cur);
      cur = '';
      inToken = false;
    } else {
      cur += c;
      inToken = true;
    }
  }
  if (inToken) tokens.push(cur);
  return tokens;
}

const WITH_VALUE: Record<string, string> = {
  '-X': 'request', '--request': 'request',
  '-H': 'header', '--header': 'header',
  '-d': 'data', '--data': 'data', '--data-raw': 'data', '--data-ascii': 'data', '--data-binary': 'data',
  '--data-urlencode': 'data-urlencode',
  '--json': 'json',
  '-u': 'user', '--user': 'user',
  '-b': 'cookie', '--cookie': 'cookie',
  '-A': 'user-agent', '--user-agent': 'user-agent',
  '-e': 'referer', '--referer': 'referer',
  '-F': 'form', '--form': 'form',
  '--url': 'url',
  // Accepted but irrelevant for code generation.
  '-o': 'ignore', '--output': 'ignore', '-m': 'ignore', '--max-time': 'ignore', '--connect-timeout': 'ignore',
  '--retry': 'ignore', '-w': 'ignore', '--write-out': 'ignore', '-x': 'ignore', '--proxy': 'ignore',
};
const FLAGS: Record<string, string> = {
  '-G': 'get', '--get': 'get', '-I': 'head', '--head': 'head',
  '-L': 'ignore', '--location': 'ignore', '-k': 'ignore', '--insecure': 'ignore', '-s': 'ignore', '--silent': 'ignore',
  '-S': 'ignore', '--show-error': 'ignore', '-v': 'ignore', '--verbose': 'ignore', '-i': 'ignore', '--include': 'ignore',
  '--compressed': 'ignore', '-f': 'ignore', '--fail': 'ignore', '-N': 'ignore', '--no-buffer': 'ignore',
};

const hasHeader = (headers: Array<[string, string]>, name: string) =>
  headers.some(([k]) => k.toLowerCase() === name.toLowerCase());

const base64 = (s: string) => btoa(String.fromCharCode(...new TextEncoder().encode(s)));

export function parseCurl(command: string): CurlRequest {
  const tokens = tokenize(command.trim());
  if (tokens[0] === 'curl') tokens.shift();
  if (!tokens.length) throw new Error('Paste a curl command');

  const req: CurlRequest = { method: '', url: '', headers: [], warnings: [] };
  const data: string[] = [];
  let forceGet = false;
  let head = false;

  const apply = (kind: string, value: string) => {
    switch (kind) {
      case 'request':
        req.method = value.toUpperCase();
        break;
      case 'header': {
        const idx = value.indexOf(':');
        if (idx > 0) req.headers.push([value.slice(0, idx).trim(), value.slice(idx + 1).trim()]);
        break;
      }
      case 'data':
        data.push(value.startsWith('@') ? (req.warnings.push(`File upload not supported: ${value}`), '') : value);
        break;
      case 'data-urlencode': {
        const eq = value.indexOf('=');
        data.push(eq >= 0 ? `${value.slice(0, eq)}=${encodeURIComponent(value.slice(eq + 1))}` : encodeURIComponent(value));
        break;
      }
      case 'json':
        data.push(value);
        if (!hasHeader(req.headers, 'Content-Type')) req.headers.push(['Content-Type', 'application/json']);
        if (!hasHeader(req.headers, 'Accept')) req.headers.push(['Accept', 'application/json']);
        break;
      case 'user':
        req.headers.push(['Authorization', `Basic ${base64(value)}`]);
        break;
      case 'cookie':
        req.headers.push(['Cookie', value]);
        break;
      case 'user-agent':
        req.headers.push(['User-Agent', value]);
        break;
      case 'referer':
        req.headers.push(['Referer', value]);
        break;
      case 'form': {
        const eq = value.indexOf('=');
        (req.form ??= []).push(eq >= 0 ? [value.slice(0, eq), value.slice(eq + 1)] : [value, '']);
        break;
      }
      case 'url':
        req.url = value;
        break;
      case 'get':
        forceGet = true;
        break;
      case 'head':
        head = true;
        break;
    }
  };

  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    if (tok.startsWith('--') && tok.includes('=')) {
      const [flag, ...rest] = tok.split('=');
      if (WITH_VALUE[flag]) {
        apply(WITH_VALUE[flag], rest.join('='));
        continue;
      }
    }
    if (WITH_VALUE[tok]) {
      if (i + 1 >= tokens.length) throw new Error(`Missing value for ${tok}`);
      apply(WITH_VALUE[tok], tokens[++i]);
    } else if (FLAGS[tok]) {
      apply(FLAGS[tok], '');
    } else if (/^-[A-Za-z]{2,}$/.test(tok) && !WITH_VALUE[tok.slice(0, 2)]) {
      // Combined short flags such as -sSL.
      for (const ch of tok.slice(1)) {
        const f = `-${ch}`;
        if (FLAGS[f]) apply(FLAGS[f], '');
        else req.warnings.push(`Ignored option ${f}`);
      }
    } else if (/^-[A-Za-z]./.test(tok) && WITH_VALUE[tok.slice(0, 2)]) {
      // Attached value such as -XPOST or -HAccept:json.
      apply(WITH_VALUE[tok.slice(0, 2)], tok.slice(2));
    } else if (tok.startsWith('-')) {
      req.warnings.push(`Ignored option ${tok}`);
    } else if (!req.url) {
      req.url = tok;
    } else {
      req.warnings.push(`Ignored extra argument ${tok}`);
    }
  }

  if (!req.url) throw new Error('No URL found');
  if (!/^[a-z]+:\/\//i.test(req.url)) req.url = `http://${req.url}`;

  const joined = data.filter(Boolean).join('&');
  if (forceGet && joined) {
    req.url += (req.url.includes('?') ? '&' : '?') + joined;
  } else if (joined) {
    req.body = joined;
    if (!hasHeader(req.headers, 'Content-Type')) req.headers.push(['Content-Type', 'application/x-www-form-urlencoded']);
  }
  req.method ||= head ? 'HEAD' : req.body !== undefined || req.form ? 'POST' : 'GET';
  return req;
}

const isJsonBody = (req: CurlRequest) =>
  req.body !== undefined &&
  req.headers.some(([k, v]) => k.toLowerCase() === 'content-type' && /json/i.test(v)) &&
  (() => {
    try {
      JSON.parse(req.body!);
      return true;
    } catch {
      return false;
    }
  })();

const js = (v: unknown) => JSON.stringify(v, null, 2);
const indent = (text: string, spaces: number) => text.split('\n').join('\n' + ' '.repeat(spaces));

export function toFetch(req: CurlRequest): string {
  const lines: string[] = [];
  const opts: string[] = [];
  if (req.method !== 'GET') opts.push(`method: ${js(req.method)}`);
  const headers = req.headers.filter(([k]) => !(req.form && k.toLowerCase() === 'content-type'));
  if (headers.length) opts.push(`headers: ${indent(js(Object.fromEntries(headers)), 2)}`);
  if (req.form) {
    lines.push('const form = new FormData();');
    for (const [k, v] of req.form) {
      lines.push(v.startsWith('@') ? `form.append(${js(k)}, fileInput.files[0]); // ${v.slice(1)}` : `form.append(${js(k)}, ${js(v)});`);
    }
    lines.push('');
    opts.push('body: form');
  } else if (isJsonBody(req)) {
    opts.push(`body: JSON.stringify(${indent(js(JSON.parse(req.body!)), 2)})`);
  } else if (req.body !== undefined) {
    opts.push(`body: ${js(req.body)}`);
  }
  const optText = opts.length ? `, {\n  ${opts.join(',\n  ')},\n}` : '';
  lines.push(`const response = await fetch(${js(req.url)}${optText});`);
  lines.push('const data = await response.text();');
  return lines.join('\n');
}

export function toAxios(req: CurlRequest): string {
  const lines = ["import axios from 'axios';", ''];
  const opts = [`method: ${js(req.method.toLowerCase())}`, `url: ${js(req.url)}`];
  const headers = req.headers.filter(([k]) => !(req.form && k.toLowerCase() === 'content-type'));
  if (headers.length) opts.push(`headers: ${indent(js(Object.fromEntries(headers)), 2)}`);
  if (req.form) {
    lines.push('const form = new FormData();');
    for (const [k, v] of req.form) lines.push(`form.append(${js(k)}, ${js(v)});`);
    lines.push('');
    opts.push('data: form');
  } else if (isJsonBody(req)) {
    opts.push(`data: ${indent(js(JSON.parse(req.body!)), 2)}`);
  } else if (req.body !== undefined) {
    opts.push(`data: ${js(req.body)}`);
  }
  lines.push(`const response = await axios({\n  ${opts.join(',\n  ')},\n});`);
  return lines.join('\n');
}

/** Python literal for a JSON value. */
export function py(value: unknown, level = 0): string {
  const pad = '    '.repeat(level + 1);
  const end = '    '.repeat(level);
  if (value === null) return 'None';
  if (value === true) return 'True';
  if (value === false) return 'False';
  if (typeof value === 'number') return String(value);
  if (typeof value === 'string') return JSON.stringify(value);
  if (Array.isArray(value)) {
    return value.length ? `[\n${value.map((v) => pad + py(v, level + 1)).join(',\n')},\n${end}]` : '[]';
  }
  const entries = Object.entries(value as Record<string, unknown>);
  return entries.length ? `{\n${entries.map(([k, v]) => `${pad}${JSON.stringify(k)}: ${py(v, level + 1)}`).join(',\n')},\n${end}}` : '{}';
}

export function toPython(req: CurlRequest): string {
  const lines = ['import requests', ''];
  const args = [JSON.stringify(req.method), 'url'];
  lines.push(`url = ${JSON.stringify(req.url)}`);
  const json = isJsonBody(req);
  const headers = req.headers.filter(([k]) => !((req.form || json) && k.toLowerCase() === 'content-type'));
  if (headers.length) {
    lines.push(`headers = ${py(Object.fromEntries(headers))}`);
    args.push('headers=headers');
  }
  if (req.form) {
    const files = req.form.filter(([, v]) => v.startsWith('@'));
    const fields = req.form.filter(([, v]) => !v.startsWith('@'));
    if (fields.length) {
      lines.push(`data = ${py(Object.fromEntries(fields))}`);
      args.push('data=data');
    }
    if (files.length) {
      lines.push(`files = {${files.map(([k, v]) => `${JSON.stringify(k)}: open(${JSON.stringify(v.slice(1))}, "rb")`).join(', ')}}`);
      args.push('files=files');
    }
  } else if (json) {
    lines.push(`payload = ${py(JSON.parse(req.body!))}`);
    args.push('json=payload');
  } else if (req.body !== undefined) {
    lines.push(`data = ${JSON.stringify(req.body)}`);
    args.push('data=data');
  }
  lines.push('', `response = requests.request(${args.join(', ')})`, 'print(response.status_code, response.text)');
  return lines.join('\n');
}
