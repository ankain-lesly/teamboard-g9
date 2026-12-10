import { create } from 'zustand';
import { Role } from '@/lib/types';

interface DirectoryFilterState {
  search: string;
  departmentId: string;
  role: 'ALL' | Role;
  activeOnly: boolean;
  viewMode: 'table' | 'grid';
  setSearch: (search: string) => void;
  setDepartmentId: (departmentId: string) => void;
  setRole: (role: 'ALL' | Role) => void;
  setActiveOnly: (activeOnly: boolean) => void;
  setViewMode: (viewMode: 'table' | 'grid') => void;
  reset: () => void;
}

export const useDirectoryFilterStore = create<DirectoryFilterState>((set) => ({
  search: '',
  departmentId: 'all',
  role: 'ALL',
  activeOnly: false,
  viewMode: 'table',
  setSearch: (search) => set({ search }),
  setDepartmentId: (departmentId) => set({ departmentId }),
  setRole: (role) => set({ role }),
  setActiveOnly: (activeOnly) => set({ activeOnly }),
  setViewMode: (viewMode) => set({ viewMode }),
  reset: () =>
    set({
      search: '',
      departmentId: 'all',
      role: 'ALL',
      activeOnly: false,
    }),
}));

interface AnnouncementsFilterState {
  search: string;
  departmentId: string;
  pinnedOnly: boolean;
  setSearch: (search: string) => void;
  setDepartmentId: (departmentId: string) => void;
  setPinnedOnly: (pinnedOnly: boolean) => void;
  reset: () => void;
}

export const useAnnouncementsFilterStore = create<AnnouncementsFilterState>(
  (set) => ({
    search: '',
    departmentId: 'all',
    pinnedOnly: false,
    setSearch: (search) => set({ search }),
    setDepartmentId: (departmentId) => set({ departmentId }),
    setPinnedOnly: (pinnedOnly) => set({ pinnedOnly }),
    reset: () =>
      set({
        search: '',
        departmentId: 'all',
        pinnedOnly: false,
      }),
  })
);

interface DocumentsFilterState {
  search: string;
  categoryId: string;
  mimeFilter: 'all' | 'pdf' | 'doc' | 'sheet';
  setSearch: (search: string) => void;
  setCategoryId: (categoryId: string) => void;
  setMimeFilter: (mimeFilter: 'all' | 'pdf' | 'doc' | 'sheet') => void;
  reset: () => void;
}

export const useDocumentsFilterStore = create<DocumentsFilterState>((set) => ({
  search: '',
  categoryId: 'all',
  mimeFilter: 'all',
  setSearch: (search) => set({ search }),
  setCategoryId: (categoryId) => set({ categoryId }),
  setMimeFilter: (mimeFilter) => set({ mimeFilter }),
  reset: () =>
    set({
      search: '',
      categoryId: 'all',
      mimeFilter: 'all',
    }),
}));
