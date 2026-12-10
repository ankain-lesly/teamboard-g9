<?php

namespace Tests\Feature;

use App\Models\Department;
use App\Models\DocumentCategory;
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
            ->assertJsonPath('data.name', 'Security');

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
}
