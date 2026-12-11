import { UserResponse } from './auth-client.type';
import { AuthSession } from './auth-session.type';

export type AuthState = {
  user: AuthSession | null;
  profile: UserResponse | null;
  isLoading: boolean;
  error: string | null;
  isSessionResolved: boolean;
};
