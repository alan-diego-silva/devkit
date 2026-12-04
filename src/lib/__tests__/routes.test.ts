import { describe, expect, it } from 'vitest';
import { type ActiveRoute, REDIRECTS, parseLegacyHash, parsePath, redirectPath, routeToPath } from '../routes';
import { getToolById } from '../../tools/registry';

const ctx = {
  isTool: (id: string) => id === 'jwt-decoder',
  isCategory: (id: string) => id === 'developer',
};

describe('routes', () => {
  it.each<[string, ActiveRoute]>([
    ['/', { type: 'home' }],
    ['/tools/jwt-decoder/', { type: 'tool', toolId: 'jwt-decoder' }],
    ['/tools/jwt-decoder', { type: 'tool', toolId: 'jwt-decoder' }],
    ['/category/developer/', { type: 'category', category: 'developer' }],
    ['/favorites/', { type: 'favorites' }],
    ['/recent', { type: 'recent' }],
    ['/tools/unknown/', { type: 'home' }],
    ['/category/unknown/', { type: 'home' }],
    ['/nope/', { type: 'home' }],
  ])('parses %s', (path, expected) => {
    expect(parsePath(path, ctx)).toEqual(expected);
  });

  it('round-trips every route through its path', () => {
    const routes: ActiveRoute[] = [
      { type: 'home' },
      { type: 'tool', toolId: 'jwt-decoder' },
      { type: 'category', category: 'developer' },
      { type: 'favorites' },
      { type: 'recent' },
    ];
    for (const route of routes) expect(parsePath(routeToPath(route), ctx)).toEqual(route);
  });

  it('sends merged and removed tools to an existing tool', () => {
    expect(redirectPath('/tools/word-counter/')).toBe('/tools/token-counter/');
    expect(redirectPath('/tools/aes-encrypt')).toBe('/tools/hash-generator/');
    expect(redirectPath('/tools/regex-tester/')).toBeNull();
    expect(redirectPath('/')).toBeNull();
    for (const [from, to] of Object.entries(REDIRECTS)) {
      expect(getToolById(from), from).toBeUndefined();
      expect(getToolById(to), to).toBeDefined();
    }
  });

  it('maps upstream hash links to paths', () => {
    expect(parseLegacyHash('#/tool/jwt-decoder')).toBe('/tools/jwt-decoder/');
    expect(parseLegacyHash('#/category/developer')).toBe('/category/developer/');
    expect(parseLegacyHash('#s=abc')).toBeNull();
    expect(parseLegacyHash('')).toBeNull();
  });
});
