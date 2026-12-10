<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\EmployeeStoreRequest;
use App\Http\Requests\Api\V1\EmployeeUpdateRequest;
use App\Http\Resources\Api\V1\EmployeeResource;
use App\Models\EmployeeProfile;
use Illuminate\Http\JsonResponse;

class EmployeeController extends Controller
{
    public function index(): JsonResponse
    {
        $this->authorize('employee:view');

        $employees = EmployeeProfile::with(['user', 'department'])
            ->orderBy('last_name')
            ->orderBy('first_name')
            ->paginate(20);

        return EmployeeResource::collection($employees)
            ->response()
            ->setStatusCode(200);
    }

    public function store(EmployeeStoreRequest $request): JsonResponse
    {
        $this->authorize('employee:manage');

        $employee = EmployeeProfile::create($request->validated());
        $employee->load(['user', 'department']);

        return (new EmployeeResource($employee))
            ->response()
            ->setStatusCode(201);
    }

    public function show(EmployeeProfile $employee): JsonResponse
    {
        $this->authorize('employee:view');

        $employee->load(['user', 'department']);

        return (new EmployeeResource($employee))
            ->response()
            ->setStatusCode(200);
    }

    public function update(EmployeeUpdateRequest $request, EmployeeProfile $employee): JsonResponse
    {
        $this->authorize('employee:manage');

        $employee->update($request->validated());
        $employee->load(['user', 'department']);

        return (new EmployeeResource($employee))
            ->response()
            ->setStatusCode(200);
    }

    public function destroy(EmployeeProfile $employee): JsonResponse
    {
        $this->authorize('employee:manage');

        // Also delete the associated user if needed, or just the profile
        $employee->delete();

        return response()->json(null, 204);
    }
}
