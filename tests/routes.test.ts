import { describe, it, expect } from 'vitest';
import { readdirSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

// Lists every App Router route handler the way Next.js maps it to a URL:
// app/api/auth/login/route.ts -> /api/auth/login
const APP_DIR = join(__dirname, '..', 'app');
const ROUTE_FILE = /^route\.(ts|tsx|js|jsx|mjs)$/;

function routeUrls(dir = APP_DIR): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) return routeUrls(full);
    if (!ROUTE_FILE.test(entry.name)) return [];
    const segments = relative(APP_DIR, dir)
      .split(sep)
      // (group) folders do not appear in the URL
      .filter((s) => s && !/^\(.*\)$/.test(s));
    return ['/' + segments.join('/')];
  });
}

describe('route handlers', () => {
  const urls = routeUrls();

  it('the scan finds the routes we know exist', () => {
    // Without this, a broken scan returns [] and the check below always passes.
    expect(urls).toEqual(
      expect.arrayContaining([
        '/api/auth/login',
        '/api/auth/session',
        '/api/auth/logout',
      ]),
    );
  });

  it('/api/auth/refresh does not exist', () => {
    // It was an unused GET that rotated auth cookies and redirected to an
    // unvalidated ?next= (open redirect). Do not bring it back.
    expect(urls).not.toContain('/api/auth/refresh');
  });
});
