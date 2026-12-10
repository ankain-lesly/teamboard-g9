import { create } from 'zustand';
import { useShallow } from 'zustand/react/shallow';
import { AuthUser, Department, Role } from '@/lib/types';
import { USER_PROFILE } from '../data/dashboardData';

const DEFAULT_DEPARTMENT: Department = {
  id: 'dept-ops',
  name: 'Operations & Finance',
  description: 'Financial planning, procurement, and internal operations.',
};

const INITIAL_AUTH_USER: AuthUser = {
  id: 'usr-emma',
  email: USER_PROFILE.email,
  role: Role.ADMIN,
  isActive: true,
  createdAt: '2025-01-15T09:00:00.000Z',
  updatedAt: '2026-12-01T10:30:00.000Z',
  profile: {
    id: 'emp-emma',
    firstName: 'Emma',
    lastName: 'Parson',
    jobTitle: 'Finance Lead',
    phone: '+1 (415) 555-0142',
    avatarUrl: USER_PROFILE.avatarUrl,
    userId: 'usr-emma',
    departmentId: DEFAULT_DEPARTMENT.id,
    user: {
      id: 'usr-emma',
      email: USER_PROFILE.email,
      role: Role.ADMIN,
      isActive: true,
      createdAt: '2025-01-15T09:00:00.000Z',
      updatedAt: '2026-12-01T10:30:00.000Z',
    },
    department: DEFAULT_DEPARTMENT,
  },
};

interface SessionState {
  currentUser: AuthUser;
  setCurrentUser: (user: AuthUser) => void;
  switchRole: (role: Role) => void;
  updateProfileSnapshot: (patch: {
    firstName?: string;
    lastName?: string;
    jobTitle?: string;
    phone?: string | null;
    department?: Department;
  }) => void;
}

export const useSessionStore = create<SessionState>((set) => ({
  currentUser: INITIAL_AUTH_USER,
  setCurrentUser: (user) => set({ currentUser: user }),
  switchRole: (role) =>
    set((state) => ({
      currentUser: {
        ...state.currentUser,
        role,
        profile: state.currentUser.profile
          ? {
              ...state.currentUser.profile,
              user: { ...state.currentUser.profile.user, role },
            }
          : null,
      },
    })),
  updateProfileSnapshot: (patch) =>
    set((state) => {
      const prevProfile = state.currentUser.profile;
      if (!prevProfile) return state;
      const nextDepartment = patch.department ?? prevProfile.department;
      return {
        currentUser: {
          ...state.currentUser,
          updatedAt: new Date().toISOString(),
          profile: {
            ...prevProfile,
            firstName: patch.firstName ?? prevProfile.firstName,
            lastName: patch.lastName ?? prevProfile.lastName,
            jobTitle: patch.jobTitle ?? prevProfile.jobTitle,
            phone:
              patch.phone !== undefined ? patch.phone : prevProfile.phone,
            departmentId: nextDepartment.id,
            department: nextDepartment,
          },
        },
      };
    }),
}));

export function usePermissions() {
  return useSessionStore(
    useShallow((state) => {
      const role = state.currentUser.role;
      const isAdmin = role === Role.ADMIN;
      const isEmployee = role === Role.EMPLOYEE;
      return {
        role,
        isAdmin,
        isViewer: role === Role.VIEWER,
        canManageEmployees: isAdmin,
        canManageDepartments: isAdmin,
        canCreateAnnouncement: isAdmin || isEmployee,
        canPinAnnouncement: isAdmin,
        canDeleteAnyAnnouncement: isAdmin,
        canUploadDocument: isAdmin || isEmployee,
        canDeleteAnyDocument: isAdmin,
        canManageDocumentCategories: isAdmin,
        canSubmitFeedback: true,
      };
    })
  );
}
