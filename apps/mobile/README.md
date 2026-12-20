# TeamBoard Mobile (`apps/mobile`, Future Integration)

TeamBoard plans to support iOS and Android through a native cross-platform
application built with Expo and React Native.

This directory is currently a planning location. The mobile application is not
implemented yet, and no Expo project scaffold is included.

## Planned Stack

- Expo
- React Native
- TypeScript
- Expo Router for file-based navigation
- TanStack Query for server state
- Zustand or another small persisted state store for session state
- Expo SecureStore for authentication tokens
- Expo Notifications for future activity and event notifications

## Planned Integration

The mobile client will use the existing TeamBoard REST API:

```text
GET  /api/v1/auth/me
POST /api/v1/auth/login
GET  /api/v1/dashboard/stats
GET  /api/v1/events
POST /api/v1/events/{event}/rsvp
```

All API requests will use Sanctum bearer authentication. The mobile app must
not trust a locally selected role; role permissions and data visibility remain
controlled by Laravel policies and resources.

## Planned Screens

- Authentication and account session
- Dashboard and activity overview
- Employee directory
- Departments and department heads
- Announcements
- Documents
- Events and RSVP management
- Profile and settings
- Role preview controls in authorized demo environments

## Data and State Guidelines

- Store the bearer token in Expo SecureStore, not AsyncStorage.
- Cache read-only API responses with TanStack Query.
- Keep preview role state separate from the real server role.
- Reflect server-provided `can_*` and `switchable_roles` fields in navigation
  and mutations.
- Respect attendee visibility: never infer or display attendee details in the
  mobile UI when `can_view_attendees` is false.
- Add offline behavior only after request retry and cache invalidation policies
  are specified.

## Future Setup

The intended setup flow after scaffolding is:

```bash
npx create-expo-app apps/mobile --template blank-typescript
cd apps/mobile
npx expo install
npx expo start
```

Use an API environment variable such as `EXPO_PUBLIC_API_URL` for the
`https://<host>/api/v1` base URL. Never commit a real production API key or
secret to the application or source control.

## Native Platform Considerations

- iOS and Android deep links should route to the same authenticated surfaces.
- Push notifications will require a server notification provider and Expo push
  credentials.
- Document uploads require a mobile-safe storage and MIME handling strategy
  consistent with the existing web blob integration.
- Build profiles should remain separate for development, preview, and production.

## Milestones

1. Scaffold Expo Router and shared API configuration.
2. Implement login, secure token storage, and session refresh.
3. Build dashboard, directory, announcements, documents, and event screens.
4. Enforce RBAC and server-provided permission fields.
5. Add push notifications and document upload flows.
6. Configure EAS Build and platform release profiles.
