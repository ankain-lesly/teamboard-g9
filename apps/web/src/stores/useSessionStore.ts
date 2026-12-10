import { create } from 'zustand';
import { useShallow } from 'zustand/react/shallow';
import { AuthUser, Department, Role } from '@/lib/types';
import { USER_PROFILE } from '../data/dashboardData';

const SESSION_STORAGE_KEY = 'teamboard_auth_session';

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

interface PersistedSession {
  user: AuthUser;
  token: string;
}

function readPersistedSession(): PersistedSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PersistedSession;
    if (!parsed?.user?.id || !parsed?.token) return null;
    return parsed;
  } catch {
    return null;
  }
}

function writePersistedSession(session: PersistedSession | null) {
  if (typeof window === 'undefined') return;
  try {
    if (!session) {
      window.localStorage.removeItem(SESSION_STORAGE_KEY);
    } else {
      window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    }
  } catch {
    // Ignore storage quota errors
  }
}

const initialPersisted = readPersistedSession();

interface SessionState {
  isAuthenticated: boolean;
  token: string | null;
  currentUser: AuthUser;
  loginSession: (user: AuthUser, token: string) => void;
  logoutSession: () => void;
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
  isAuthenticated: Boolean(initialPersisted),
  token: initialPersisted?.token ?? null,
  currentUser: initialPersisted?.user ?? INITIAL_AUTH_USER,
  loginSession: (user, token) => {
    writePersistedSession({ user, token });
    set({
      isAuthenticated: true,
      token,
      currentUser: user,
    });
  },
  logoutSession: () => {
    writePersistedSession(null);
    set({
      isAuthenticated: false,
      token: null,
    });
  },
  setCurrentUser: (user) =>
    set((state) => {
      if (state.isAuthenticated && state.token) {
        writePersistedSession({ user, token: state.token });
      }
      return { currentUser: user };
    }),
  switchRole: (role) =>
    set((state) => {
      const nextUser: AuthUser = {
        ...state.currentUser,
        role,
        profile: state.currentUser.profile
          ? {
              ...state.currentUser.profile,
              user: { ...state.currentUser.profile.user, role },
            }
          : null,
      };
      if (state.isAuthenticated && state.token) {
        writePersistedSession({ user: nextUser, token: state.token });
      }
      return { currentUser: nextUser };
    }),
  updateProfileSnapshot: (patch) =>
    set((state) => {
      const prevProfile = state.currentUser.profile;
      if (!prevProfile) return state;
      const nextDepartment = patch.department ?? prevProfile.department;
      const nextUser: AuthUser = {
        ...state.currentUser,
        updatedAt: new Date().toISOString(),
        profile: {
          ...prevProfile,
          firstName: patch.firstName ?? prevProfile.firstName,
          lastName: patch.lastName ?? prevProfile.lastName,
          jobTitle: patch.jobTitle ?? prevProfile.jobTitle,
          phone: patch.phone !== undefined ? patch.phone : prevProfile.phone,
          departmentId: nextDepartment.id,
          department: nextDepartment,
        },
      };
      if (state.isAuthenticated && state.token) {
        writePersistedSession({ user: nextUser, token: state.token });
      }
      return { currentUser: nextUser };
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
