<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\Api\V1\ActivityLogResource;
use App\Models\ActivityLog;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ActivityLogController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();

        if (! $user->hasAdminAccess() && ! $user->isDepartmentHead()) {
            abort(403);
        }

        $query = ActivityLog::query()->with(['actor.profile', 'department']);

        if (! $user->hasAdminAccess()) {
            $departmentIds = $user->headedDepartments()->pluck('departments.id');
            $query->whereIn('department_id', $departmentIds);
        } else {
            $departmentId = trim((string) $request->query('department_id', ''));
            if ($departmentId !== '' && $departmentId !== 'all') {
                $query->where('department_id', $departmentId);
            }
        }

        $action = trim((string) $request->query('action', ''));
        if ($action !== '' && $action !== 'all') {
            $query->where('action', 'like', $action.'%');
        }

        $search = trim((string) $request->query('search', ''));
        if ($search !== '') {
            $needle = '%'.mb_strtolower($search).'%';
            $query->where(function ($builder) use ($needle): void {
                $builder->whereRaw('LOWER(summary) LIKE ?', [$needle])
                    ->orWhereRaw('LOWER(action) LIKE ?', [$needle])
                    ->orWhereHas('actor', fn ($actor) => $actor->whereRaw('LOWER(email) LIKE ?', [$needle])
                        ->orWhereHas('profile', fn ($profile) => $profile
                            ->whereRaw('LOWER(first_name) LIKE ?', [$needle])
                            ->orWhereRaw('LOWER(last_name) LIKE ?', [$needle])));
            });
        }

        $perPage = min(max($request->integer('per_page', 20), 1), 100);
        $logs = $query->orderByDesc('created_at')->paginate($perPage);

        return ActivityLogResource::collection($logs)
            ->response()
            ->setStatusCode(200);
    }
}
