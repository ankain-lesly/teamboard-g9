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
import { useSessionStore } from '@/stores/useSessionStore';
import { apiRequest } from './client';
import {
  ApiEmployeeProfile,
  LaravelPaginatedResponse,
  mapEmployee,
  mapPaginationMeta,
  mapRoleToApi,
} from './mappers';
import { OVERVIEW_QUERY_KEYS, WORKSPACE_COUNTS_QUERY_KEY } from './overview';

export const EMPLOYEES_QUERY_KEY = ['employees'] as const;
const DEFAULT_PAGE_SIZE = 6;

export function useInfiniteEmployeesQuery(
  params: Omit<EmployeeQueryParams, 'page'>
) {
  const isAuthenticated = useSessionStore((s) => s.isAuthenticated);

  return useInfiniteQuery({
    queryKey: [...EMPLOYEES_QUERY_KEY, params],
    initialPageParam: 1,
    enabled: isAuthenticated,
    queryFn: async ({
      pageParam,
    }): Promise<PaginatedResponse<EmployeeWithRelations>> => {
      const response = await apiRequest<
        LaravelPaginatedResponse<ApiEmployeeProfile>
      >('/employees', {
        query: {
          page: pageParam,
          per_page: params.perPage ?? DEFAULT_PAGE_SIZE,
          search: params.search?.trim() || undefined,
          department_id:
            params.departmentId && params.departmentId !== 'all'
              ? params.departmentId
              : undefined,
          role: params.role ? mapRoleToApi(params.role) : undefined,
          is_active:
            params.isActive !== undefined ? String(params.isActive) : undefined,
        },
      });

      return {
        data: response.data.map((item) => mapEmployee(item)),
        meta: mapPaginationMeta(response.meta),
      };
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
    mutationFn: async (
      payload: CreateEmployeePayload
    ): Promise<ApiResponse<EmployeeWithRelations>> => {
      const response = await apiRequest<{ data: ApiEmployeeProfile }>(
        '/employees',
        {
          method: 'POST',
          body: {
            email: payload.email.trim().toLowerCase(),
            password: payload.password,
            role: mapRoleToApi(payload.role ?? Role.EMPLOYEE),
            first_name: payload.firstName.trim(),
            last_name: payload.lastName.trim(),
            job_title: payload.jobTitle.trim(),
            phone: payload.phone?.trim() || null,
            avatar_url: payload.avatarUrl ?? null,
            department_id: payload.departmentId,
          },
        }
      );

      return {
        data: mapEmployee(response.data),
        message: 'Employee added',
      };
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
    }): Promise<ApiResponse<EmployeeWithRelations>> => {
      const body: Record<string, unknown> = {};
      if (payload.firstName !== undefined) body.first_name = payload.firstName.trim();
      if (payload.lastName !== undefined) body.last_name = payload.lastName.trim();
      if (payload.jobTitle !== undefined) body.job_title = payload.jobTitle.trim();
      if (payload.phone !== undefined) body.phone = payload.phone?.trim() || null;
      if (payload.avatarUrl !== undefined) body.avatar_url = payload.avatarUrl;
      if (payload.departmentId !== undefined) body.department_id = payload.departmentId;
      if (payload.role !== undefined) body.role = mapRoleToApi(payload.role);
      if (payload.isActive !== undefined) body.is_active = payload.isActive;

      const response = await apiRequest<{ data: ApiEmployeeProfile }>(
        `/employees/${id}`,
        {
          method: 'PUT',
          body,
        }
      );

      return {
        data: mapEmployee(response.data),
        message: 'Employee updated',
      };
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

export interface ToggleEmployeeActiveInput {
  id: string;
  isActive: boolean;
}

export function useToggleEmployeeActiveMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      isActive,
    }: ToggleEmployeeActiveInput): Promise<ApiResponse<EmployeeWithRelations>> => {
      const response = await apiRequest<{ data: ApiEmployeeProfile }>(
        `/employees/${id}`,
        {
          method: 'PUT',
          body: { is_active: isActive },
        }
      );

      return {
        data: mapEmployee(response.data),
      };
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
