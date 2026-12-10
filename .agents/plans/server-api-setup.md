# TeamBoard API Implementation Plan (Laravel)

## Context

The `server/` directory has been cleaned of legacy logistics code. It now contains a clean Laravel 13.x foundation with:
- User authentication (Sanctum-based)
- User model with role-based access
- Basic API structure (V1, resources, responses)
- Core migrations (users, cache, jobs, sessions)

This plan details the implementation of the TeamBoard API based on:
- **Prisma Schema**: `.code/schema.prisma` (PostgreSQL models)
- **RBAC Rules**: `docs/rbac.md` (TypeScript permission matrix)

---

## 1. Data Model Implementation (Migrations & Models)

### 1.1 Database Migrations (Create in Order)

| Migration | Table | Key Fields | Indexes |
|-----------|-------|------------|---------|
| `create_departments_table` | `departments` | `id`, `name` (unique), `description`, `timestamps` | `name` |
| `create_employee_profiles_table` | `employee_profiles` | `id`, `user_id` (FK unique), `first_name`, `last_name`, `job_title`, `phone`, `avatar_url`, `department_id` (FK), `timestamps` | `user_id`, `department_id`, `last_name,first_name`, `job_title` |
| `create_document_categories_table` | `document_categories` | `id`, `name` (unique), `timestamps` | `name` |
| `create_announcements_table` | `announcements` | `id`, `title`, `content` (text), `is_pinned`, `author_id` (FK), `department_id` (FK nullable), `timestamps` | `is_pinned,created_at`, `author_id`, `department_id` |
| `create_documents_table` | `documents` | `id`, `title`, `file_name`, `file_url`, `mime_type`, `file_size`, `category_id` (FK), `uploaded_by_id` (FK), `timestamps` | `category_id`, `created_at` |

### 1.2 Eloquent Models to Create

| Model | Location | Key Relationships |
|-------|----------|-------------------|
| `Department` | `app/Models/Department.php` | `hasMany(EmployeeProfile)`, `hasMany(Announcement)` |
| `EmployeeProfile` | `app/Models/EmployeeProfile.php` | `belongsTo(User)`, `belongsTo(Department)` |
| `DocumentCategory` | `app/Models/DocumentCategory.php` | `hasMany(Document)` |
| `Announcement` | `app/Models/Announcement.php` | `belongsTo(User,'author_id')`, `belongsTo(Department)` |
| `Document` | `app/Models/Document.php` | `belongsTo(DocumentCategory,'category_id')`, `belongsTo(User,'uploaded_by_id')` |

### 1.3 Update Existing User Model

**File**: `server/app/Models/User.php`

Changes:
- Update `$fillable` to match Prisma: `email`, `password_hash` (→ `password`), `role`, `is_active`
- Add relationships:
  ```php
  public function profile(): HasOne { return $this->hasOne(EmployeeProfile::class); }
  public function announcements(): HasMany { return $this->hasMany(Announcement::class, 'author_id'); }
  public function documents(): HasMany { return $this->hasMany(Document::class, 'uploaded_by_id'); }
  ```
- Remove legacy relationships (`createdPackages`, `packageParticipations`, `quotes`)
- Update `hasAdminAccess()` to check `UserRole::ADMIN`

### 1.4 Update UserRole Enum

**File**: `server/app/Enums/UserRole.php`

```php
enum UserRole: string {
    case ADMIN = 'admin';
    case EMPLOYEE = 'employee';
    case VIEWER = 'viewer';
}
```
- Remove `User`, `Master` cases
- Default in migration: `EMPLOYEE`

---

## 2. Authentication & RBAC Implementation

### 2.1 Gates/Policies

**File**: `server/app/Providers/AuthServiceProvider.php` (or create `Policies`)

```php
// Gates (simpler for action-based permissions)
Gate::define('employee:manage', fn(User $u) => $u->role === UserRole::ADMIN);
Gate::define('employee:view', fn(User $u) => in_array($u->role, [UserRole::ADMIN, UserRole::EMPLOYEE]));
Gate::define('announcement:create', fn(User $u) => in_array($u->role, [UserRole::ADMIN, UserRole::EMPLOYEE]));
Gate::define('announcement:delete_any', fn(User $u) => $u->role === UserRole::ADMIN);
Gate::define('announcement:pin', fn(User $u) => $u->role === UserRole::ADMIN);
Gate::define('document:upload', fn(User $u) => in_array($u->role, [UserRole::ADMIN, UserRole::EMPLOYEE]));
Gate::define('document:delete_any', fn(User $u) => $u->role === UserRole::ADMIN);
```

### 2.2 Update AuthController

