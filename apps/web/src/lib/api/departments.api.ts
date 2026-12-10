import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ApiResponse,
  CreateDepartmentPayload,
  Department,
  DepartmentWithCount,
} from '@/lib/types';
import { apiRequest } from './client';
import {
  ApiDepartment,
  LaravelPaginatedResponse,
  mapDepartment,
  mapDepartmentWithCount,
} from './mappers';
import { OVERVIEW_QUERY_KEYS, WORKSPACE_COUNTS_QUERY_KEY } from './overview';

export const DEPARTMENTS_QUERY_KEY = ['departments'] as const;

export function useDepartmentsQuery() {
  return useQuery({
    queryKey: DEPARTMENTS_QUERY_KEY,
    queryFn: async (): Promise<ApiResponse<DepartmentWithCount[]>> => {
      const response = await apiRequest<
        LaravelPaginatedResponse<ApiDepartment>
      >('/departments', {
        query: { per_page: 100 },
      });

      return {
        data: response.data.map(mapDepartmentWithCount),
      };
    },
  });
}

export function useCreateDepartmentMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (
      payload: CreateDepartmentPayload
    ): Promise<ApiResponse<Department>> => {
      const response = await apiRequest<{ data: ApiDepartment }>(
        '/departments',
        {
          method: 'POST',
          body: {
            name: payload.name.trim(),
            description: payload.description?.trim() || null,
          },
        }
      );

      return {
        data: mapDepartment(response.data),
        message: 'Department created',
      };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: DEPARTMENTS_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: WORKSPACE_COUNTS_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: OVERVIEW_QUERY_KEYS.headcount });
      queryClient.invalidateQueries({ queryKey: OVERVIEW_QUERY_KEYS.activity });
      queryClient.invalidateQueries({ queryKey: OVERVIEW_QUERY_KEYS.digest });
      queryClient.invalidateQueries({ queryKey: ['search'] });
    },
  });
}
