import { describe, it, expect, vi } from 'vitest';
import { NextRequest } from 'next/server';
// Next's own matcher logic, so the tests check what the matcher really covers.
import { unstable_doesMiddlewareMatch as doesMiddlewareMatch } from 'next/experimental/testing/server';

vi.mock('next/headers', () => ({
  cookies: async () => ({ get: () => undefined }),
}));

import { middleware, config } from '../middleware';
import { routeFiles } from './routeFiles';

const HTTP_METHODS = [
  'GET',
  'HEAD',
  'OPTIONS',
  'POST',
  'PUT',
  'PATCH',
  'DELETE',
];
const SAFE_METHODS = ['GET', 'HEAD', 'OPTIONS'];

type Call = { method: string; path: string; host?: string; origin?: string };

// Runs a request the way Next.js does: the middleware is only called when the
// matcher covers the URL. 'passed' means the request reaches the route.
async function send({ method, path, host = 'app.test', origin }: Call) {
  const url = `https://${host}${path}`;
  if (!doesMiddlewareMatch({ config, url })) return 'passed';

  const res = await middleware(
    new NextRequest(url, {
      method,
      headers: { host, ...(origin !== undefined && { origin }) },
    }),
  );
  return res.headers.get('x-middleware-next') === '1' ? 'passed' : res.status;
}

// Every method exported by every route handler under app/api.
const endpoints = (
  await Promise.all(
    routeFiles().map(async ({ url, file }) => {
      const handlers = await import(file);
      const path = url.replace(/\[[^\]]+\]/g, 'some-id');
      return HTTP_METHODS.filter((method) => method in handlers).map(
        (method) => ({ method, path }),
      );
    }),
  )
).flat();
const unsafeEndpoints = endpoints.filter(
  ({ method }) => !SAFE_METHODS.includes(method),
);
const safeEndpoints = endpoints.filter(({ method }) =>
  SAFE_METHODS.includes(method),
);

describe('state-changing /api/* requests need our own Origin', () => {
  it('the scan finds the endpoints we know exist', () => {
    // Without this, a broken scan returns [] and the checks below run on nothing.
    expect(unsafeEndpoints).toEqual(
      expect.arrayContaining([
        { method: 'POST', path: '/api/auth/login' },
        { method: 'POST', path: '/api/auth/logout' },
        { method: 'DELETE', path: '/api/notes/some-id' },
        { method: 'PATCH', path: '/api/users/me' },
      ]),
    );
    expect(safeEndpoints).toContainEqual({
      method: 'GET',
      path: '/api/auth/session',
    });
  });

  it.each(unsafeEndpoints)('$method $path', async (endpoint) => {
    expect(await send({ ...endpoint, origin: 'https://app.test' })).toBe(
      'passed',
    );
    expect(await send({ ...endpoint, origin: 'https://evil.test' })).toBe(403);
    expect(await send(endpoint)).toBe(403);
  });

  it.each(['POST', 'PUT', 'PATCH', 'DELETE', 'MADEUP'])(
    'a route added later is covered: %s',
    async (method) => {
      const path = '/api/not/written/yet';
      expect(await send({ method, path, origin: 'https://evil.test' })).toBe(
        403,
      );
      expect(await send({ method, path })).toBe(403);
    },
  );

  // Browsers usually send no Origin with a same-origin GET.
  it.each(safeEndpoints)(
    '$method $path works without Origin',
    async (endpoint) => {
      expect(await send(endpoint)).toBe('passed');
    },
  );
});

describe('what counts as our own Origin', () => {
  const logout = { method: 'POST', path: '/api/auth/logout' };

  it.each([
    ['production', 'app.test', 'https://app.test'],
    [
      'preview deployment',
      'app-git-x.vercel.app',
      'https://app-git-x.vercel.app',
    ],
    ['localhost with a port', 'localhost:3000', 'http://localhost:3000'],
  ])('accepted: %s', async (_name, host, origin) => {
    expect(await send({ ...logout, host, origin })).toBe('passed');
  });

  it.each([
    ['another site', 'https://evil.test'],
    ['our host as a prefix', 'https://app.test.evil.test'],
    ['our host as a suffix', 'https://evil-app.test'],
    ['another port', 'https://app.test:8443'],
    ['"null" (sandboxed iframe)', 'null'],
    ['an empty value', ''],
    ['no Origin header', undefined],
  ])('refused: %s', async (_name, origin) => {
    expect(await send({ ...logout, origin })).toBe(403);
  });
});
