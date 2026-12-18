<?php

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Models\Department;
use App\Models\EmployeeProfile;
use App\Models\User;
use Illuminate\Support\Str;
use Tests\TestCase;

class EmployeeApiTest extends TestCase
{
    public function test_admin_can_crud_employees(): void
    {
        $admin = User::factory()->admin()->create();
        $targetUser = User::factory()->create();
        $department = Department::factory()->create();

        $createResponse = $this->postJson('/api/v1/employees', [
            'user_id' => $targetUser->id,
            'first_name' => 'Ada',
            'last_name' => 'Lovelace',
            'job_title' => 'Principal Engineer',
            'phone' => '+1-555-0199',
            'department_id' => $department->id,
        ], $this->authHeaders($admin));

        $createResponse->assertCreated()
            ->assertJsonPath('data.first_name', 'Ada')
            ->assertJsonPath('data.department.id', $department->id);

        $employeeId = $createResponse->json('data.id');
        $this->assertTrue(Str::isUlid($employeeId));

        $this->getJson('/api/v1/employees', $this->authHeaders($admin))
            ->assertOk()
            ->assertJsonCount(1, 'data');

        $this->getJson("/api/v1/employees/{$employeeId}", $this->authHeaders($admin))
            ->assertOk()
            ->assertJsonPath('data.job_title', 'Principal Engineer');

        $this->putJson("/api/v1/employees/{$employeeId}", [
            'job_title' => 'VP of Engineering',
        ], $this->authHeaders($admin))
            ->assertOk()
            ->assertJsonPath('data.job_title', 'VP of Engineering');

        $this->deleteJson("/api/v1/employees/{$employeeId}", [], $this->authHeaders($admin))
            ->assertNoContent();

        $this->assertDatabaseMissing('employee_profiles', ['id' => $employeeId]);
    }

    public function test_admin_can_create_user_and_employee_profile_atomically_and_toggle_active(): void
    {
        $admin = User::factory()->admin()->create();
        $department = Department::factory()->create(['name' => 'Engineering']);

        $createResponse = $this->postJson('/api/v1/employees', [
            'email' => 'grace.hopper@teamboard.test',
            'password' => 'TempPassword123!',
            'role' => UserRole::EMPLOYEE->value,
            'first_name' => 'Grace',
            'last_name' => 'Hopper',
            'job_title' => 'Compiler Architect',
            'department_id' => $department->id,
        ], $this->authHeaders($admin));

        $createResponse->assertCreated()
            ->assertJsonPath('data.first_name', 'Grace')
            ->assertJsonPath('data.user.email', 'grace.hopper@teamboard.test')
            ->assertJsonPath('data.user.is_active', true);

        $employeeId = $createResponse->json('data.id');

        // Newly created employee can log in
        $this->postJson('/api/v1/auth/login', [
            'email' => 'grace.hopper@teamboard.test',
            'password' => 'TempPassword123!',
        ])->assertOk();

        // Admin deactivates employee and promotes role
        $this->putJson("/api/v1/employees/{$employeeId}", [
            'role' => UserRole::ADMIN->value,
            'is_active' => false,
        ], $this->authHeaders($admin))
            ->assertOk()
            ->assertJsonPath('data.user.role', 'admin')
            ->assertJsonPath('data.user.is_active', false);

        // Deactivated employee cannot log in
        $this->postJson('/api/v1/auth/login', [
            'email' => 'grace.hopper@teamboard.test',
            'password' => 'TempPassword123!',
        ])->assertForbidden();
    }

    public function test_employees_can_be_filtered_by_search_department_role_and_active(): void
    {
        $admin = User::factory()->admin()->create();
        $eng = Department::factory()->create(['name' => 'Engineering']);
        $design = Department::factory()->create(['name' => 'Design']);

        $activeEng = User::factory()->create(['role' => UserRole::EMPLOYEE, 'is_active' => true]);
        $inactiveDesign = User::factory()->inactive()->create(['role' => UserRole::ADMIN]);

        EmployeeProfile::factory()->create([
            'user_id' => $activeEng->id,
            'first_name' => 'Linus',
            'last_name' => 'Torvalds',
            'job_title' => 'Kernel Lead',
            'department_id' => $eng->id,
        ]);
        EmployeeProfile::factory()->create([
            'user_id' => $inactiveDesign->id,
            'first_name' => 'Dieter',
            'last_name' => 'Rams',
            'job_title' => 'Design Director',
            'department_id' => $design->id,
        ]);

        $this->getJson("/api/v1/employees?department_id={$eng->id}", $this->authHeaders($admin))
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.first_name', 'Linus');

        $this->getJson('/api/v1/employees?search=kernel', $this->authHeaders($admin))
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.first_name', 'Linus');

        $this->getJson('/api/v1/employees?is_active=true', $this->authHeaders($admin))
            ->assertOk()
            ->assertJsonCount(1, 'data');

        $this->getJson('/api/v1/employees?role=admin', $this->authHeaders($admin))
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.first_name', 'Dieter');
    }

