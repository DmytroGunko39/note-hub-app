import { describe, it, expect } from 'vitest';
import { routeFiles } from './routeFiles';

describe('route handlers', () => {
  const urls = routeFiles().map((route) => route.url);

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
