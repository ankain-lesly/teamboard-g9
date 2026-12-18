import {
  AnnouncementAuthor,
  AnnouncementWithRelations,
  AuthUser,
  Department,
  DepartmentHead,
  DepartmentWithCount,
  CompanyEvent,
  DocumentCategory,
  DocumentCategoryWithCount,
  DocumentWithRelations,
  EmployeeWithRelations,
  FeedbackCategory,
  FeedbackEntry,
  EventDepartment,
  PaginationMeta,
  PublicUser,
  Role,
} from '@/lib/types';

export interface LaravelPaginationMeta {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

export interface LaravelPaginatedResponse<T> {
  data: T[];
  meta: LaravelPaginationMeta;
}

export interface ApiDepartment {
  id: string;
  name: string;
  description?: string | null;
  employee_count?: number;
  employees_count?: number;
  announcement_count?: number;
  announcements_count?: number;
  head_id?: string | null;
  head?: {
    id: string;
    full_name: string;
    email: string;
    job_title?: string | null;
    avatar_url?: string | null;
  } | null;
  created_at?: string;
  updated_at?: string;
}

export interface ApiUser {
  id: string;
  username?: string;
  email: string;
  role: string;
  is_active?: boolean;
  can_create_events?: boolean;
  is_department_head?: boolean;
  can_switch_roles?: boolean;
  switchable_roles?: string[];
  created_at?: string;
  updated_at?: string;
  profile?: ApiEmployeeProfile | null;
}

export interface ApiEmployeeProfile {
  id: string;
  user_id: string;
  first_name: string;
  last_name: string;
  job_title: string;
  phone?: string | null;
  avatar_url?: string | null;
  department_id?: string;
  department?: ApiDepartment | null;
  user?: ApiUser | null;
  created_at?: string;
  updated_at?: string;
}

export interface ApiAnnouncement {
  id: string;
  title: string;
  content: string;
  is_pinned: boolean;
  author_id?: string;
  department_id?: string | null;
  author?: ApiUser | null;
  department?: ApiDepartment | null;
  created_at: string;
  updated_at: string;
}

export interface ApiDocumentCategory {
  id: string;
  name: string;
  document_count?: number;
  documents_count?: number;
  created_at?: string;
  updated_at?: string;
}

export interface ApiEvent {
  id: string;
  title: string;
  description?: string | null;
  location?: string | null;
  starts_at: string;
  ends_at?: string | null;
  department?: {
    id: string;
    name: string;
    description?: string | null;
    color?: string | null;
    slug?: string | null;
  } | null;
  creator?: {
    id: string;
    full_name: string;
    email: string;
  } | null;
  created_by_id: string;
  attendees_count?: number;
  is_going?: boolean;
  is_assigned_to_me?: boolean;
  is_created_by_me?: boolean;
  can_manage?: boolean;
  can_view_attendees?: boolean;
  attendees?: Array<{
    id: string;
    full_name: string;
    email: string;
    avatar_url?: string | null;
    status: 'going' | 'not_going';
  }>;
  created_at?: string;
  updated_at?: string;
}

export interface ApiDocument {
  id: string;
  title: string;
  file_name: string;
  file_url: string;
  mime_type: string;
  file_size: number;
  category_id?: string;
  uploaded_by_id?: string;
  category?: ApiDocumentCategory | null;
  uploaded_by?: ApiUser | null;
  created_at: string;
  updated_at: string;
}

export interface ApiFeedback {
  id: string;
  category: string;
  subject: string;
  message: string;
  submitted_by_id: string;
  created_at: string;
}

const FALLBACK_DEPARTMENT: Department = {
  id: '',
  name: 'Unassigned',
  description: null,
};

export function mapRoleFromApi(role?: string | null): Role {
  const normalized = (role ?? '').toUpperCase();
  if (normalized === Role.ADMIN) return Role.ADMIN;
  if (normalized === Role.VIEWER) return Role.VIEWER;
  return Role.EMPLOYEE;
}

export function mapRoleToApi(role: Role): 'admin' | 'employee' | 'viewer' {
  return role.toLowerCase() as 'admin' | 'employee' | 'viewer';
}

export function mapPaginationMeta(meta?: LaravelPaginationMeta): PaginationMeta {
  return {
    page: meta?.current_page ?? 1,
    perPage: meta?.per_page ?? 20,
    total: meta?.total ?? 0,
    totalPages: Math.max(1, meta?.last_page ?? 1),
  };
}

export function mapDepartment(raw: ApiDepartment): Department {
  const head: DepartmentHead | null = raw.head
    ? {
        id: raw.head.id,
        fullName: raw.head.full_name,
        email: raw.head.email,
        jobTitle: raw.head.job_title ?? null,
        avatarUrl: raw.head.avatar_url ?? null,
      }
    : null;

  return {
    id: raw.id,
    name: raw.name,
    description: raw.description ?? null,
    headId: raw.head_id ?? head?.id ?? null,
    head,
  };
}

export function mapDepartmentWithCount(raw: ApiDepartment): DepartmentWithCount {
  return {
    ...mapDepartment(raw),
    employeeCount: raw.employee_count ?? raw.employees_count ?? 0,
    announcementCount: raw.announcement_count ?? raw.announcements_count ?? 0,
  };
}

export function mapPublicUser(raw: ApiUser): PublicUser {
  const now = new Date().toISOString();
  return {
    id: raw.id,
    email: raw.email,
    role: mapRoleFromApi(raw.role),
    isActive: raw.is_active ?? true,
    createdAt: raw.created_at ?? now,
    updatedAt: raw.updated_at ?? raw.created_at ?? now,
  };
}

export function mapEmployee(
  raw: ApiEmployeeProfile,
  fallbackUser?: ApiUser
): EmployeeWithRelations {
  const userRaw = raw.user ?? fallbackUser;
  const user: PublicUser = userRaw
    ? mapPublicUser(userRaw)
    : {
        id: raw.user_id,
        email: '',
        role: Role.EMPLOYEE,
        isActive: true,
        createdAt: raw.created_at ?? new Date().toISOString(),
        updatedAt: raw.updated_at ?? new Date().toISOString(),
      };

  const department = raw.department
    ? mapDepartment(raw.department)
    : { ...FALLBACK_DEPARTMENT, id: raw.department_id ?? '' };

  return {
    id: raw.id,
    userId: raw.user_id,
    firstName: raw.first_name,
    lastName: raw.last_name,
    jobTitle: raw.job_title,
    phone: raw.phone ?? null,
    avatarUrl: raw.avatar_url ?? null,
    departmentId: department.id,
    department,
    user,
  };
}

export function mapAuthUser(raw: ApiUser): AuthUser {
  const publicUser = mapPublicUser(raw);
  const switchableRoles = (raw.switchable_roles ?? [])
    .map((role) => mapRoleFromApi(role))
    .filter((role, index, roles) => roles.indexOf(role) === index);
  const canSwitchRoles =
    raw.can_switch_roles ?? publicUser.role === Role.ADMIN;

  return {
    ...publicUser,
    canCreateEvents:
      raw.can_create_events ?? publicUser.role === Role.ADMIN,
    isDepartmentHead: raw.is_department_head ?? false,
    canSwitchRoles,
    switchableRoles,
    profile: raw.profile ? mapEmployee(raw.profile, raw) : null,
  };
}

export function mapAnnouncementAuthor(raw?: ApiUser | null): AnnouncementAuthor {
  if (!raw) {
    return {
      id: '',
      email: '',
      role: Role.EMPLOYEE,
      profile: null,
    };
  }

  return {
    id: raw.id,
    email: raw.email,
    role: mapRoleFromApi(raw.role),
    profile: raw.profile
      ? {
          id: raw.profile.id,
          firstName: raw.profile.first_name,
          lastName: raw.profile.last_name,
          jobTitle: raw.profile.job_title,
          avatarUrl: raw.profile.avatar_url ?? null,
        }
      : null,
  };
}

export function mapAnnouncement(
  raw: ApiAnnouncement
): AnnouncementWithRelations {
  const department = raw.department ? mapDepartment(raw.department) : null;
  const author = mapAnnouncementAuthor(raw.author);

  return {
    id: raw.id,
    title: raw.title,
    content: raw.content,
    isPinned: Boolean(raw.is_pinned),
    createdAt: raw.created_at,
    updatedAt: raw.updated_at,
    authorId: raw.author_id ?? author.id,
    departmentId: raw.department_id ?? department?.id ?? null,
    department,
    author,
  };
}

export function mapEvent(raw: ApiEvent): CompanyEvent {
  const department: EventDepartment | null = raw.department
    ? {
        id: raw.department.id,
        name: raw.department.name,
        description: raw.department.description ?? null,
        color: raw.department.color ?? null,
        slug: raw.department.slug ?? null,
      }
    : null;
  const creatorEmail = raw.creator?.email ?? '';

  return {
    id: raw.id,
    title: raw.title,
    description: raw.description ?? null,
    location: raw.location ?? null,
    startsAt: raw.starts_at,
    endsAt: raw.ends_at ?? null,
    department,
    creator: {
      id: raw.creator?.id ?? raw.created_by_id,
      fullName: raw.creator?.full_name ?? creatorEmail,
      email: creatorEmail,
    },
    createdById: raw.created_by_id,
    attendeesCount: raw.attendees_count ?? 0,
    isGoing: raw.is_going ?? false,
    isAssignedToMe:
      raw.is_assigned_to_me ?? raw.is_going ?? false,
    isCreatedByMe: raw.is_created_by_me ?? false,
    canManage: raw.can_manage ?? false,
    canViewAttendees: raw.can_view_attendees ?? false,
    attendees: (raw.attendees ?? []).map((attendee) => ({
      id: attendee.id,
      fullName: attendee.full_name,
      email: attendee.email,
      avatarUrl: attendee.avatar_url ?? null,
      status: attendee.status,
    })),
  };
}

export function mapDocumentCategory(raw: ApiDocumentCategory): DocumentCategory {
  return {
    id: raw.id,
    name: raw.name,
    createdAt: raw.created_at ?? new Date().toISOString(),
  };
}

export function mapDocumentCategoryWithCount(
  raw: ApiDocumentCategory
): DocumentCategoryWithCount {
  return {
    ...mapDocumentCategory(raw),
    documentCount: raw.document_count ?? raw.documents_count ?? 0,
  };
}

export function mapDocument(raw: ApiDocument): DocumentWithRelations {
  const category = raw.category
    ? mapDocumentCategory(raw.category)
    : {
        id: raw.category_id ?? '',
        name: 'General',
        createdAt: raw.created_at,
      };
  const uploadedBy = raw.uploaded_by
    ? mapAnnouncementAuthor(raw.uploaded_by)
    : null;

  return {
    id: raw.id,
    title: raw.title,
    fileName: raw.file_name,
    fileUrl: raw.file_url,
    storagePath: null,
    mimeType: raw.mime_type,
    fileSize: raw.file_size,
    createdAt: raw.created_at,
    updatedAt: raw.updated_at,
    categoryId: raw.category_id ?? category.id,
    uploadedById: raw.uploaded_by_id ?? uploadedBy?.id ?? '',
    category,
    uploadedBy,
  };
}

export function mapFeedback(raw: ApiFeedback): FeedbackEntry {
  const normalized = (raw.category ?? '').toUpperCase();
  const category =
    normalized === FeedbackCategory.BUG
      ? FeedbackCategory.BUG
      : normalized === FeedbackCategory.QUESTION
        ? FeedbackCategory.QUESTION
        : FeedbackCategory.IMPROVEMENT;

  return {
    id: raw.id,
    category,
    subject: raw.subject,
    message: raw.message,
    submittedById: raw.submitted_by_id,
    createdAt: raw.created_at,
  };
}
