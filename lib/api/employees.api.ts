import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query';
import {
  ApiResponse,
  CreateEmployeePayload,
  EmployeeQueryParams,
  EmployeeWithRelations,
  PaginatedResponse,
  Role,
  UpdateEmployeePayload,
} from '@/lib/types';
import { mockDepartments, mockEmployees, simulateLatency } from './mockDb';
import { OVERVIEW_QUERY_KEYS, WORKSPACE_COUNTS_QUERY_KEY } from './overview';

export const EMPLOYEES_QUERY_KEY = ['employees'] as const;
const DEFAULT_PAGE_SIZE = 6;

export function useInfiniteEmployeesQuery(
  params: Omit<EmployeeQueryParams, 'page' | 'perPage'>
) {
  return useInfiniteQuery({
    queryKey: [...EMPLOYEES_QUERY_KEY, params],
    initialPageParam: 1,
    queryFn: async ({ pageParam }) => {
      const q = (params.search ?? '').trim().toLowerCase();
      const filtered = mockEmployees.filter((emp) => {
        if (params.departmentId && params.departmentId !== 'all') {
          if (emp.departmentId !== params.departmentId) return false;
        }
        if (params.role && emp.user.role !== params.role) {
          return false;
        }
        if (params.isActive !== undefined && emp.user.isActive !== params.isActive) {
          return false;
        }
        if (q) {
          const fullName = `${emp.firstName} ${emp.lastName}`.toLowerCase();
          const match =
            fullName.includes(q) ||
            emp.jobTitle.toLowerCase().includes(q) ||
            emp.user.email.toLowerCase().includes(q) ||
            emp.department.name.toLowerCase().includes(q);
          if (!match) return false;
        }
        return true;
      });

      const pageSize = DEFAULT_PAGE_SIZE;
      const start = (pageParam - 1) * pageSize;
      const slice = filtered.slice(start, start + pageSize);
      const total = filtered.length;
      const totalPages = Math.max(1, Math.ceil(total / pageSize));

      return simulateLatency<PaginatedResponse<EmployeeWithRelations>>(
        {
          data: slice,
          meta: {
            page: pageParam,
            perPage: pageSize,
            total,
            totalPages,
          },
        },
        260
      );
    },
    getNextPageParam: (lastPage) =>
      lastPage.meta.page < lastPage.meta.totalPages
        ? lastPage.meta.page + 1
        : undefined,
  });
}

export function useCreateEmployeeMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: CreateEmployeePayload) => {
      const now = new Date().toISOString();
      const userId = `usr-${Date.now()}`;
      const department =
        mockDepartments.find((d) => d.id === payload.departmentId) ??
        mockDepartments[0];

      const created: EmployeeWithRelations = {
        id: `emp-${Date.now()}`,
        firstName: payload.firstName.trim(),
        lastName: payload.lastName.trim(),
        jobTitle: payload.jobTitle.trim(),
        phone: payload.phone?.trim() || null,
        avatarUrl: payload.avatarUrl ?? null,
        userId,
        departmentId: department.id,
        department,
        user: {
          id: userId,
          email: payload.email.trim(),
          role: payload.role ?? Role.EMPLOYEE,
          isActive: true,
          createdAt: now,
          updatedAt: now,
        },
      };

      mockEmployees.unshift(created);
      return simulateLatency<ApiResponse<EmployeeWithRelations>>(
        { data: created, message: 'Employee added' },
        240
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: EMPLOYEES_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: ['departments'] });
      queryClient.invalidateQueries({ queryKey: WORKSPACE_COUNTS_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: OVERVIEW_QUERY_KEYS.headcount });
      queryClient.invalidateQueries({ queryKey: OVERVIEW_QUERY_KEYS.activity });
      queryClient.invalidateQueries({ queryKey: OVERVIEW_QUERY_KEYS.calendarRoot });
      queryClient.invalidateQueries({ queryKey: OVERVIEW_QUERY_KEYS.digest });
      queryClient.invalidateQueries({ queryKey: OVERVIEW_QUERY_KEYS.notices });
      queryClient.invalidateQueries({ queryKey: ['search'] });
    },
  });
}

export function useUpdateEmployeeMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      payload,
    }: {
      id: string;
      payload: UpdateEmployeePayload;
    }) => {
      const idx = mockEmployees.findIndex((e) => e.id === id);
      if (idx === -1) throw new Error('Employee not found');

      const existing = mockEmployees[idx];
      const nextDept = payload.departmentId
        ? mockDepartments.find((d) => d.id === payload.departmentId) ??
          existing.department
        : existing.department;

      const updated: EmployeeWithRelations = {
        ...existing,
        firstName: payload.firstName?.trim() ?? existing.firstName,
        lastName: payload.lastName?.trim() ?? existing.lastName,
        jobTitle: payload.jobTitle?.trim() ?? existing.jobTitle,
        phone: payload.phone !== undefined ? payload.phone : existing.phone,
        departmentId: nextDept.id,
        department: nextDept,
        user: {
          ...existing.user,
          role: payload.role ?? existing.user.role,
          isActive:
            payload.isActive !== undefined
              ? payload.isActive
              : existing.user.isActive,
          updatedAt: new Date().toISOString(),
        },
      };

      mockEmployees[idx] = updated;
      return simulateLatency<ApiResponse<EmployeeWithRelations>>(
        { data: updated, message: 'Employee updated' },
        220
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: EMPLOYEES_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: ['departments'] });
      queryClient.invalidateQueries({ queryKey: WORKSPACE_COUNTS_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: OVERVIEW_QUERY_KEYS.headcount });
      queryClient.invalidateQueries({ queryKey: OVERVIEW_QUERY_KEYS.activity });
      queryClient.invalidateQueries({ queryKey: OVERVIEW_QUERY_KEYS.calendarRoot });
      queryClient.invalidateQueries({ queryKey: OVERVIEW_QUERY_KEYS.digest });
      queryClient.invalidateQueries({ queryKey: OVERVIEW_QUERY_KEYS.notices });
      queryClient.invalidateQueries({ queryKey: ['search'] });
    },
  });
}

export function useToggleEmployeeActiveMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const idx = mockEmployees.findIndex((e) => e.id === id);
      if (idx === -1) throw new Error('Employee not found');

      const existing = mockEmployees[idx];
      const updated: EmployeeWithRelations = {
        ...existing,
        user: {
          ...existing.user,
          isActive: !existing.user.isActive,
          updatedAt: new Date().toISOString(),
        },
      };
      mockEmployees[idx] = updated;
      return simulateLatency<ApiResponse<EmployeeWithRelations>>(
        { data: updated },
        200
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: EMPLOYEES_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: ['departments'] });
      queryClient.invalidateQueries({ queryKey: WORKSPACE_COUNTS_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: OVERVIEW_QUERY_KEYS.headcount });
      queryClient.invalidateQueries({ queryKey: OVERVIEW_QUERY_KEYS.activity });
      queryClient.invalidateQueries({ queryKey: OVERVIEW_QUERY_KEYS.calendarRoot });
      queryClient.invalidateQueries({ queryKey: OVERVIEW_QUERY_KEYS.digest });
      queryClient.invalidateQueries({ queryKey: OVERVIEW_QUERY_KEYS.notices });
      queryClient.invalidateQueries({ queryKey: ['search'] });
    },
  });
}
