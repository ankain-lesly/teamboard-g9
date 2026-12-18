import type { Department } from './directory';

export type EventFilter = 'upcoming' | 'past' | 'all';
export type EventRsvpStatus = 'going' | 'not_going';

export interface EventDepartment extends Department {
  color: string | null;
  slug: string | null;
}

export interface EventCreator {
  id: string;
  fullName: string;
  email: string;
}

export interface EventAttendee {
  id: string;
  fullName: string;
  email: string;
  avatarUrl: string | null;
  status: EventRsvpStatus;
}

export interface CompanyEvent {
  id: string;
  title: string;
  description: string | null;
  location: string | null;
  startsAt: string;
  endsAt: string | null;
  department: EventDepartment | null;
  creator: EventCreator;
  createdById: string;
  attendeesCount: number;
  isGoing: boolean;
  isAssignedToMe: boolean;
  isCreatedByMe: boolean;
  canManage: boolean;
  canViewAttendees: boolean;
  attendees: EventAttendee[];
}

export interface EventQueryParams {
  filter?: EventFilter;
  departmentId?: string;
  search?: string;
  page?: number;
  perPage?: number;
}

export interface CreateEventPayload {
  title: string;
  description?: string | null;
  location?: string | null;
  startsAt: string;
  endsAt?: string | null;
  departmentId?: string | null;
}

export interface EventRsvpInput {
  id: string;
  status: EventRsvpStatus;
}
