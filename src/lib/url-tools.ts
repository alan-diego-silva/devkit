export interface UrlParts {
  protocol: string;
  username: string;
  password: string;
  hostname: string;
  port: string;
  pathname: string;
  hash: string;
}

export interface ParsedUrl {
  parts: UrlParts;
  params: Array<[string, string]>;
  /** True when "https://" was added because the input had no scheme. */
  assumedScheme: boolean;
}

export function parseUrl(input: string): ParsedUrl {
  const text = input.trim();
  if (!text) throw new Error('Enter a URL');
  const assumedScheme = !/^[a-z][a-z\d+.-]*:/i.test(text);
  const u = new URL(assumedScheme ? `https://${text}` : text);
  return {
    parts: {
      protocol: u.protocol.replace(/:$/, ''),
      username: decodeURIComponent(u.username),
      password: decodeURIComponent(u.password),
      hostname: u.hostname,
      port: u.port,
      pathname: decodeURIComponent(u.pathname),
      hash: decodeURIComponent(u.hash.replace(/^#/, '')),
    },
    params: [...u.searchParams.entries()],
    assumedScheme,
  };
}

export function buildUrl(parts: UrlParts, params: Array<[string, string]>): string {
  const u = new URL(`${parts.protocol || 'https'}://placeholder`);
  u.hostname = parts.hostname;
  u.port = parts.port;
  u.username = parts.username;
  u.password = parts.password;
  u.pathname = parts.pathname;
  const search = new URLSearchParams();
  for (const [k, v] of params) if (k) search.append(k, v);
  u.search = search.toString();
  u.hash = parts.hash;
  return u.toString();
}
