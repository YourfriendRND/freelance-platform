import { Route } from '@angular/router';
import { freelancerGuard } from '../../auth/freelancer.guard';

export const applicationsRoutes: Route[] = [
  {
    path: '',
    pathMatch: 'full',
    canActivate: [freelancerGuard],
    loadComponent: () =>
      import('./applications-page/applications-page.component').then(
        (module) => module.ApplicationsPageComponent,
      ),
  },
  {
    // TODO: Нужен отдельный интерфейс просмотра деталей отклика со стороны заказчика.
    path: ':id',
    canActivate: [freelancerGuard],
    loadComponent: () =>
      import('./application-details-page/application-details-page.component').then(
        (module) => module.ApplicationDetailsPageComponent,
      ),
  },
];
