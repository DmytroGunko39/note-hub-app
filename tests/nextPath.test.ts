import { describe, it, expect, vi } from 'vitest';
import { NextRequest } from 'next/server';

vi.mock('next/headers', () => ({
  cookies: async () => ({ get: () => undefined }),
}));

import { middleware } from '../middleware';
import { safeNextPath } from '../lib/nextPath';

describe('safeNextPath', () => {
  it.each([
    '/notes/filter/All',
    '/notes/filter/Work?page=2#top',
    '/notes/some-id',
    '/profile',
    '/profile/edit',
  ])('keeps our own private page: %s', (next) => {
    expect(safeNextPath(next)).toBe(next);
  });

  it.each([
    ['nothing', null],
    ['an empty value', ''],
    ['another site', 'https://evil.test/notes'],
    ['another site without a scheme', '//evil.test/notes'],
    ['backslashes', '/\\evil.test/notes'],
    ['a tab inside', '/\t/evil.test/notes'],
    ['dots that end in //', '/notes/..//evil.test'],
    ['encoded dots', '/notes/%2e%2e//evil.test'],
    ['a dot that ends in //', '/.//evil.test'],
    ['a script', 'javascript:alert(1)//notes'],
    ['a broken address', 'http://['],
    ['a page that only looks private', '/notes.evil.test'],
    ['our public page', '/sign-in?next=/notes'],
  ])('falls back to the profile: %s', (_name, next) => {
    expect(safeNextPath(next)).toBe('/profile');
  });

  it.each(['/notes/filter/All', '/notes/some-id', '/profile/edit'])(
    'accepts what the middleware sends: %s',
    async (path) => {
      const res = await middleware(new NextRequest(`https://app.test${path}`));
      const signIn = new URL(res.headers.get('location')!);

      expect(signIn.pathname).toBe('/sign-in');
      expect(safeNextPath(signIn.searchParams.get('next'))).toBe(path);
    },
  );
});