- Remove `shipswift` config references
- Admin registration: Use `UserRole::ADMIN`
- Update `hasAdminAccess()` in User model

---

## 3. API Endpoints Implementation

### 3.1 Controllers to Create

| Controller | File | Actions |
|------------|------|---------|
| `EmployeeController` | `app/Http/Controllers/Api/V1/EmployeeController.php` | `index`, `store`, `show`, `update`, `destroy` |
| `DepartmentController` | `app/Http/Controllers/Api/V1/DepartmentController.php` | `index`, `store` |
| `AnnouncementController` | `app/Http/Controllers/Api/V1/AnnouncementController.php` | `index`, `store`, `show`, `update`, `destroy`, `pin` |
| `DocumentController` | `app/Http/Controllers/Api/V1/DocumentController.php` | `index`, `store`, `show`, `destroy` |
| `DocumentCategoryController` | `app/Http/Controllers/Api/V1/DocumentCategoryController.php` | `index`, `store` |

### 3.2 Form Requests (Validation)

| Request | File | Rules |
|---------|------|-------|
| `EmployeeStoreRequest` | `app/Http/Requests/Api/V1/EmployeeStoreRequest.php` | `user_id` (required, exists:users,id,unique:employee_profiles), `first_name`, `last_name`, `job_title`, `department_id` (required, exists:departments), `phone?`, `avatar_url?` |
| `EmployeeUpdateRequest` | `app/Http/Requests/Api/V1/EmployeeUpdateRequest.php` | Same as store but `user_id` optional/unique ignore |
| `DepartmentStoreRequest` | `app/Http/Requests/Api/V1/DepartmentStoreRequest.php` | `name` (required, unique), `description?` |
| `AnnouncementStoreRequest` | `app/Http/Requests/Api/V1/AnnouncementStoreRequest.php` | `title`, `content`, `is_pinned?`, `department_id?` (exists:departments) |
| `AnnouncementPinRequest` | `app/Http/Requests/Api/V1/AnnouncementPinRequest.php` | `is_pinned` (boolean) |
| `DocumentStoreRequest` | `app/Http/Requests/Api/V1/DocumentStoreRequest.php` | `title`, `file_name`, `file_url`, `mime_type`, `file_size` (integer), `category_id` (exists:document_categories) |
| `DocumentCategoryStoreRequest` | `app/Http/Requests/Api/V1/DocumentCategoryStoreRequest.php` | `name` (required, unique) |

### 3.3 API Resources

| Resource | File | Output Fields |
|----------|------|---------------|
| `EmployeeResource` | `app/Http/Resources/Api/V1/EmployeeResource.php` | `id`, `user_id`, `first_name`, `last_name`, `job_title`, `phone`, `avatar_url`, `department` (DepartmentResource), `user` (UserResource) |
| `DepartmentResource` | `app/Http/Resources/Api/V1/DepartmentResource.php` | `id`, `name`, `description` |
| `AnnouncementResource` | `app/Http/Resources/Api/V1/AnnouncementResource.php` | `id`, `title`, `content`, `is_pinned`, `author` (UserResource), `department?` (DepartmentResource), `created_at`, `updated_at` |
| `DocumentResource` | `app/Http/Resources/Api/V1/DocumentResource.php` | `id`, `title`, `file_name`, `file_url`, `mime_type`, `file_size`, `category` (DocumentCategoryResource), `uploaded_by` (UserResource), `created_at`, `updated_at` |
| `DocumentCategoryResource` | `app/Http/Resources/Api/V1/DocumentCategoryResource.php` | `id`, `name`, `created_at` |

### 3.4 Route Definitions

**File**: `server/routes/api.php`

```php
// Employee Directory
Route::middleware(['auth:sanctum'])->group(function () {
    Route::apiResource('employees', EmployeeController::class)
        ->only(['index', 'show'])
        ->middleware('can:employee:view');
    Route::apiResource('employees', EmployeeController::class)
        ->only(['store', 'update', 'destroy'])
        ->middleware('can:employee:manage');

    Route::apiResource('departments', DepartmentController::class)
        ->only(['index'])
        ->middleware('auth:sanctum');
    Route::post('departments', [DepartmentController::class, 'store'])
        ->middleware('can:employee:manage');

    // Announcements
    Route::apiResource('announcements', AnnouncementController::class)
        ->only(['index', 'show'])
        ->middleware('auth:sanctum');
    Route::apiResource('announcements', AnnouncementController::class)
        ->only(['store'])
        ->middleware('can:announcement:create');
    Route::apiResource('announcements', AnnouncementController::class)
        ->only(['update', 'destroy'])
        ->middleware('can:announcement:delete_any');
    Route::patch('announcements/{announcement}/pin', [AnnouncementController::class, 'pin'])
        ->middleware('can:announcement:pin');

    // Documents
    Route::apiResource('documents', DocumentController::class)
        ->only(['index', 'show'])
        ->middleware('auth:sanctum');
    Route::apiResource('documents', DocumentController::class)
        ->only(['store'])
        ->middleware('can:document:upload');
    Route::apiResource('documents', DocumentController::class)
        ->only(['destroy'])
        ->middleware('can:document:delete_any');

    // Document Categories
    Route::apiResource('document-categories', DocumentCategoryController::class)
        ->only(['index'])
        ->middleware('auth:sanctum');
    Route::post('document-categories', [DocumentCategoryController::class, 'store'])
        ->middleware('can:employee:manage');
});
```

