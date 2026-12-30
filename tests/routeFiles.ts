import { readdirSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

// Lists every App Router route handler the way Next.js maps it to a URL:
// app/api/auth/login/route.ts -> /api/auth/login
const APP_DIR = join(__dirname, '..', 'app');
const ROUTE_FILE = /^route\.(ts|tsx|js|jsx|mjs)$/;

export function routeFiles(dir = APP_DIR): { url: string; file: string }[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const file = join(dir, entry.name);
    if (entry.isDirectory()) return routeFiles(file);
    if (!ROUTE_FILE.test(entry.name)) return [];
    const segments = relative(APP_DIR, dir)
      .split(sep)
      // (group) folders do not appear in the URL
      .filter((s) => s && !/^\(.*\)$/.test(s));
    return [{ url: '/' + segments.join('/'), file }];
  });
}
