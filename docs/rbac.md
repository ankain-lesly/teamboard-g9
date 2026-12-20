# TeamBoard RBAC Specification

```ts
// lib/permissions.ts
import { Role } from '@prisma/client';

export const PERMISSIONS = {
  ADMIN: [
    'employee:manage',      // Create/edit/deactivate staff
    'announcement:create',
    'announcement:delete_any',
    'announcement:pin',
    'document:upload',
    'document:delete_any',
  ],
  EMPLOYEE: [
    'employee:view',
    'announcement:create',  // Based on prompt: "allows employees to post announcements"
    'document:upload',      // Based on prompt: "and share documents"
  ],
  VIEWER: [],
} as const;

export function hasPermission(role: Role, action: string): boolean {
  return (PERMISSIONS[role] as readonly string[]).includes(action);
}
```

## Department Heads and Events

Admins can assign an active employee as a department head. Each department has
at most one head, and deleting the head's user record clears the assignment.

Event creation is limited to admins and department heads. Admins, department
heads, and event creators may update or delete an event; other employees may
manage only events they created. Viewers remain read-only for event mutations,
including when their account is associated with a department head assignment.
The authentication response exposes `can_create_events`, and event resources
expose `can_manage` so the UI can reflect the same authorization rules.

## Event Attendee Visibility

Only admins and department heads assigned to the event's department may receive
the event attendee list. Ordinary employees and viewers receive an empty
attendee list and `can_view_attendees: false`. RSVP state remains exposed as
`is_going` for the authenticated user.

## Role Preview Switching

Role switching in the web client is a preview feature, not an identity or
database role change. Admin accounts may preview admin, employee, and viewer
roles. Employee accounts may preview employee and viewer roles. Viewer accounts
cannot switch roles.

The API exposes `can_switch_roles` and `switchable_roles` on authenticated user
responses. These values guide the UI, while authorization policies continue to
enforce permissions on the server.

## Author & Repository

- **Author:** Ankain Lesly ([@ankain-lesly](https://github.com/ankain-lesly))
- **Repository:** [https://github.com/ankain-lesly/teamboard-g9](https://github.com/ankain-lesly/teamboard-g9)

### Participants

| Name | Matriculation Number |
| :--- | :--- |
| Ankain Lesly Chuo | `UBa25PP236` |
| Chung Collins Ngveme | `UBa25PP223` |
| Anye Wencelaus Tamasang | `UBa25PP234` |
| Vuyof Bless Shwenyingong | `UBa25PP159` |
| Cho Blaise Walla | `UBa25PP224` |