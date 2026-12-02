import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  RedirectCommand,
  Router,
  RouterStateSnapshot,
  provideRouter,
} from '@angular/router';
import { firstValueFrom, isObservable, of } from 'rxjs';
import { AuthStore } from '@freelance-platform/client-state';
import {
  mockClientUserResponse,
  mockFreelancerUserResponse,
} from '@freelance-platform/shared-mock';
import { freelancerGuard } from './freelancer.guard';

describe('freelancerGuard testing', () => {
  let ensureSession: ReturnType<typeof vi.fn>;
  let user: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    ensureSession = vi.fn();
    user = vi.fn();

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: AuthStore,
          useValue: { ensureSession, user },
        },
      ],
    });
  });

  function route(): ActivatedRouteSnapshot {
    return {} as ActivatedRouteSnapshot;
  }

  function state(): RouterStateSnapshot {
    return {} as RouterStateSnapshot;
  }

  async function resolveGuardResult(
    result: ReturnType<typeof freelancerGuard>,
  ): Promise<unknown> {
    return isObservable(result) ? firstValueFrom(result) : result;
  }

  function redirectUrl(result: unknown): string {
    const router = TestBed.inject(Router);

    return router.serializeUrl((result as RedirectCommand).redirectTo);
  }

  it('should allow a freelancer', async () => {
    ensureSession.mockReturnValue(of(true));
    user.mockReturnValue(mockFreelancerUserResponse);

    const result = await TestBed.runInInjectionContext(() =>
      resolveGuardResult(freelancerGuard(route(), state())),
    );

    expect(result).toBe(true);
  });

  it('should redirect a guest to the not found page', async () => {
    ensureSession.mockReturnValue(of(false));
    user.mockReturnValue(null);

    const result = await TestBed.runInInjectionContext(() =>
      resolveGuardResult(freelancerGuard(route(), state())),
    );

    expect(result).toBeInstanceOf(RedirectCommand);
    expect(redirectUrl(result)).toBe('/not-found');
  });

  it('should redirect a client to not found', async () => {
    ensureSession.mockReturnValue(of(true));
    user.mockReturnValue(mockClientUserResponse);

    const result = await TestBed.runInInjectionContext(() =>
      resolveGuardResult(freelancerGuard(route(), state())),
    );

    expect(result).toBeInstanceOf(RedirectCommand);
    expect(redirectUrl(result)).toBe('/not-found');
  });
});
