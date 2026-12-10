<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Responses\ApiResponse;
use App\Models\Announcement;
use App\Models\Department;
use App\Models\Document;
use App\Models\DocumentCategory;
use App\Models\EmployeeProfile;
use Illuminate\Http\JsonResponse;

class DashboardController extends Controller
{
    public function stats(): JsonResponse
    {
        return ApiResponse::success([
            'total_employees' => EmployeeProfile::query()->count(),
            'total_departments' => Department::query()->count(),
            'total_announcements' => Announcement::query()->count(),
            'pinned_announcements' => Announcement::query()->where('is_pinned', true)->count(),
            'total_documents' => Document::query()->count(),
            'total_document_categories' => DocumentCategory::query()->count(),
        ]);
    }
}
