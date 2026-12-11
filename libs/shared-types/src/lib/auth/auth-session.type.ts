import { UserRole } from '../user/user-role';

export type AuthSession = {
  id: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  avatarUrl: string | null;
};

type AuthSessionSource = {
  id: string;
  firstName: string;
  lastName?: string | null;
  role: UserRole;
  avatarUrl: string | null;
};

export function toAuthSession(source: AuthSessionSource): AuthSession {
  return {
    id: source.id,
    firstName: source.firstName,
    lastName: source.lastName ?? '',
    role: source.role,
    avatarUrl: source.avatarUrl,
  };
}
