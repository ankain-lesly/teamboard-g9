import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AuthUser, Department, Role } from '@/lib/types';
import { useSessionStore } from '@/src/stores/useSessionStore';
import { mockDepartments, mockEmployees, simulateLatency } from './mockDb';

export const AUTH_QUERY_KEY = ['auth', 'me'] as const;

export function useCurrentUserQuery() {
  const currentUser = useSessionStore((s) => s.currentUser);
  return useQuery({
    queryKey: [...AUTH_QUERY_KEY, currentUser.role, currentUser.updatedAt],
    queryFn: () => simulateLatency<AuthUser>(currentUser, 80),
    initialData: currentUser,
  });
}

export function useSwitchRoleMutation() {
  const queryClient = useQueryClient();
  const switchRole = useSessionStore((s) => s.switchRole);

  return useMutation({
    mutationFn: async (nextRole: Role) => {
      await simulateLatency(nextRole, 120);
      switchRole(nextRole);
      return nextRole;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: AUTH_QUERY_KEY });
    },
  });
}

export function useUpdateProfileMutation() {
  const queryClient = useQueryClient();
  const currentUser = useSessionStore((s) => s.currentUser);
  const updateProfileSnapshot = useSessionStore((s) => s.updateProfileSnapshot);

  return useMutation({
    mutationFn: async (patch: {
      firstName: string;
      lastName: string;
      jobTitle: string;
      phone: string | null;
      departmentId: string;
    }) => {
      const dept: Department | undefined = mockDepartments.find(
        (d) => d.id === patch.departmentId
      );
      await simulateLatency(patch, 220);

      updateProfileSnapshot({
        firstName: patch.firstName,
        lastName: patch.lastName,
        jobTitle: patch.jobTitle,
        phone: patch.phone,
        department: dept,
      });

      // Keep mockEmployees synced
      const empIdx = mockEmployees.findIndex(
        (e) => e.userId === currentUser.id
      );
      if (empIdx !== -1) {
        mockEmployees[empIdx] = {
          ...mockEmployees[empIdx],
          firstName: patch.firstName,
          lastName: patch.lastName,
          jobTitle: patch.jobTitle,
          phone: patch.phone,
          departmentId: dept?.id ?? mockEmployees[empIdx].departmentId,
          department: dept ?? mockEmployees[empIdx].department,
        };
      }

      return patch;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: AUTH_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: ['employees'] });
      queryClient.invalidateQueries({ queryKey: ['overview'] });
    },
  });
}
