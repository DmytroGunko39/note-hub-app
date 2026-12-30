import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';
import { AxiosError } from 'axios';
// The same class Next.js uses to serialize cookies set in route handlers,
// so the tests check the real Set-Cookie header text.
import { ResponseCookies } from 'next/dist/compiled/@edge-runtime/cookies';

const { apiMock, cookieJar } = vi.hoisted(() => ({
  apiMock: { post: vi.fn() },
  cookieJar: { current: null as unknown },
}));

vi.mock('../app/api/api', () => ({ api: apiMock }));
vi.mock('next/headers', () => ({
  cookies: async () => cookieJar.current,
}));

import { POST as logout } from '../app/api/auth/logout/route';

let responseHeaders: Headers;

function logoutRequest(host: string, origin?: string) {
  return new NextRequest(`https://${host}/api/auth/logout`, {
    method: 'POST',
    headers: { host, ...(origin !== undefined && { origin }) },
  });
}

function expectCookiesCleared() {
  const cleared = responseHeaders.getSetCookie();
  expect(cleared).toHaveLength(2);
  for (const name of ['refreshToken', 'sessionId']) {
    expect(cleared).toContainEqual(
      expect.stringMatching(new RegExp(`^${name}=;.*Expires=Thu, 01 Jan 1970`)),
    );
  }
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'dir').mockImplementation(() => {});
  responseHeaders = new Headers();
  const out = new ResponseCookies(responseHeaders);
  cookieJar.current = { delete: out.delete.bind(out), toString: () => '' };
  // A cross-site POST arrives without our SameSite=Lax cookies, so the backend
  // answers with an error. This is the case where the route clears cookies.
  apiMock.post.mockRejectedValue(new AxiosError('Unauthorized'));
});

describe('POST /api/auth/logout checks Origin', () => {
  it.each([
    ['production', 'app.test', 'https://app.test'],
    [
      'preview deployment',
      'app-git-x.vercel.app',
      'https://app-git-x.vercel.app',
    ],
    ['localhost with a port', 'localhost:3000', 'http://localhost:3000'],
  ])('own origin logs out: %s', async (_name, host, origin) => {
    const res = await logout(logoutRequest(host, origin));

    expect(res.status).toBe(204);
    expect(apiMock.post).toHaveBeenCalledTimes(1);
    expectCookiesCleared();
  });

  it.each([
    ['another site', 'https://evil.test'],
    ['our host as a prefix', 'https://app.test.evil.test'],
    ['our host as a suffix', 'https://evil-app.test'],
    ['another port', 'https://app.test:8443'],
    ['"null" (sandboxed iframe)', 'null'],
    ['an empty value', ''],
  ])('foreign origin gets 403 and keeps cookies: %s', async (_name, origin) => {
    const res = await logout(logoutRequest('app.test', origin));

    expect(res.status).toBe(403);
    expect(apiMock.post).not.toHaveBeenCalled();
    expect(responseHeaders.getSetCookie()).toEqual([]);
    expect(res.headers.getSetCookie()).toEqual([]);
  });

  it('missing origin still logs out', async () => {
    const res = await logout(logoutRequest('app.test'));

    expect(res.status).toBe(204);
    expectCookiesCleared();
  });
});
