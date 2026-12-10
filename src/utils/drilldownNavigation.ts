import { NavigateFunction } from 'react-router-dom';
import { OverviewDrilldownTarget } from '@/lib/types';
import {
  useAnnouncementsFilterStore,
  useDirectoryFilterStore,
  useDocumentsFilterStore,
} from '../stores/usePageFiltersStore';

export function navigateWithDrilldown(
  navigate: NavigateFunction,
  target: OverviewDrilldownTarget
) {
  if (target.route === '/directory') {
    const store = useDirectoryFilterStore.getState();
    store.reset();
    if (target.departmentId) store.setDepartmentId(target.departmentId);
    if (target.role) store.setRole(target.role);
    if (target.search) store.setSearch(target.search);
  } else if (target.route === '/announcements') {
    const store = useAnnouncementsFilterStore.getState();
    store.reset();
    if (target.departmentId) store.setDepartmentId(target.departmentId);
    if (target.pinnedOnly) store.setPinnedOnly(true);
    if (target.search) store.setSearch(target.search);
  } else if (target.route === '/documents') {
    const store = useDocumentsFilterStore.getState();
    store.reset();
    if (target.categoryId) store.setCategoryId(target.categoryId);
    if (target.search) store.setSearch(target.search);
  }

  navigate(target.route);
}
