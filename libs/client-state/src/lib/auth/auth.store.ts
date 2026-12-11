import { HttpErrorResponse } from '@angular/common/http';
import { computed, inject } from '@angular/core';
import {
  patchState,
  signalStore,
  withComputed,
  withMethods,
  withState,
} from '@ngrx/signals';
import { AuthApi, UserApi } from '@freelance-platform/client-api';
import { resolveHttpErrorMessage } from '@freelance-platform/http';
import {
  AuthSession,
  AuthState,
  LoginUserRequest,
  toAuthSession,
  UserResponse,
} from '@freelance-platform/shared-types';
import {
  catchError,
  finalize,
  map,
  Observable,
  of,
  shareReplay,
  tap,
  throwError,
} from 'rxjs';

const initialState: AuthState = {
  user: null,
  profile: null,
  isLoading: false,
  error: null,
  isSessionResolved: false,
};

const resolvedGuestState: AuthState = {
  user: null,
  profile: null,
  isLoading: false,
  error: null,
  isSessionResolved: true,
};

export const AuthStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withComputed(({ user }) => ({
    isAuthenticated: computed(() => user() !== null),
  })),
  withMethods((store, authApi = inject(AuthApi), userApi = inject(UserApi)) => {
    let sessionRequest: Observable<boolean> | null = null;

    const ensureSession = (): Observable<boolean> => {
      if (sessionRequest) {
        return sessionRequest;
      }

      patchState(store, { isLoading: true, error: null });

      sessionRequest = authApi.me().pipe(
        tap((user) => {
          patchState(store, {
            user: toAuthSession(user),
            error: null,
            isLoading: false,
            isSessionResolved: true,
          });
        }),
        map(() => true),
        catchError((error: unknown) => {
          if (error instanceof HttpErrorResponse && error.status === 401) {
            patchState(store, resolvedGuestState);
            return of(false);
          }

          patchState(store, {
            isLoading: false,
            error: resolveHttpErrorMessage(
              error,
              'Не удалось загрузить профиль',
            ),
          });

          return of(store.user() !== null);
        }),
        finalize(() => {
          sessionRequest = null;
        }),
        shareReplay({ bufferSize: 1, refCount: false }),
      );

      return sessionRequest;
    };

    return {
      setUser(user: AuthSession): void {
        patchState(store, {
          user,
          error: null,
          isLoading: false,
          isSessionResolved: true,
        });
      },
      setProfile(profile: UserResponse): void {
        patchState(store, { profile });
      },
      loadProfile(): Observable<UserResponse> {
        return userApi.me().pipe(
          tap((profile) => {
            patchState(store, { profile });
          }),
        );
      },
      clear(): void {
        patchState(store, resolvedGuestState);
      },
      setLoading(isLoading: boolean): void {
        patchState(store, { isLoading });
      },
      setError(error: string | null): void {
        patchState(store, { error, isLoading: false });
      },
      ensureSession,
      login(body: LoginUserRequest): Observable<AuthSession> {
        patchState(store, { isLoading: true, error: null });

        return authApi.login(body).pipe(
          tap((user) => {
            patchState(store, {
              user: toAuthSession(user),
              error: null,
              isLoading: false,
              isSessionResolved: true,
            });
          }),
          catchError((error: unknown) => {
            patchState(store, {
              error: resolveHttpErrorMessage(error, 'Не удалось войти'),
              isLoading: false,
            });
            return throwError(() => error);
          }),
        );
      },
      logout(): Observable<void> {
        patchState(store, { isLoading: true, error: null });

        const request = authApi.logout().pipe(
          map(() => undefined),
          catchError(() => of(undefined)),
          tap(() => {
            patchState(store, resolvedGuestState);
          }),
          shareReplay({ bufferSize: 1, refCount: false }),
        );

        request.subscribe();

        return request;
      },
      bootstrap(): void {
        ensureSession().subscribe();
      },
    };
  }),
);
