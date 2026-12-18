<?php

namespace App\Http\Controllers\Api\V1;

use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\EmployeeStoreRequest;
use App\Http\Requests\Api\V1\EmployeeUpdateRequest;
use App\Http\Resources\Api\V1\EmployeeResource;
use App\Models\EmployeeProfile;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use App\Services\ActivityLogger;

class EmployeeController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $this->authorize('employee:view');

        $perPage = min(max($request->integer('per_page', 20), 1), 100);
        $search = trim((string) $request->query('search', ''));
        $departmentId = trim((string) $request->query('department_id', ''));
        $role = trim((string) $request->query('role', ''));

        $query = EmployeeProfile::query()->with(['user', 'department.head.profile']);

        if ($departmentId !== '' && $departmentId !== 'all') {
            $query->where('department_id', $departmentId);
        }

        if ($role !== '') {
            $query->whereHas('user', fn ($u) => $u->where('role', strtolower($role)));
        }

        if ($request->filled('is_active')) {
            $isActive = filter_var($request->query('is_active'), FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE);
            if ($isActive !== null) {
                $query->whereHas('user', fn ($u) => $u->where('is_active', $isActive));
            }
        }

        if ($search !== '') {
            $needle = '%'.mb_strtolower($search).'%';
            $query->where(function ($q) use ($needle) {
                $q->whereRaw('LOWER(first_name) LIKE ?', [$needle])
                    ->orWhereRaw('LOWER(last_name) LIKE ?', [$needle])
                    ->orWhereRaw('LOWER(job_title) LIKE ?', [$needle])
                    ->orWhereHas('user', fn ($u) => $u->whereRaw('LOWER(email) LIKE ?', [$needle]))
                    ->orWhereHas('department', fn ($d) => $d->whereRaw('LOWER(name) LIKE ?', [$needle]));
            });
        }

        $employees = $query
            ->orderBy('last_name')
            ->orderBy('first_name')
            ->paginate($perPage);

        return EmployeeResource::collection($employees)
            ->response()
            ->setStatusCode(200);
    }

    public function store(EmployeeStoreRequest $request): JsonResponse
    {
        $this->authorize('employee:manage');

        $validated = $request->validated();
        $actor = $request->user();

        if (! $actor->hasAdminAccess()) {
            $headedDepartmentIds = $actor->headedDepartments()->pluck('departments.id');
            if (! $headedDepartmentIds->contains($validated['department_id'])) {
                abort(403, 'Department heads can only manage employees in their own department.');
            }
            if (($validated['role'] ?? UserRole::EMPLOYEE->value) === UserRole::ADMIN->value) {
                abort(403, 'Department heads cannot assign administrator access.');
            }
        }

        $employee = DB::transaction(function () use ($validated): EmployeeProfile {
            $userId = $validated['user_id'] ?? null;

            if (! $userId) {
                $email = strtolower(trim($validated['email']));
                $username = ! empty($validated['username'])
                    ? trim($validated['username'])
                    : $this->generateUniqueUsername($email);

                $user = User::create([
                    'username' => $username,
                    'email' => $email,
                    'password' => $validated['password'],
                    'role' => $validated['role'] ?? UserRole::EMPLOYEE->value,
                    'is_active' => true,
                ]);

                $userId = $user->id;
            }

            return EmployeeProfile::create([
                'user_id' => $userId,
                'first_name' => $validated['first_name'],
                'last_name' => $validated['last_name'],
                'job_title' => $validated['job_title'],
                'phone' => $validated['phone'] ?? null,
                'avatar_url' => $validated['avatar_url'] ?? null,
                'department_id' => $validated['department_id'],
            ]);
        });

        $employee->load(['user', 'department.head.profile']);

        ActivityLogger::log(
            $request->user(),
            $employee->department_id,
            'employee.created',
            ($request->user()->profile?->first_name ?? $request->user()->email).' added '.$employee->first_name.' '.$employee->last_name.' to '.$employee->department->name,
            EmployeeProfile::class,
            $employee->id,
            ['role' => $employee->user?->role?->value],
        );

        return (new EmployeeResource($employee))
            ->response()
            ->setStatusCode(201);
    }

    public function show(EmployeeProfile $employee): JsonResponse
    {
        $this->authorize('employee:view');

        $employee->load(['user', 'department.head.profile']);

        return (new EmployeeResource($employee))
            ->response()
            ->setStatusCode(200);
    }

    public function update(EmployeeUpdateRequest $request, EmployeeProfile $employee): JsonResponse
    {
        $this->authorize('employee:manage');

        $validated = $request->validated();
        $actor = $request->user();
        $oldDepartmentId = $employee->department_id;
        $oldRole = $employee->user?->role?->value;
        $oldFirstName = $employee->first_name;
        $oldLastName = $employee->last_name;
        $oldJobTitle = $employee->job_title;
        $oldPhone = $employee->phone;
        $oldIsActive = $employee->user?->is_active;

        if (! $actor->hasAdminAccess()) {
            $headedDepartmentIds = $actor->headedDepartments()->pluck('departments.id');
            $currentDepartmentId = $employee->department_id;
            $targetDepartmentId = $validated['department_id'] ?? $currentDepartmentId;

            if (! $headedDepartmentIds->contains($currentDepartmentId)
                || ! $headedDepartmentIds->contains($targetDepartmentId)) {
                abort(403, 'Department heads can only manage employees in their own department.');
            }
            if (($validated['role'] ?? $employee->user?->role?->value) === UserRole::ADMIN->value) {
                abort(403, 'Department heads cannot assign administrator access.');
            }
            if (($validated['role'] ?? null) === UserRole::ADMIN->value
                && $employee->user?->role === UserRole::ADMIN) {
                abort(403, 'Department heads cannot change administrator access.');
            }
        }

        DB::transaction(function () use ($employee, $validated): void {
            $profileFields = array_intersect_key($validated, array_flip([
                'first_name',
                'last_name',
                'job_title',
                'phone',
                'avatar_url',
                'department_id',
            ]));

            if ($profileFields !== []) {
                $employee->update($profileFields);
            }

            $userFields = array_intersect_key($validated, array_flip([
                'role',
                'is_active',
            ]));

            if ($userFields !== [] && $employee->user) {
                $employee->user->update($userFields);
            }
        });

        $employee->load(['user', 'department.head.profile']);

        $changedFields = [];
        if ($oldFirstName !== $employee->first_name) $changedFields[] = 'first name';
        if ($oldLastName !== $employee->last_name) $changedFields[] = 'last name';
        if ($oldJobTitle !== $employee->job_title) $changedFields[] = 'job title';
        if ($oldPhone !== $employee->phone) $changedFields[] = 'phone';
        if ($oldIsActive !== $employee->user?->is_active) $changedFields[] = 'status';
        if ($oldDepartmentId !== $employee->department_id) $changedFields[] = 'department';
        if ($oldRole !== $employee->user?->role?->value) $changedFields[] = 'role';
        $changeText = $changedFields === [] ? 'profile details' : implode(', ', $changedFields);

        ActivityLogger::log(
            $actor,
            $employee->department_id,
            'employee.updated',
            ($actor->profile?->first_name ?? $actor->email).' updated '.$employee->first_name.' '.$employee->last_name.' — changed '.$changeText,
            EmployeeProfile::class,
            $employee->id,
            [
                'subject_name' => trim($oldFirstName.' '.$oldLastName),
                'old_first_name' => $oldFirstName,
                'new_first_name' => $employee->first_name,
                'old_last_name' => $oldLastName,
                'new_last_name' => $employee->last_name,
                'old_job_title' => $oldJobTitle,
                'new_job_title' => $employee->job_title,
                'old_phone' => $oldPhone,
                'new_phone' => $employee->phone,
                'old_is_active' => $oldIsActive,
                'new_is_active' => $employee->user?->is_active,
                'old_department_id' => $oldDepartmentId,
                'new_department_id' => $employee->department_id,
                'old_role' => $oldRole,
                'new_role' => $employee->user?->role?->value,
            ],
        );

        return (new EmployeeResource($employee))
            ->response()
            ->setStatusCode(200);
    }

    public function destroy(EmployeeProfile $employee): JsonResponse
    {
        $this->authorize('employee:manage');
        $actor = request()->user();

        if (! $actor->hasAdminAccess()
            && ! $actor->headedDepartments()->whereKey($employee->department_id)->exists()) {
            abort(403, 'Department heads can only remove employees in their own department.');
        }

        $departmentId = $employee->department_id;
        $summaryName = trim($employee->first_name.' '.$employee->last_name);
        $employeeId = $employee->id;
        $employee->delete();

        ActivityLogger::log(
            $actor,
            $departmentId,
            'employee.deleted',
            ($actor->profile?->first_name ?? $actor->email).' removed '.$summaryName.' from the directory',
            EmployeeProfile::class,
            $employeeId,
        );

        return response()->json(null, 204);
    }

    private function generateUniqueUsername(string $email): string
    {
        $local = Str::before($email, '@');
        $base = preg_replace('/[^a-z0-9_]/', '_', strtolower($local)) ?: 'user';
        $base = trim(preg_replace('/_+/', '_', $base) ?? 'user', '_');
        if (strlen($base) < 3) {
            $base = str_pad($base, 3, '0');
        }
        $base = substr($base, 0, 16);

        $candidate = $base;
        $suffix = 1;
        while (User::query()->where('username', $candidate)->exists()) {
            $suffixStr = (string) $suffix++;
            $candidate = substr($base, 0, 20 - strlen($suffixStr)).$suffixStr;
        }

        return $candidate;
    }
}
