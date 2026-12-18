import { create } from 'zustand';
import { useShallow } from 'zustand/react/shallow';
import { AuthUser, Department, Role } from '@/lib/types';

const SESSION_STORAGE_KEY = 'teamboard_auth_session';

const EMPTY_AUTH_USER: AuthUser = {
  id: '',
  email: '',
  role: Role.VIEWER,
  isActive: false,
  createdAt: '',
  updatedAt: '',
  profile: null,
  canCreateEvents: false,
  isDepartmentHead: false,
  canSwitchRoles: false,
  switchableRoles: [],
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
  currentUser: initialPersisted?.user ?? EMPTY_AUTH_USER,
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
      currentUser: EMPTY_AUTH_USER,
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
      const canSwitchRoles =
        state.currentUser.canSwitchRoles ||
        state.currentUser.role === Role.ADMIN ||
        state.currentUser.role === Role.EMPLOYEE;
      const baseSwitchableRoles =
        (state.currentUser.switchableRoles?.length ?? 0) > 0
          ? state.currentUser.switchableRoles
          : state.currentUser.role === Role.ADMIN
            ? [Role.ADMIN, Role.EMPLOYEE, Role.VIEWER]
            : state.currentUser.role === Role.EMPLOYEE
              ? [Role.EMPLOYEE, Role.VIEWER]
              : [];
      const allowedRoles =
        canSwitchRoles ? baseSwitchableRoles : [state.currentUser.role];
      if (!allowedRoles.includes(role)) return state;

      const switchableRoles =
        baseSwitchableRoles.length > 0
          ? baseSwitchableRoles
          : role === Role.ADMIN
            ? [Role.ADMIN, Role.EMPLOYEE, Role.VIEWER]
            : role === Role.EMPLOYEE
              ? [Role.EMPLOYEE, Role.VIEWER]
              : [];

      const nextUser: AuthUser = {
        ...state.currentUser,
        role,
        canCreateEvents:
          role === Role.ADMIN ||
          (role === Role.EMPLOYEE && state.currentUser.isDepartmentHead),
        canSwitchRoles,
        switchableRoles,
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
        isDepartmentHead: state.currentUser.isDepartmentHead,
        isViewer: role === Role.VIEWER,
        canManageEmployees:
          isAdmin ||
          (isEmployee && state.currentUser.isDepartmentHead),
        canManageDepartments:
          isAdmin ||
          (isEmployee &&
            state.currentUser.isDepartmentHead &&
            state.currentUser.profile?.department.name === 'Human Resources'),
        canCreateAnnouncement: isAdmin || isEmployee,
        canPinAnnouncement: isAdmin,
        canDeleteAnyAnnouncement: isAdmin,
        canUploadDocument: isAdmin || isEmployee,
        canDeleteAnyDocument: isAdmin,
        canManageDocumentCategories: isAdmin,
        canSubmitFeedback: true,
        canCreateEvents:
          isAdmin || (isEmployee && state.currentUser.canCreateEvents),
      };
    })
  );
}
