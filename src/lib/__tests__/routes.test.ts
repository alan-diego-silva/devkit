import { describe, expect, it } from 'vitest';
import { type ActiveRoute, parseLegacyHash, parsePath, routeToPath } from '../routes';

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

  it('maps upstream hash links to paths', () => {
    expect(parseLegacyHash('#/tool/jwt-decoder')).toBe('/tools/jwt-decoder/');
    expect(parseLegacyHash('#/category/developer')).toBe('/category/developer/');
    expect(parseLegacyHash('#s=abc')).toBeNull();
    expect(parseLegacyHash('')).toBeNull();
  });
});
