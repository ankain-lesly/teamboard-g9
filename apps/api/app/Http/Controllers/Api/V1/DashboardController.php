<?php

namespace App\Http\Controllers\Api\V1;

use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Http\Responses\ApiResponse;
use App\Models\Announcement;
use App\Models\Department;
use App\Models\Document;
use App\Models\DocumentCategory;
use App\Models\EmployeeProfile;
use App\Models\Feedback;
use App\Models\User;
use Illuminate\Http\JsonResponse;

class DashboardController extends Controller
{
    public function stats(): JsonResponse
    {
        return ApiResponse::success([
            'total_employees' => EmployeeProfile::query()->count(),
            'active_employees' => EmployeeProfile::query()
                ->whereHas('user', fn ($u) => $u->where('is_active', true))
                ->count(),
            'total_departments' => Department::query()->count(),
            'total_announcements' => Announcement::query()->count(),
            'pinned_announcements' => Announcement::query()->where('is_pinned', true)->count(),
            'total_documents' => Document::query()->count(),
            'total_document_categories' => DocumentCategory::query()->count(),
            'total_storage_bytes' => (int) Document::query()->sum('file_size'),
            'total_feedback' => Feedback::query()->count(),
            'role_counts' => [
                'admin' => User::query()->where('role', UserRole::ADMIN->value)->count(),
                'employee' => User::query()->where('role', UserRole::EMPLOYEE->value)->count(),
                'viewer' => User::query()->where('role', UserRole::VIEWER->value)->count(),
            ],
        ]);
    }
}