---

## 4. File Upload Handling (Documents)

### 4.1 Configuration

**File**: `server/config/filesystems.php`
- Add `documents` disk (local or S3)
- Path: `storage/app/documents` or S3 bucket

### 4.2 DocumentController::store()

- Accept multipart/form-data
- Validate file upload
- Store file to configured disk
- Create Document record with file metadata
- Return DocumentResource

---

## 5. Testing Strategy

### 5.1 Test Files to Create/Update

| Test File | Coverage |
|-----------|----------|
| `tests/Feature/EmployeeApiTest.php` | CRUD + permissions |
| `tests/Feature/DepartmentApiTest.php` | CRUD + permissions |
| `tests/Feature/AnnouncementApiTest.php` | CRUD + pin + permissions |
| `tests/Feature/DocumentApiTest.php` | CRUD + upload + permissions |
| `tests/Feature/DocumentCategoryApiTest.php` | CRUD + permissions |
| `tests/Feature/RbacTest.php` | Gate permission matrix |

### 5.2 Key Test Scenarios

- ADMIN can perform all actions
- EMPLOYEE can view employees, create announcements/documents
- VIEWER can only read (if implemented)
- Unauthorized users get 403
- Validation errors return 422

---

## 6. Configuration Updates

### 6.1 Remove Legacy Config References

| File | Action |
|------|--------|
| `config/auth.php` | Ensure user provider uses updated User model |
| `config/sanctum.php` | Verify token expiration settings |
| `.env.example` | Add `DOCUMENTS_DISK=local` (or S3 config) |

### 6.2 Update Database Migration (Users Table)

**New migration**: `add_role_is_active_to_users_table.php`
- Change `role` default to `'employee'`
- Add `is_active` boolean (default true)
- Rename `password` → `password_hash` (or keep `password` with cast)

---

## 7. Implementation Order

1. **Migrations** (5 files) → Run `php artisan migrate`
2. **Models** (5 new + update User) → Define relationships
3. **Enum** (update UserRole) → Update auth logic
4. **Gates** (AuthServiceProvider) → Define permissions
5. **Form Requests** (8 files) → Validation
6. **Resources** (5 files) → API output
7. **Controllers** (5 files) → Business logic
8. **Routes** → Register endpoints
9. **Tests** → Verify implementation
10. **File Upload** → Document storage config

---

## 8. Verification Checklist

- [ ] All 5 migrations created and run successfully
- [ ] All 5 new models created with correct relationships
- [ ] User model updated (removed legacy, added TeamBoard relations)
- [ ] UserRole enum updated to ADMIN/EMPLOYEE/VIEWER
- [ ] Gates defined matching rbac.md exactly
- [ ] 8 FormRequests created with proper validation
- [ ] 5 API Resources created with correct output
- [ ] 5 Controllers implemented with authorization checks
- [ ] Routes registered in api.php with middleware
- [ ] Document file upload works (local disk)
- [ ] All feature tests pass
- [ ] `php artisan test` passes
- [ ] API endpoints documented in `docs/api.md`

---

## 9. Documentation Outputs

Create/update:
- `docs/api.md` - Complete endpoint reference with auth/permissions
- `docs/architecture.md` - Data model diagram, auth flow
- `README.md` (root) - Project overview, quick start

---

## Notes

- **PostgreSQL**: Use `uuid` for IDs (Prisma uses `cuid()`). In Laravel, use `$table->uuid('id')->primary()` and `Str::uuid()` or install `ramsey/uuid` for `cuid()` compatibility
- **Soft Deletes**: Consider for EmployeeProfile, Announcement, Document (add `deleted_at`)
- **Pagination**: Use `LengthAwarePaginator` for index endpoints
- **Search/Filter**: Add query params for index endpoints (e.g., `?department_id=`, `?search=`)