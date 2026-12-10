<?php

namespace Tests\Feature;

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

    public function test_viewer_cannot_access_employee_directory(): void
    {
        $viewer = User::factory()->viewer()->create();
        $profile = EmployeeProfile::factory()->create();

        $this->getJson('/api/v1/employees', $this->authHeaders($viewer))->assertForbidden();
        $this->getJson("/api/v1/employees/{$profile->id}", $this->authHeaders($viewer))->assertForbidden();
    }
}
