<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\DepartmentStoreRequest;
use App\Http\Requests\Api\V1\DepartmentUpdateRequest;
use App\Http\Resources\Api\V1\DepartmentResource;
use App\Models\Department;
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

        return (new DepartmentResource($department))
            ->response()
            ->setStatusCode(201);
    }

    public function update(DepartmentUpdateRequest $request, Department $department): JsonResponse
    {
        $this->authorize('department:manage');
        $department->update($request->validated());
        $department->load('head.profile');
        $department->loadCount([
            'employees' => fn ($q) => $q->whereHas('user', fn ($u) => $u->where('is_active', true)),
            'announcements',
        ]);

        return (new DepartmentResource($department))
            ->response()
            ->setStatusCode(200);
    }
}
