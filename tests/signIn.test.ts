// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';

const { assign, loginUser, query } = vi.hoisted(() => ({
  assign: vi.fn(),
  loginUser: vi.fn(),
  query: { current: '' },
}));

vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(query.current),
}));
vi.mock('@/lib/api/clientApi', () => ({ loginUser }));

import SignInPage from '../app/(auth routes)/sign-in/page';

let container: HTMLElement;
let root: Root;

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('location', { assign });
  container = document.body.appendChild(document.createElement('div'));
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
});

async function signIn(search = '') {
  query.current = search;
  await act(async () => root.render(createElement(SignInPage)));
  const form = container.querySelector('form')!;
  form.querySelector<HTMLInputElement>('[name=email]')!.value = 'a@b.c';
  form.querySelector<HTMLInputElement>('[name=password]')!.value = 'secret';
  await act(async () => form.requestSubmit());
}

describe('sign-in page', () => {
  const session = { accessToken: 'access', user: { name: 'A' } };

  it('opens the page the user was going to', async () => {
    loginUser.mockResolvedValue(session);

    await signIn('next=%2Fnotes%2Ffilter%2FAll');

    expect(loginUser).toHaveBeenCalledWith({
      email: 'a@b.c',
      password: 'secret',
    });
    // A full page load, not router.push: see the comment in the page.
    expect(assign.mock.calls).toEqual([['/notes/filter/All']]);
  });

  it('opens the profile when there is no next page', async () => {
    loginUser.mockResolvedValue(session);
    await signIn();
    expect(assign.mock.calls).toEqual([['/profile']]);
  });

  it('never leaves our site', async () => {
    loginUser.mockResolvedValue(session);
    await signIn('next=https://evil.test/');
    expect(assign.mock.calls).toEqual([['/profile']]);
  });

  it('stays on the page with an error after a failed login', async () => {
    loginUser.mockRejectedValue(new Error('Wrong password'));

    await signIn('next=/notes/filter/All');

    expect(container.textContent).toContain('Wrong password');
    expect(assign).not.toHaveBeenCalled();
  });
});
