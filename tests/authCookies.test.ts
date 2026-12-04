import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';
// The same class Next.js uses to serialize cookies set in route handlers,
// so the test checks the real Set-Cookie header text, not our options object.
import { ResponseCookies } from 'next/dist/compiled/@edge-runtime/cookies';

const { apiMock, cookieJar } = vi.hoisted(() => ({
  apiMock: { get: vi.fn(), post: vi.fn() },
  cookieJar: { current: null as unknown },
}));

vi.mock('../app/api/api', () => ({ api: apiMock }));
vi.mock('next/headers', () => ({
  cookies: async () => cookieJar.current,
}));

import { POST as login } from '../app/api/auth/login/route';
import { GET as session } from '../app/api/auth/session/route';
import { GET as refresh } from '../app/api/auth/refresh/route';

// Cookies as the backend sends them. SameSite=None is there on purpose:
// the backend must not be able to weaken what we set.
const BACKEND_SET_COOKIE = [
  'refreshToken=new-refresh; Max-Age=2592000; Path=/; HttpOnly; Secure; SameSite=None',
  'sessionId=new-session; Max-Age=2592000; Path=/; HttpOnly; Secure; SameSite=None',
];

let responseHeaders: Headers;

function makeCookieStore(incoming: Record<string, string>) {
  const out = new ResponseCookies(responseHeaders);
  return {
    get: (name: string) =>
      name in incoming ? { name, value: incoming[name] } : undefined,
    set: out.set.bind(out),
    toString: () =>
      Object.entries(incoming)
        .map(([k, v]) => `${k}=${v}`)
        .join('; '),
  };
}

function authSetCookies(): string[] {
  return responseHeaders
    .getSetCookie()
    .filter((c) => /^(refreshToken|sessionId)=/.test(c));
}

function expectSecureAuthCookies() {
  const cookies = authSetCookies();
  // Without this a route that sets no cookies at all would pass.
  expect(cookies).toHaveLength(2);
  for (const c of cookies) {
    expect(c).toMatch(/;\s*SameSite=Lax(;|$)/i);
    expect(c).toMatch(/;\s*HttpOnly(;|$)/i);
    expect(c).toMatch(/;\s*Secure(;|$)/i);
    expect(c).not.toMatch(/SameSite=None/i);
  }
}

beforeEach(() => {
  vi.clearAllMocks();
  responseHeaders = new Headers();
  const backendResponse = {
    status: 200,
    data: { accessToken: 'access' },
    headers: { 'set-cookie': BACKEND_SET_COOKIE },
  };
  apiMock.post.mockResolvedValue(backendResponse);
  apiMock.get.mockResolvedValue(backendResponse);
});

describe('auth cookies get an explicit SameSite=Lax', () => {
  it('POST /api/auth/login', async () => {
    cookieJar.current = makeCookieStore({});
    const req = new NextRequest('https://app.test/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'a@b.c', password: 'x' }),
    });

    const res = await login(req);

    expect(res.status).toBe(200);
    expectSecureAuthCookies();
  });

  it('GET /api/auth/session', async () => {
    cookieJar.current = makeCookieStore({
      refreshToken: 'old-refresh',
      sessionId: 'old-session',
    });

    const res = await session();

    expect(res.status).toBe(200);
    expect(apiMock.get).toHaveBeenCalledWith('auth/session', expect.anything());
    expectSecureAuthCookies();
  });

  it('GET /api/auth/refresh', async () => {
    cookieJar.current = makeCookieStore({
      refreshToken: 'old-refresh',
      sessionId: 'old-session',
    });
    const req = new NextRequest('https://app.test/api/auth/refresh');

    const res = await refresh(req);

    expect(res.status).toBe(307);
    expect(apiMock.get).toHaveBeenCalledWith('auth/session', expect.anything());
    expectSecureAuthCookies();
  });
});
