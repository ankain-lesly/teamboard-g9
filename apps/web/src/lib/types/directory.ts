import type { PublicUser, Role } from './auth';

export interface Department {
  id: string;
  name: string;
  description: string | null;
  headId?: string | null;
  head?: DepartmentHead | null;
}

export interface DepartmentHead {
  id: string;
  fullName: string;
  email: string;
  jobTitle: string | null;
  avatarUrl: string | null;
}

export interface EmployeeProfile {
  id: string;
  firstName: string;
  lastName: string;
  jobTitle: string;
  phone: string | null;
  avatarUrl: string | null;
  userId: string;
  departmentId: string;
}

export interface EmployeeWithRelations extends EmployeeProfile {
  user: PublicUser;
  department: Department;
}

export interface DepartmentWithCount extends Department {
  employeeCount: number;
  announcementCount: number;
}

export interface EmployeeQueryParams {
  search?: string;
  departmentId?: string;
  role?: Role;
  isActive?: boolean;
  page?: number;
  perPage?: number;
}

export interface CreateEmployeePayload {
  email: string;
  password: string;
  role?: Role;
  firstName: string;
  lastName: string;
  jobTitle: string;
  departmentId: string;
  phone?: string | null;
  avatarUrl?: string | null;
}

export interface UpdateEmployeePayload {
  role?: Role;
  isActive?: boolean;
  firstName?: string;
  lastName?: string;
  jobTitle?: string;
  departmentId?: string;
  phone?: string | null;
  avatarUrl?: string | null;
}

export interface CreateDepartmentPayload {
  name: string;
  description?: string | null;
  headId?: string | null;
}

export interface UpdateDepartmentPayload {
  name?: string;
  description?: string | null;
  headId?: string | null;
}
