<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\DepartmentStoreRequest;
use App\Http\Requests\Api\V1\DepartmentUpdateRequest;
use App\Http\Resources\Api\V1\DepartmentResource;
use App\Models\Department;
use App\Services\ActivityLogger;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DepartmentController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $perPage = min(max($request->integer('per_page', 20), 1), 100);

        $departments = Department::query()
            ->with('head.profile')
            ->withCount([
                'employees' => fn ($q) => $q->whereHas('user', fn ($u) => $u->where('is_active', true)),
                'announcements',
            ])
            ->orderBy('name')
            ->paginate($perPage);

        return DepartmentResource::collection($departments)
            ->response()
            ->setStatusCode(200);
    }

    public function store(DepartmentStoreRequest $request): JsonResponse
    {
        $this->authorize('department:manage');

        $department = Department::create($request->validated());
        $department->load('head.profile');
        $department->loadCount([
            'employees' => fn ($q) => $q->whereHas('user', fn ($u) => $u->where('is_active', true)),
            'announcements',
        ]);

        if ($department->head_id) {
            $department->load('head.profile');
            $headName = trim(($department->head->profile?->first_name ?? '').' '.($department->head->profile?->last_name ?? '')) ?: $department->head->email;
            ActivityLogger::log(
                $request->user(),
                $department->id,
                'department.head_assigned',
                $request->user()->profile?->first_name.' assigned '.$headName.' as Head of '.$department->name,
                Department::class,
                $department->id,
                ['head_id' => null, 'new_head_id' => $department->head_id],
            );
        }
        ActivityLogger::log(
            $request->user(),
            $department->id,
            'department.created',
            ($request->user()->profile?->first_name ?? $request->user()->email).' created department '.$department->name,
            Department::class,
            $department->id,
        );

        return (new DepartmentResource($department))
            ->response()
            ->setStatusCode(201);
    }

    public function update(DepartmentUpdateRequest $request, Department $department): JsonResponse
    {
        $this->authorize('department:manage');
        $oldHeadId = $department->head_id;
        $oldName = $department->name;
        $department->update($request->validated());
        $department->load('head.profile');
        $department->loadCount([
            'employees' => fn ($q) => $q->whereHas('user', fn ($u) => $u->where('is_active', true)),
            'announcements',
        ]);

        if ($oldHeadId !== $department->head_id) {
            $department->load('head.profile');
            $headName = $department->head
                ? (trim(($department->head->profile?->first_name ?? '').' '.($department->head->profile?->last_name ?? '')) ?: $department->head->email)
                : 'Unassigned';
            $removingHead = $department->head_id === null;
            ActivityLogger::log(
                $request->user(),
                $department->id,
                $removingHead ? 'department.head_removed' : 'department.head_assigned',
                $removingHead
                    ? ($request->user()->profile?->first_name ?? $request->user()->email).' removed the Department Head assignment for '.$department->name
                    : ($request->user()->profile?->first_name ?? $request->user()->email).' assigned '.$headName.' as Head of '.$department->name,
                Department::class,
                $department->id,
                ['old_head_id' => $oldHeadId, 'new_head_id' => $department->head_id],
            );
        }
        ActivityLogger::log(
            $request->user(),
            $department->id,
            'department.updated',
            ($request->user()->profile?->first_name ?? $request->user()->email).' updated department '.$oldName,
            Department::class,
            $department->id,
            ['old_name' => $oldName, 'new_name' => $department->name],
        );

        return (new DepartmentResource($department))
            ->response()
            ->setStatusCode(200);
    }
}
