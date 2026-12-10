<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\DepartmentStoreRequest;
use App\Http\Resources\Api\V1\DepartmentResource;
use App\Models\Department;
use Illuminate\Http\JsonResponse;

class DepartmentController extends Controller
{
    public function index(): JsonResponse
    {
        $departments = Department::orderBy('name')->paginate(20);

        return DepartmentResource::collection($departments)
            ->response()
            ->setStatusCode(200);
    }

    public function store(DepartmentStoreRequest $request): JsonResponse
    {
        $this->authorize('employee:manage');

        $department = Department::create($request->validated());

        return (new DepartmentResource($department))
            ->response()
            ->setStatusCode(201);
    }
}
