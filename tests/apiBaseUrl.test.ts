import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// Both files read the variable once, when they load, so every test loads a
// fresh copy.
const cases = [
  {
    file: 'lib/api/api.ts',
    variable: 'NEXT_PUBLIC_API_URL',
    load: () => import('../lib/api/api'),
    value: 'http://app.test',
    notesUrl: 'http://app.test/api/notes',
  },
  {
    file: 'app/api/api.ts',
    variable: 'BACKEND_URL',
    load: () => import('../app/api/api'),
    value: 'http://other-backend.test',
    notesUrl: 'http://other-backend.test/notes',
  },
];

describe.each(cases)('$file', ({ variable, load, value, notesUrl }) => {
  beforeEach(() => {
    vi.resetModules();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it(`sends requests to the address from ${variable}`, async () => {
    vi.stubEnv(variable, value);
    const { api } = await load();
    expect(api.getUri({ url: '/notes' })).toBe(notesUrl);
  });

  it.each([
    ['not set', undefined],
    ['empty', ''],
  ])(`does not load when ${variable} is %s`, async (_, missing) => {
    vi.stubEnv(variable, missing);
    await expect(load()).rejects.toThrow(`${variable} is missing`);
  });
});