    public function test_employee_can_view_but_cannot_manage_employees(): void
    {
        $employee = User::factory()->create();
        $profile = EmployeeProfile::factory()->create();
        $department = Department::factory()->create();
        $otherUser = User::factory()->create();

        $this->getJson('/api/v1/employees', $this->authHeaders($employee))->assertOk();
        $this->getJson("/api/v1/employees/{$profile->id}", $this->authHeaders($employee))->assertOk();

        $this->postJson('/api/v1/employees', [
            'user_id' => $otherUser->id,
            'first_name' => 'Blocked',
            'last_name' => 'User',
            'job_title' => 'Dev',
            'department_id' => $department->id,
        ], $this->authHeaders($employee))->assertForbidden();

        $this->putJson("/api/v1/employees/{$profile->id}", [
            'job_title' => 'Hacked',
        ], $this->authHeaders($employee))->assertForbidden();

        $this->deleteJson("/api/v1/employees/{$profile->id}", [], $this->authHeaders($employee))
            ->assertForbidden();
    }

    public function test_department_head_can_manage_only_own_department_employees(): void
    {
        $head = User::factory()->create();
        $otherHead = User::factory()->create();
        $headDepartment = Department::factory()->create(['head_id' => $head->id]);
        $otherDepartment = Department::factory()->create(['head_id' => $otherHead->id]);
        $ownProfile = EmployeeProfile::factory()->create([
            'department_id' => $headDepartment->id,
        ]);
        $otherProfile = EmployeeProfile::factory()->create([
            'department_id' => $otherDepartment->id,
        ]);

        $this->putJson("/api/v1/employees/{$ownProfile->id}", [
            'job_title' => 'Department Lead',
            'role' => UserRole::EMPLOYEE->value,
        ], $this->authHeaders($head))
            ->assertOk()
            ->assertJsonPath('data.job_title', 'Department Lead');

        $this->putJson("/api/v1/employees/{$ownProfile->id}", [
            'role' => UserRole::ADMIN->value,
        ], $this->authHeaders($head))
            ->assertForbidden();

        $this->putJson("/api/v1/employees/{$otherProfile->id}", [
            'job_title' => 'Blocked',
        ], $this->authHeaders($head))
            ->assertForbidden();

        $this->deleteJson("/api/v1/employees/{$otherProfile->id}", [], $this->authHeaders($head))
            ->assertForbidden();
    }

    public function test_hr_head_can_create_users_and_admin_can_create_users_globally(): void
    {
        $admin = User::factory()->admin()->create();
        $hrHead = User::factory()->create();
        $hrDepartment = Department::factory()->create([
            'name' => 'Human Resources',
            'head_id' => $hrHead->id,
        ]);
        $engineering = Department::factory()->create(['name' => 'Engineering']);

        $this->postJson('/api/v1/employees', [
            'email' => 'hr.created@teamboard.test',
            'password' => 'TempPassword123!',
            'role' => UserRole::EMPLOYEE->value,
            'first_name' => 'HR',
            'last_name' => 'Created',
            'job_title' => 'HR Coordinator',
            'department_id' => $hrDepartment->id,
        ], $this->authHeaders($hrHead))
            ->assertCreated();

        $this->postJson('/api/v1/employees', [
            'email' => 'admin.created@teamboard.test',
            'password' => 'TempPassword123!',
            'role' => UserRole::EMPLOYEE->value,
            'first_name' => 'Admin',
            'last_name' => 'Created',
            'job_title' => 'Engineer',
            'department_id' => $engineering->id,
        ], $this->authHeaders($admin))
            ->assertCreated();

        $this->postJson('/api/v1/employees', [
            'email' => 'blocked.hr@teamboard.test',
            'password' => 'TempPassword123!',
            'role' => UserRole::EMPLOYEE->value,
            'first_name' => 'Blocked',
            'last_name' => 'User',
            'job_title' => 'Engineer',
            'department_id' => $engineering->id,
        ], $this->authHeaders($hrHead))
            ->assertForbidden();
    }

    public function test_viewer_has_read_only_access_to_employee_directory(): void
    {
        $viewer = User::factory()->viewer()->create();
        $profile = EmployeeProfile::factory()->create();
        $department = Department::factory()->create();
        $otherUser = User::factory()->create();

        $this->getJson('/api/v1/employees', $this->authHeaders($viewer))->assertOk();
        $this->getJson("/api/v1/employees/{$profile->id}", $this->authHeaders($viewer))->assertOk();

        $this->postJson('/api/v1/employees', [
            'user_id' => $otherUser->id,
            'first_name' => 'Blocked',
            'last_name' => 'User',
            'job_title' => 'Dev',
            'department_id' => $department->id,
        ], $this->authHeaders($viewer))
            ->assertForbidden()
            ->assertJsonPath('message', 'Access Restricted: Viewer accounts have read-only access and cannot modify data.');

        $this->putJson("/api/v1/employees/{$profile->id}", [
            'job_title' => 'Blocked',
        ], $this->authHeaders($viewer))
            ->assertForbidden()
            ->assertJsonPath('message', 'Access Restricted: Viewer accounts have read-only access and cannot modify data.');

        $this->deleteJson("/api/v1/employees/{$profile->id}", [], $this->authHeaders($viewer))
            ->assertForbidden()
            ->assertJsonPath('message', 'Access Restricted: Viewer accounts have read-only access and cannot modify data.');
    }
}
