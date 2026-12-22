import type { EmployeeWithRelations } from './directory';

export enum Role {
  ADMIN = 'ADMIN',
  EMPLOYEE = 'EMPLOYEE',
  VIEWER = 'VIEWER',
}

export interface User {
  id: string;
  email: string;
  passwordHash: string;
  role: Role;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export type PublicUser = Omit<User, 'passwordHash'>;

export interface AuthUser extends PublicUser {
  profile: EmployeeWithRelations | null;
  canCreateEvents: boolean;
  isDepartmentHead: boolean;
  canSwitchRoles: boolean;
  switchableRoles: Role[];
}

export interface RegisterPayload {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  jobTitle: string;
  departmentId: string;
  phone?: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface ForgotPasswordPayload {
  email: string;
}

export interface ResetPasswordPayload {
  token: string;
  email: string;
  password: string;
  passwordConfirmation: string;
}

export interface AuthResponse {
  user: AuthUser;
  token: string;
}
