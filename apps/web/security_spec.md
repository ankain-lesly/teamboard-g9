# TeamBoard Firestore Security Specification

## Data Invariants

1. Every write requires an authenticated, email-verified Firebase user (`request.auth != null && request.auth.token.email_verified == true`).
2. Every document and category belongs to the `workspace` visibility boundary and is validated against strict field allowlists (`hasAll` + `hasOnly`), type checks, and string length bounds.
3. Document creation requires an existing (or atomically created) `DocumentCategory` at `/documentCategories/{categoryId}`.
4. Document `uploadedById` and Category `createdById` must strictly equal `request.auth.uid` on creation and remain immutable on updates.
5. All `createdAt` and `updatedAt` fields must match server `request.time`; `createdAt` is immutable after creation.
6. Document deletion is restricted to verified admins or the original uploader (`existing().uploadedById == request.auth.uid`).
7. Document `storagePath` must remain scoped inside `teamboard-documents/{docId}/...` and `fileSize` is bounded to `1..52428800` bytes (50 MB).
8. No PII (`email`, `phone`, `address`) is stored on shared document or category records.

## Dirty Dozen Adversarial Payloads (Expected: PERMISSION_DENIED)

1. Unauthenticated read/list on `/documents`.
2. Unverified email (`email_verified: false`) attempting `create` on `/documents`.
3. Spoofed admin email with `email_verified: false` attempting `create` on `/documentCategories`.
4. Identity spoofing: `uploadedById` set to another user's UID on `create`.
5. Shadow field injection: extra `isVerified: true` field on `create` or `update`.
6. Orphaned category reference: `categoryId` pointing to a non-existent `/documentCategories` doc.
7. Path traversal / wrong folder: `storagePath` outside `teamboard-documents/`.
8. Client-forged timestamp: `createdAt` not matching `request.time`.
9. Immutable field mutation: `update` attempting to change `uploadedById`, `createdAt`, or `storagePath`.
10. ID poisoning: oversized (`> 128` chars) or invalid-character document ID.
11. Resource exhaustion: `fileSize` exceeding 50 MB or `title` exceeding 160 chars.
12. Unauthorized deletion: non-admin user attempting to delete another user's document.
