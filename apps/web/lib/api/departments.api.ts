import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ApiResponse,
  CreateDepartmentPayload,
  Department,
  DepartmentWithCount,
} from '@/lib/types';
import {
  mockAnnouncements,
  mockDepartments,
  mockEmployees,
  simulateLatency,
} from './mockDb';
import { OVERVIEW_QUERY_KEYS, WORKSPACE_COUNTS_QUERY_KEY } from './overview';

export const DEPARTMENTS_QUERY_KEY = ['departments'] as const;

export function useDepartmentsQuery() {
  return useQuery({
    queryKey: DEPARTMENTS_QUERY_KEY,
    queryFn: async () => {
      const enriched: DepartmentWithCount[] = mockDepartments.map((dept) => ({
        ...dept,
        employeeCount: mockEmployees.filter(
          (emp) => emp.departmentId === dept.id && emp.user.isActive
        ).length,
        announcementCount: mockAnnouncements.filter(
          (ann) => ann.departmentId === dept.id
        ).length,
      }));
      return simulateLatency<ApiResponse<DepartmentWithCount[]>>(
        { data: enriched },
        200
      );
    },
  });
}

export function useCreateDepartmentMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: CreateDepartmentPayload) => {
      const created: Department = {
        id: `dept-${Date.now()}`,
        name: payload.name.trim(),
        description: payload.description?.trim() || null,
      };
      mockDepartments.push(created);
      return simulateLatency<ApiResponse<Department>>(
        { data: created, message: 'Department created' },
        240
      );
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
