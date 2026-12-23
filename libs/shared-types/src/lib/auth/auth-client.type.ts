import { UserSkill } from '../skill/user-skill.type';
import { UserRole } from '../user/user-role';

export type CreateUserRequest = {
  role: UserRole;
  firstName: string;
  lastName?: string;
  email: string;
  password: string;
};

export type LoginUserRequest = {
  email: string;
  password: string;
};

export type UserResponse = {
  id: string;
  email: string;
  firstName: string;
  lastName?: string;
  role: UserRole;
  createdAt: string;
  rating: number;
  reviewsCount: number;
  avatarUrl: string | null;
  verified: boolean;
  bio?: string | null;
  birthday?: string | null;
  rate?: number | null;
  skills?: UserSkill[];
};

export type PublicUserResponse = Omit<UserResponse, 'email'>;
