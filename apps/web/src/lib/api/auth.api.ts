import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AuthResponse,
  AuthUser,
  ForgotPasswordPayload,
  LoginPayload,
  ResetPasswordPayload,
  Role,
} from '@/lib/types';
import { useSessionStore } from '@/stores/useSessionStore';
import { apiRequest } from './client';
import { ApiUser, mapAuthUser } from './mappers';
import { OVERVIEW_QUERY_KEYS, WORKSPACE_COUNTS_QUERY_KEY } from './overview';

export const AUTH_QUERY_KEY = ['auth', 'me'] as const;

const ULID_PATTERN = /^[0-9A-HJKMNP-TV-Z]{26}$/i;

export function useCurrentUserQuery() {
  const currentUser = useSessionStore((s) => s.currentUser);
  const isAuthenticated = useSessionStore((s) => s.isAuthenticated);
  const token = useSessionStore((s) => s.token);

  return useQuery({
    queryKey: [...AUTH_QUERY_KEY, isAuthenticated, token],
    queryFn: async (): Promise<AuthUser> => {
      const response = await apiRequest<{ data: ApiUser }>('/auth/me');
      const mapped = mapAuthUser(response.data);
      const store = useSessionStore.getState();
      const previewRole = store.currentUser.role;
      const keepPreviewRole =
        mapped.canSwitchRoles &&
        (mapped.switchableRoles.includes(previewRole) ||
          previewRole === Role.ADMIN);
      const current = keepPreviewRole
        ? {
            ...mapped,
            role: previewRole,
            canCreateEvents:
              previewRole === Role.ADMIN ||
              (previewRole === Role.EMPLOYEE &&
                mapped.isDepartmentHead),
            profile: mapped.profile
              ? {
                  ...mapped.profile,
                  user: {
                    ...mapped.profile.user,
                    role: previewRole,
                  },
                }
              : null,
          }
        : mapped;
      store.setCurrentUser(current);
      return current;
    },
    initialData: currentUser,
    enabled: isAuthenticated && Boolean(token),
    staleTime: 60_000,
    retry: false,
  });
}

export function useLoginMutation() {
  const queryClient = useQueryClient();
  const loginSession = useSessionStore((s) => s.loginSession);

  return useMutation({
    mutationFn: async (payload: LoginPayload): Promise<AuthResponse> => {
      const email = payload.email.trim().toLowerCase();
      const password = payload.password;

      if (!email || !email.includes('@')) {
        throw new Error('Please enter a valid work email address.');
      }
      if (!password) {
        throw new Error('Password is required.');
      }

      const response = await apiRequest<{
        data: { token: string; user: ApiUser };
        message?: string;
      }>('/auth/login', {
        method: 'POST',
        body: { email, password },
        skipAuth: true,
      });

      const user = mapAuthUser(response.data.user);
      const token = response.data.token;
      loginSession(user, token);

      return { user, token };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: AUTH_QUERY_KEY,
      });
    },
  });
}

export function useForgotPasswordMutation() {
  return useMutation({
    mutationFn: async (
      payload: ForgotPasswordPayload
    ): Promise<{ email: string; message: string }> => {
      const email = payload.email.trim().toLowerCase();

      if (!email || !email.includes('@')) {
        throw new Error('Enter a valid email address.');
      }

      const response = await apiRequest<{ data: null; message?: string }>(
        '/auth/forgot-password',
        {
          method: 'POST',
          body: { email },
          skipAuth: true,
        }
      );

      return {
        email,
        message:
          response.message ||
          'If an admin account exists for that email, a reset link has been sent.',
      };
    },
  });
}

export function useResetPasswordMutation() {
  return useMutation({
    mutationFn: async (payload: ResetPasswordPayload) => {
      const email = payload.email.trim().toLowerCase();
      const token = payload.token.trim();

      if (!token) {
        throw new Error('Reset token is required.');
      }
      if (!email || !email.includes('@')) {
        throw new Error('Valid email is required.');
      }
      if (payload.password.length < 8) {
        throw new Error('New password must be at least 8 characters.');
      }
      if (payload.password !== payload.passwordConfirmation) {
        throw new Error('Passwords do not match.');
      }

      await apiRequest<{ data: null; message?: string }>(
        '/auth/reset-password',
        {
          method: 'POST',
          body: {
            email,
            token,
            password: payload.password,
            password_confirmation: payload.passwordConfirmation,
          },
          skipAuth: true,
        }
      );

      return { email };
    },
  });
}

export function useLogoutMutation() {
  const queryClient = useQueryClient();
  const logoutSession = useSessionStore((s) => s.logoutSession);

  return useMutation({
    mutationFn: async () => {
      try {
        await apiRequest('/auth/logout', { method: 'POST' });
      } catch {
        // Always clear local session even if token was already expired
      } finally {
        logoutSession();
      }
      return true;
    },
    onSuccess: () => {
      queryClient.clear();
    },
  });
}

export function useSwitchRoleMutation() {
  const switchRole = useSessionStore((s) => s.switchRole);
  const currentUser = useSessionStore((s) => s.currentUser);

  return useMutation({
    mutationFn: async (nextRole: Role) => {
      const allowedRoles =
        currentUser.switchableRoles?.length
          ? currentUser.switchableRoles
          : currentUser.role === Role.ADMIN
            ? [Role.ADMIN, Role.EMPLOYEE, Role.VIEWER]
            : currentUser.role === Role.EMPLOYEE
              ? [Role.EMPLOYEE, Role.VIEWER]
              : [];
      if (!allowedRoles.includes(nextRole)) {
        throw new Error(
          `Access denied: this account cannot switch to ${nextRole}.`
        );
      }
      switchRole(nextRole);
      return nextRole;
    },
    onSuccess: () => {
      // Role switching is a persisted preview. Do not refetch or replace /auth/me.
    },
  });
}

export function useUpdateProfileMutation() {
  const queryClient = useQueryClient();
  const setCurrentUser = useSessionStore((s) => s.setCurrentUser);

  return useMutation({
    mutationFn: async (patch: {
      firstName: string;
      lastName: string;
      jobTitle: string;
      phone: string | null;
      departmentId?: string;
    }) => {
      const body: Record<string, string | null> = {
        first_name: patch.firstName.trim(),
        last_name: patch.lastName.trim(),
        job_title: patch.jobTitle.trim(),
        phone: patch.phone?.trim() || null,
      };

      if (patch.departmentId && ULID_PATTERN.test(patch.departmentId)) {
        body.department_id = patch.departmentId;
      }

      const response = await apiRequest<{ data: ApiUser; message?: string }>(
        '/auth/me',
        {
          method: 'PATCH',
          body,
        }
      );

      const updatedUser = mapAuthUser(response.data);
      setCurrentUser(updatedUser);

      return updatedUser;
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
