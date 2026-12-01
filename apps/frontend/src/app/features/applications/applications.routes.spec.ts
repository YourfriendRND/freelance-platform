import { freelancerGuard } from '../../auth/freelancer.guard';
import { applicationsRoutes } from './applications.routes';

describe('applicationsRoutes testing', () => {
  it('should protect the applications list with freelancerGuard', () => {
    const listRoute = applicationsRoutes.find((route) => route.path === '');

    expect(listRoute?.canActivate).toContain(freelancerGuard);
    expect(listRoute?.loadComponent).toEqual(expect.any(Function));
  });

  it('should open application details for a freelancer and keep them closed for a client', () => {
    const detailsRoute = applicationsRoutes.find((route) => route.path === ':id');

    expect(detailsRoute?.canActivate).toEqual([freelancerGuard]);
    expect(detailsRoute?.loadComponent).toEqual(expect.any(Function));
  });
});
