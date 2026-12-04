import { cookies } from 'next/headers';
import { parse } from 'cookie';

type CookieStore = Pick<Awaited<ReturnType<typeof cookies>>, 'set'>;

const AUTH_COOKIE_NAMES = ['refreshToken', 'sessionId'] as const;

// Security attributes for auth cookies. Set here, in one place, so the
// routes that write these cookies cannot drift apart. They are applied
// after the values taken from the backend, so the backend cannot weaken them.
//
// sameSite is explicit on purpose: without it the browser picks the default,
// and that default differs between browsers (Lax in Chrome, None in Firefox
// and Safari). 'lax' keeps the cookies off cross-site POST requests.
export const AUTH_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: true,
  sameSite: 'lax',
} as const;

// Copies refreshToken and sessionId from the backend's Set-Cookie header
// into cookies on our own domain. Other cookies are ignored.
export function setAuthCookies(
  cookieStore: CookieStore,
  setCookie: string | string[] | undefined,
): void {
  if (!setCookie) return;

  const cookieArray = Array.isArray(setCookie) ? setCookie : [setCookie];
  for (const cookieStr of cookieArray) {
    const parsed = parse(cookieStr);
    const options = {
      expires: parsed.Expires ? new Date(parsed.Expires) : undefined,
      path: parsed.Path || '/',
      maxAge: parsed['Max-Age'] ? Number(parsed['Max-Age']) : undefined,
      ...AUTH_COOKIE_OPTIONS,
    };

    for (const name of AUTH_COOKIE_NAMES) {
      const value = parsed[name];
      if (value) {
        cookieStore.set(name, value, options);
      }
    }
  }
}
