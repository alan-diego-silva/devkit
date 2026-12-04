import type { CategoryId } from '../types/tool';

export type ActiveRoute =
  | { type: 'home' }
  | { type: 'category'; category: CategoryId }
  | { type: 'favorites' }
  | { type: 'recent' }
  | { type: 'tool'; toolId: string };

interface RouteContext {
  isTool: (id: string) => boolean;
  isCategory: (id: string) => boolean;
}

/** Tools that were merged or removed, mapped to where their users should land now. */
export const REDIRECTS: Record<string, string> = {
  'regex-from-examples': 'regex-tester',
  'prompt-library': 'prompt-builder',
  'word-counter': 'token-counter',
  'aes-encrypt': 'hash-generator',
};

/** New path for an old tool URL, or null when the path is current. */
export function redirectPath(pathname: string): string | null {
  const m = pathname.match(/^\/tools\/([\w-]+)\/?$/);
  return m && REDIRECTS[m[1]] ? `/tools/${REDIRECTS[m[1]]}/` : null;
}

/** Parse a pathname such as `/tools/json-formatter/` into a route. Unknown paths fall back to home. */
export function parsePath(pathname: string, ctx: RouteContext): ActiveRoute {
  const [segment, param] = pathname.split('/').filter(Boolean);
  if (!segment) return { type: 'home' };
  if (segment === 'tools' && param && ctx.isTool(param)) return { type: 'tool', toolId: param };
  if (segment === 'category' && param && ctx.isCategory(param)) {
    return { type: 'category', category: param as CategoryId };
  }
  if (segment === 'favorites') return { type: 'favorites' };
  if (segment === 'recent') return { type: 'recent' };
  return { type: 'home' };
}

export function routeToPath(route: ActiveRoute): string {
  switch (route.type) {
    case 'home':
      return '/';
    case 'category':
      return `/category/${route.category}/`;
    case 'favorites':
      return '/favorites/';
    case 'recent':
      return '/recent/';
    case 'tool':
      return `/tools/${route.toolId}/`;
  }
}

/** Upstream used `#/tool/<id>` links; map them so old bookmarks keep working. */
export function parseLegacyHash(hash: string): string | null {
  const m = hash.match(/^#\/(tool|category)\/([\w-]+)$/);
  if (!m) return null;
  return m[1] === 'tool' ? `/tools/${m[2]}/` : `/category/${m[2]}/`;
}
