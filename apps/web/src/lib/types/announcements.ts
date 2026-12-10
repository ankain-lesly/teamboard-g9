import type { Role } from './auth';
import type { Department, EmployeeProfile } from './directory';

export interface Announcement {
  id: string;
  title: string;
  content: string;
  isPinned: boolean;
  createdAt: string;
  updatedAt: string;
  authorId: string;
  departmentId: string | null;
}

export interface AnnouncementAuthor {
  id: string;
  email: string;
  role: Role;
  profile: Pick<
    EmployeeProfile,
    'id' | 'firstName' | 'lastName' | 'jobTitle' | 'avatarUrl'
  > | null;
}

export interface AnnouncementWithRelations extends Announcement {
  author: AnnouncementAuthor;
  department: Department | null;
}

export interface AnnouncementQueryParams {
  search?: string;
  departmentId?: string | 'company-wide';
  pinnedOnly?: boolean;
  page?: number;
  perPage?: number;
}

export interface CreateAnnouncementPayload {
  title: string;
  content: string;
  isPinned?: boolean;
  departmentId?: string | null;
}

export interface UpdateAnnouncementPayload {
  title?: string;
  content?: string;
  isPinned?: boolean;
  departmentId?: string | null;
}
