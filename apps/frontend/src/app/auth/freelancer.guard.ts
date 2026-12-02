import { inject } from '@angular/core';
import { CanActivateFn, RedirectCommand, Router } from '@angular/router';
import { map } from 'rxjs';
import { AuthStore } from '@freelance-platform/client-state';
import { UserRole } from '@freelance-platform/shared-types';

export const freelancerGuard: CanActivateFn = () => {
  const authStore = inject(AuthStore);
  const router = inject(Router);

  return authStore.ensureSession().pipe(
    map((isAuthenticated) => {
      if (!isAuthenticated) {
        return new RedirectCommand(router.createUrlTree(['/not-found']), {
          replaceUrl: true,
        });
      }

      if (authStore.user()?.role === UserRole.Freelancer) {
        return true;
      }

      return new RedirectCommand(router.createUrlTree(['/not-found']), {
        replaceUrl: true,
      });
    }),
  );
};
