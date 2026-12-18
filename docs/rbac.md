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