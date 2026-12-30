// Pages that need a signed-in user. middleware.ts sends everyone else to
// /sign-in?next=<page>, and the sign-in page returns them there.
export const privateRoutes = ['/profile', '/notes'];

const DEFAULT_PATH = '/profile';
const BASE = 'http://localhost';

// Where to go after login. Anyone can put any address in ?next=, so only our
// own private pages are accepted. Everything else falls back to the profile,
// otherwise a link to our sign-in page could send people to another site.
export function safeNextPath(next: string | null): string {
  if (!next) return DEFAULT_PATH;

  let url: URL;
  try {
    // Parse it the way the browser will, so tricks such as "/\evil.com" or
    // "/notes/..//evil.com" are resolved before the check, not after it.
    url = new URL(next, BASE);
  } catch {
    return DEFAULT_PATH;
  }

  const isPrivatePage = privateRoutes.some(
    (route) => url.pathname === route || url.pathname.startsWith(`${route}/`),
  );
  if (url.origin !== BASE || !isPrivatePage) return DEFAULT_PATH;

  return url.pathname + url.search + url.hash;
}
