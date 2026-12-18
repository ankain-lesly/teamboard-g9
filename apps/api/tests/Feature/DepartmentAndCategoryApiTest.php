<?php

namespace Tests\Feature;

use App\Models\Announcement;
use App\Models\Department;
use App\Models\DocumentCategory;
use App\Models\EmployeeProfile;
use App\Models\User;
use Tests\TestCase;

class DepartmentAndCategoryApiTest extends TestCase
{
    public function test_all_authenticated_roles_can_list_departments_and_categories(): void
    {
        Department::factory()->count(2)->create();
        DocumentCategory::factory()->count(2)->create();

        foreach ([
            User::factory()->admin()->create(),
            User::factory()->create(),
            User::factory()->viewer()->create(),
        ] as $user) {
            $this->getJson('/api/v1/departments', $this->authHeaders($user))
                ->assertOk()
                ->assertJsonCount(2, 'data');

            $this->getJson('/api/v1/document-categories', $this->authHeaders($user))
                ->assertOk()
                ->assertJsonCount(2, 'data');
        }
    }

    public function test_departments_include_active_employee_and_announcement_counts(): void
    {
        $admin = User::factory()->admin()->create();
        $department = Department::factory()->create(['name' => 'Engineering']);

        $activeUser = User::factory()->create(['is_active' => true]);
        $inactiveUser = User::factory()->inactive()->create();

        EmployeeProfile::factory()->create([
            'user_id' => $activeUser->id,
            'department_id' => $department->id,
        ]);
        EmployeeProfile::factory()->create([
            'user_id' => $inactiveUser->id,
            'department_id' => $department->id,
        ]);

        Announcement::factory()->count(2)->create(['department_id' => $department->id]);

        $this->getJson('/api/v1/departments', $this->authHeaders($admin))
            ->assertOk()
            ->assertJsonPath('data.0.employee_count', 1)
            ->assertJsonPath('data.0.announcement_count', 2);
    }

    public function test_only_admin_can_create_departments_and_document_categories(): void
    {
        $admin = User::factory()->admin()->create();
        $employee = User::factory()->create();
        $viewer = User::factory()->viewer()->create();

        $this->postJson('/api/v1/departments', [
            'name' => 'Security',
            'description' => 'AppSec and InfoSec',
        ], $this->authHeaders($admin))
            ->assertCreated()
            ->assertJsonPath('data.name', 'Security')
            ->assertJsonPath('data.employee_count', 0)
            ->assertJsonPath('data.announcement_count', 0);

        $this->postJson('/api/v1/document-categories', [
            'name' => 'Compliance',
        ], $this->authHeaders($admin))
            ->assertCreated()
            ->assertJsonPath('data.name', 'Compliance');

        foreach ([$employee, $viewer] as $nonAdmin) {
            $this->postJson('/api/v1/departments', ['name' => 'Blocked Dept'], $this->authHeaders($nonAdmin))
                ->assertForbidden();

            $this->postJson('/api/v1/document-categories', ['name' => 'Blocked Cat'], $this->authHeaders($nonAdmin))
                ->assertForbidden();
        }
    }

    public function test_admin_can_assign_and_update_department_heads(): void
    {
        $admin = User::factory()->admin()->create();
        $employee = User::factory()->create();
        $replacementHead = User::factory()->create();
        $viewer = User::factory()->viewer()->create();
        $department = Department::factory()->create(['name' => 'Engineering']);

        EmployeeProfile::factory()->create([
            'user_id' => $employee->id,
            'first_name' => 'Casey',
            'last_name' => 'Head',
            'job_title' => 'Engineering Manager',
            'avatar_url' => 'https://example.test/casey.png',
            'department_id' => $department->id,
        ]);
        EmployeeProfile::factory()->create([
            'user_id' => $replacementHead->id,
            'first_name' => 'Jordan',
            'last_name' => 'Leader',
            'job_title' => 'Senior Engineer',
            'department_id' => $department->id,
        ]);

        $this->postJson('/api/v1/departments', [
            'name' => 'Product',
            'description' => 'Product development.',
            'head_id' => $employee->id,
        ], $this->authHeaders($admin))
            ->assertCreated()
            ->assertJsonPath('data.head.id', $employee->id)
            ->assertJsonPath('data.head.full_name', 'Casey Head')
            ->assertJsonPath('data.head.email', $employee->email)
            ->assertJsonPath('data.head.job_title', 'Engineering Manager')
            ->assertJsonPath('data.head.avatar_url', 'https://example.test/casey.png');

        $this->patchJson("/api/v1/departments/{$department->id}", [
            'head_id' => $replacementHead->id,
        ], $this->authHeaders($admin))
            ->assertOk()
            ->assertJsonPath('data.head.id', $replacementHead->id)
            ->assertJsonPath('data.head.full_name', 'Jordan Leader');

        $this->patchJson("/api/v1/departments/{$department->id}", [
            'head_id' => null,
        ], $this->authHeaders($admin))
            ->assertOk()
            ->assertJsonPath('data.head', null)
            ->assertJsonPath('data.head_id', null);

        $this->patchJson("/api/v1/departments/{$department->id}", [
            'head_id' => $replacementHead->id,
        ], $this->authHeaders($employee))
            ->assertForbidden();

        $this->postJson('/api/v1/departments', [
            'name' => 'Viewer Led',
            'head_id' => $viewer->id,
        ], $this->authHeaders($admin))
            ->assertUnprocessable();
    }

    public function test_hr_head_and_admin_can_assign_or_remove_department_heads_but_regular_employee_cannot(): void
    {
        $admin = User::factory()->admin()->create();
        $hrHead = User::factory()->create();
        $regularEmployee = User::factory()->create();
        $replacementHead = User::factory()->create();
        $hrDepartment = Department::factory()->create([
            'name' => 'Human Resources',
            'head_id' => $hrHead->id,
        ]);
        $engineering = Department::factory()->create(['name' => 'Engineering']);

        $this->patchJson("/api/v1/departments/{$engineering->id}", [
            'head_id' => $replacementHead->id,
        ], $this->authHeaders($hrHead))
            ->assertOk()
            ->assertJsonPath('data.head.id', $replacementHead->id);

        $this->patchJson("/api/v1/departments/{$engineering->id}", [
            'head_id' => null,
        ], $this->authHeaders($admin))
            ->assertOk()
            ->assertJsonPath('data.head', null);

        $this->patchJson("/api/v1/departments/{$engineering->id}", [
            'head_id' => $replacementHead->id,
        ], $this->authHeaders($regularEmployee))
            ->assertForbidden();

        $this->assertDatabaseHas('departments', [
            'id' => $hrDepartment->id,
            'head_id' => $hrHead->id,
        ]);
    }
}
