import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AuthResponse,
  AuthUser,
  Department,
  EmployeeWithRelations,
  ForgotPasswordPayload,
  LoginPayload,
  ResetPasswordPayload,
  Role,
} from '@/lib/types';
import { useSessionStore } from '@/src/stores/useSessionStore';
import { mockDepartments, mockEmployees, simulateLatency } from './mockDb';
import { OVERVIEW_QUERY_KEYS, WORKSPACE_COUNTS_QUERY_KEY } from './overview';

export const AUTH_QUERY_KEY = ['auth', 'me'] as const;

function employeeToAuthUser(emp: EmployeeWithRelations): AuthUser {
  return {
    id: emp.user.id,
    email: emp.user.email,
    role: emp.user.role,
    isActive: emp.user.isActive,
    createdAt: emp.user.createdAt,
    updatedAt: emp.user.updatedAt,
    profile: emp,
  };
}

export function useCurrentUserQuery() {
  const currentUser = useSessionStore((s) => s.currentUser);
  const isAuthenticated = useSessionStore((s) => s.isAuthenticated);
  return useQuery({
    queryKey: [
      ...AUTH_QUERY_KEY,
      isAuthenticated,
      currentUser.id,
      currentUser.role,
      currentUser.updatedAt,
    ],
    queryFn: () => simulateLatency<AuthUser>(currentUser, 80),
    initialData: currentUser,
    enabled: isAuthenticated,
  });
}

export function useLoginMutation() {
  const queryClient = useQueryClient();
  const loginSession = useSessionStore((s) => s.loginSession);

  return useMutation({
    mutationFn: async (payload: LoginPayload): Promise<AuthResponse> => {
      const email = payload.email.trim().toLowerCase();
      const password = payload.password;

      await simulateLatency(null, 280);

      if (!email || !email.includes('@')) {
        throw new Error('Please enter a valid work email address.');
      }
      if (!password || password.length < 6) {
        throw new Error('Password must be at least 6 characters.');
      }

      const matched = mockEmployees.find(
        (e) => e.user.email.toLowerCase() === email
      );

      if (!matched) {
        throw new Error(
          'No TeamBoard account found for that email. Contact your workspace administrator.'
        );
      }

      if (!matched.user.isActive) {
        throw new Error(
          'This account has been deactivated. Contact a workspace administrator.'
        );
      }

      const user = employeeToAuthUser(matched);
      const token = `tb_mock_${matched.user.id}_${Date.now()}`;
      loginSession(user, token);

      return { user, token };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: AUTH_QUERY_KEY });
    },
  });
}



export function useForgotPasswordMutation() {
  return useMutation({
    mutationFn: async (
      payload: ForgotPasswordPayload
    ): Promise<{ email: string; resetToken: string }> => {
      const email = payload.email.trim().toLowerCase();
      await simulateLatency(null, 260);

      if (!email || !email.includes('@')) {
        throw new Error('Enter a valid email address.');
      }

      const matched = mockEmployees.find(
        (e) => e.user.email.toLowerCase() === email
      );
      if (!matched) {
        throw new Error('No TeamBoard account is registered with that email.');
      }

      return {
        email: matched.user.email,
        resetToken: `TB-RESET-${String(Date.now()).slice(-4)}`,
      };
    },
  });
}

export function useResetPasswordMutation() {
  return useMutation({
    mutationFn: async (payload: ResetPasswordPayload) => {
      await simulateLatency(null, 260);

      if (!payload.token.trim()) {
        throw new Error('Reset code is required.');
      }
      if (!payload.email.trim() || !payload.email.includes('@')) {
        throw new Error('Valid email is required.');
      }
      if (payload.password.length < 6) {
        throw new Error('New password must be at least 6 characters.');
      }
      if (payload.password !== payload.passwordConfirmation) {
        throw new Error('Passwords do not match.');
      }

      const idx = mockEmployees.findIndex(
        (e) => e.user.email.toLowerCase() === payload.email.trim().toLowerCase()
      );
      if (idx === -1) {
        throw new Error('No matching TeamBoard account found.');
      }

      mockEmployees[idx] = {
        ...mockEmployees[idx],
        user: {
          ...mockEmployees[idx].user,
          updatedAt: new Date().toISOString(),
        },
      };

      return { email: mockEmployees[idx].user.email };
    },
  });
}

export function useLogoutMutation() {
  const queryClient = useQueryClient();
  const logoutSession = useSessionStore((s) => s.logoutSession);

  return useMutation({
    mutationFn: async () => {
      await simulateLatency(null, 140);
      logoutSession();
      return true;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: AUTH_QUERY_KEY });
    },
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
