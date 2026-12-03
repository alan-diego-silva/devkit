import { describe, expect, it } from 'vitest';
import { parseCurl, py, toAxios, toFetch, toPython, tokenize } from '../curl';

describe('tokenize', () => {
  it('handles quotes, escapes and line continuations', () => {
    expect(tokenize(`curl -H 'A: b c' \\\n  -d "say \\"hi\\"" $'x\\ny' plain\\ space`)).toEqual([
      'curl', '-H', 'A: b c', '-d', 'say "hi"', 'x\ny', 'plain space',
    ]);
    expect(tokenize('curl ^\r\n -X POST')).toEqual(['curl', '-X', 'POST']);
    expect(() => tokenize("curl 'open")).toThrow(/Unclosed/);
  });
});

describe('parseCurl', () => {
  it('parses a JSON POST copied from browser dev tools', () => {
    const req = parseCurl(`curl 'https://api.example.com/users?page=2' \\
      -H 'Content-Type: application/json' \\
      -H 'Authorization: Bearer abc' \\
      --data-raw '{"name":"Ana","admin":true}' \\
      --compressed`);
    expect(req).toEqual({
      method: 'POST',
      url: 'https://api.example.com/users?page=2',
      headers: [['Content-Type', 'application/json'], ['Authorization', 'Bearer abc']],
      body: '{"name":"Ana","admin":true}',
      warnings: [],
    });
  });

  it('supports -X, combined flags, attached values, --json, -u, -b, -G and HEAD', () => {
    expect(parseCurl('curl -sSL -XDELETE example.com/x').method).toBe('DELETE');
    expect(parseCurl('curl -sSL -XDELETE example.com/x').url).toBe('http://example.com/x');

    const json = parseCurl(`curl --json '{"a":1}' https://x.test`);
    expect(json.method).toBe('POST');
    expect(json.headers).toEqual([['Content-Type', 'application/json'], ['Accept', 'application/json']]);

    expect(parseCurl('curl -u ana:sécret https://x.test').headers).toEqual([['Authorization', 'Basic YW5hOnPDqWNyZXQ=']]);
    expect(parseCurl('curl -b "a=1; b=2" https://x.test').headers).toEqual([['Cookie', 'a=1; b=2']]);

    const get = parseCurl('curl -G https://x.test/search -d q=hello --data-urlencode "tag=a b"');
    expect(get).toMatchObject({ method: 'GET', url: 'https://x.test/search?q=hello&tag=a%20b' });
    expect(get.body).toBeUndefined();

    expect(parseCurl('curl -I https://x.test').method).toBe('HEAD');
    expect(parseCurl('curl --data=a=1 https://x.test').body).toBe('a=1');
  });

  it('defaults form bodies to urlencoded and collects warnings', () => {
    const req = parseCurl('curl https://x.test -d a=1 -d b=2 --weird -Z');
    expect(req.body).toBe('a=1&b=2');
    expect(req.headers).toEqual([['Content-Type', 'application/x-www-form-urlencoded']]);
    expect(req.warnings).toEqual(['Ignored option --weird', 'Ignored option -Z']);
  });

  it('rejects input without a URL', () => {
    expect(() => parseCurl('curl -X POST')).toThrow(/No URL/);
    expect(() => parseCurl('')).toThrow();
    expect(() => parseCurl('curl -H')).toThrow(/Missing value/);
  });
});

describe('code generation', () => {
  const jsonReq = parseCurl(`curl https://api.test/items -H 'Content-Type: application/json' -d '{"name":"pen","tags":["a"],"stock":null}'`);

  it('generates fetch with a JSON.stringify body', () => {
    expect(toFetch(jsonReq)).toBe(
      `const response = await fetch("https://api.test/items", {
  method: "POST",
  headers: {
    "Content-Type": "application/json"
  },
  body: JSON.stringify({
    "name": "pen",
    "tags": [
      "a"
    ],
    "stock": null
  }),
});
const data = await response.text();`,
    );
    expect(toFetch(parseCurl('curl https://x.test'))).toBe('const response = await fetch("https://x.test");\nconst data = await response.text();');
  });

  it('generates axios with data as an object', () => {
    const out = toAxios(jsonReq);
    expect(out).toContain('method: "post"');
    expect(out).toContain('data: {\n    "name": "pen"');
  });

  it('generates Python requests with json= and Python literals', () => {
    const out = toPython(jsonReq);
    expect(out).toContain('payload = {\n    "name": "pen",\n    "tags": [\n        "a",\n    ],\n    "stock": None,\n}');
    expect(out).toContain('response = requests.request("POST", url, json=payload)');
    expect(out).not.toContain('Content-Type');
    expect(py({ ok: true, n: false })).toBe('{\n    "ok": True,\n    "n": False,\n}');
  });

  it('generates multipart uploads', () => {
    const form = parseCurl('curl -F name=Ana -F avatar=@me.png https://x.test/upload');
    expect(form.method).toBe('POST');
    expect(toFetch(form)).toContain('form.append("avatar", fileInput.files[0]); // me.png');
    expect(toPython(form)).toContain('files = {"avatar": open("me.png", "rb")}');
    expect(toPython(form)).toContain('data=data, files=files');
  });
});
