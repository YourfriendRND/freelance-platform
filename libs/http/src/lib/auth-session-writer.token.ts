import { InjectionToken } from '@angular/core';
import { AuthSession } from '@freelance-platform/shared-types';

export type AuthSessionWriter = (session: AuthSession) => void;

export const AUTH_SESSION_WRITER = new InjectionToken<AuthSessionWriter>(
  'AUTH_SESSION_WRITER',
);
