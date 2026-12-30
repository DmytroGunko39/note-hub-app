// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';

const { router, loginUser } = vi.hoisted(() => ({
  router: { push: vi.fn(), refresh: vi.fn() },
  loginUser: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => router,
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock('@/lib/api/clientApi', () => ({ loginUser }));

import SignInPage from '../app/(auth routes)/sign-in/page';

let container: HTMLElement;
let root: Root;

beforeEach(async () => {
  vi.clearAllMocks();
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  container = document.body.appendChild(document.createElement('div'));
  root = createRoot(container);
  await act(async () => root.render(createElement(SignInPage)));
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
});

async function submit() {
  const form = container.querySelector('form')!;
  form.querySelector<HTMLInputElement>('[name=email]')!.value = 'a@b.c';
  form.querySelector<HTMLInputElement>('[name=password]')!.value = 'secret';
  await act(async () => form.requestSubmit());
}

describe('sign-in page', () => {
  it('drops the router cache after a successful login', async () => {
    // Without this, links prefetched while logged out keep their cached
    // redirect to /sign-in and the user looks logged out.
    loginUser.mockResolvedValue({ accessToken: 'access', user: { name: 'A' } });

    await submit();

    expect(loginUser).toHaveBeenCalledWith({
      email: 'a@b.c',
      password: 'secret',
    });
    expect(router.push).toHaveBeenCalledWith('/profile');
    expect(router.refresh).toHaveBeenCalledTimes(1);
    // Refreshing before the login answer would cache the redirect again.
    expect(router.refresh.mock.invocationCallOrder[0]).toBeGreaterThan(
      router.push.mock.invocationCallOrder[0],
    );
  });

  it('stays on the page with an error after a failed login', async () => {
    loginUser.mockRejectedValue(new Error('Wrong password'));

    await submit();

    expect(container.textContent).toContain('Wrong password');
    expect(router.push).not.toHaveBeenCalled();
    expect(router.refresh).not.toHaveBeenCalled();
  });
});
