// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';

const { router, logOutUser } = vi.hoisted(() => ({
  router: { replace: vi.fn(), refresh: vi.fn() },
  logOutUser: vi.fn(),
}));

vi.mock('next/navigation', () => ({ useRouter: () => router }));
vi.mock('@/lib/api/clientApi', () => ({ logOutUser }));

import AuthNavigation from '../components/AuthNavigation/AuthNavigation';
import { useAuthStore } from '../lib/store/authStore';

let container: HTMLElement;
let root: Root;

beforeEach(async () => {
  vi.clearAllMocks();
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  useAuthStore.setState({
    isInitialized: true,
    isAuthenticated: true,
    user: { name: 'Ann', email: 'a@b.c' } as never,
    accessToken: 'access',
  });
  container = document.body.appendChild(document.createElement('div'));
  root = createRoot(container);
  await act(async () => root.render(createElement(AuthNavigation)));
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
});

describe('Log out button', () => {
  it('drops the router cache, but only after the server answered', async () => {
    // Without the refresh, links to /sign-up prefetched while logged in keep
    // their cached redirect to the home page.
    let answer = () => {};
    logOutUser.mockReturnValue(new Promise<void>((done) => (answer = done)));

    const button = container.querySelector('button')!;
    expect(button.textContent).toBe('Log out');
    await act(async () => button.click());

    // The cookies are still there: a refresh now would cache the redirect again.
    expect(logOutUser).toHaveBeenCalledTimes(1);
    expect(router.refresh).not.toHaveBeenCalled();

    await act(async () => answer());

    expect(router.replace).toHaveBeenCalledWith('/sign-in');
    expect(router.refresh).toHaveBeenCalledTimes(1);
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
  });
});
