# TeamBoard Backend (Laravel)

This is the backend API for the TeamBoard application, built with Laravel.

## Project Structure

- **API Version:** V1
- **Base Namespace:** `App\Http\Controllers\Api\V1`
- **Authentication:** Laravel Sanctum

## TeamBoard Implementation Guide

The new application should follow the data model defined in `.code/schema.prisma` and the RBAC rules in `docs/rbac.md`.

### 1. Data Models to Implement

Create the following Eloquent models in `app/Models/`:

- **EmployeeProfile:**
    - Relationships: `belongsTo(User)`, `belongsTo(Department)`
    - Fields: `first_name`, `last_name`, `job_title`, `phone`, `avatar_url`, `department_id`
- **Department:**
    - Relationships: `hasMany(EmployeeProfile)`, `hasMany(Announcement)`
    - Fields: `name`, `description`
- **Announcement:**
    - Relationships: `belongsTo(User, 'author_id')`, `belongsTo(Department)`
    - Fields: `title`, `content`, `is_pinned`, `author_id`, `department_id`
- **Document:**
    - Relationships: `belongsTo(DocumentCategory, 'category_id')`, `belongsTo(User, 'uploaded_by_id')`
    - Fields: `title`, `file_name`, `file_url`, `mime_type`, `file_size`, `category_id`, `uploaded_by_id`
- **DocumentCategory:**
    - Relationships: `hasMany(Document)`
    - Fields: `name`

### 2. Role-Based Access Control (RBAC)

The system uses three main roles defined in `App\Enums\UserRole`:
- `ADMIN`: Full management of employees, announcements, and documents.
- `EMPLOYEE`: Can view the directory, create announcements, and upload documents.
- `VIEWER`: Read-only access to relevant sections.

Implementation should use Laravel **Gates** or **Policies** to enforce these permissions.

### 3. API Conventions

- **Requests:** Use FormRequest classes in `app/Http/Requests/Api/V1/` for validation.
- **Responses:** Use API Resources in `app/Http/Resources/Api/V1/` for consistent JSON output.
- **Errors:** Use the `ApiResponse` trait for uniform error handling.

## Development Setup

1. **Install Dependencies:**
   ```bash
   composer install
   ```
2. **Environment Configuration:**
   ```bash
   cp .env.example .env
   php artisan key:generate
   ```
3. **Database Migrations:**
   ```bash
   php artisan migrate
   ```
4. **Start Dev Server:**
   ```bash
   php artisan serve
   ```

## Legacy Cleanup Note
The `server/` directory files including specific Enums, SQL migrations, and models that are not relevant to TeamBoard. Core authentication and user management infrastructure were preserved.
