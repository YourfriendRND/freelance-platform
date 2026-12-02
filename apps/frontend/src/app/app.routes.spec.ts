import { sessionGuard } from './auth/session.guard';
import { appRoutes } from './app.routes';
import { notFoundRoutes } from './features/not-found/not-found.routes';

describe('appRoutes testing', () => {
  it('should send an unknown address to the not found page', () => {
    const wildcard = appRoutes.at(-1);

    expect(wildcard?.path).toBe('**');
    expect(wildcard?.redirectTo).toBe('/not-found');
  });

  it('should load the not found page without a session guard', () => {
    const notFound = appRoutes.find((route) => route.path === 'not-found');
    const notFoundPage = notFoundRoutes.find((route) => route.path === '');

    expect(notFound?.loadChildren).toEqual(expect.any(Function));
    expect(notFound?.canActivate ?? []).not.toContain(sessionGuard);
    expect(notFoundPage?.canActivate ?? []).not.toContain(sessionGuard);
    expect(appRoutes.at(-1)?.path).toBe('**');
  });
});
