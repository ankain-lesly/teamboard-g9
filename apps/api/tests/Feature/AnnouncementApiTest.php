<?php

namespace Tests\Feature;

use App\Models\Announcement;
use App\Models\Department;
use App\Models\EmployeeProfile;
use App\Models\User;
use Tests\TestCase;

class AnnouncementApiTest extends TestCase
{
    public function test_employee_can_create_announcement_but_cannot_pin_on_create(): void
    {
        $employee = User::factory()->create();
        $department = Department::factory()->create();

        $response = $this->postJson('/api/v1/announcements', [
            'title' => 'Sprint Demo',
            'content' => 'Demo starts at 3pm.',
            'is_pinned' => true,
            'department_id' => $department->id,
        ], $this->authHeaders($employee));

        $response->assertCreated()
            ->assertJsonPath('data.title', 'Sprint Demo')
            ->assertJsonPath('data.is_pinned', false)
            ->assertJsonPath('data.author.id', $employee->id);
    }

    public function test_announcements_include_author_profile_and_support_filters(): void
    {
        $admin = User::factory()->admin()->create();
        $eng = Department::factory()->create(['name' => 'Engineering']);

        EmployeeProfile::factory()->create([
            'user_id' => $admin->id,
            'first_name' => 'Alex',
            'last_name' => 'Morgan',
            'department_id' => $eng->id,
        ]);

        Announcement::factory()->pinned()->create([
            'title' => 'Company All Hands',
            'content' => 'Quarterly roadmap review.',
            'author_id' => $admin->id,
            'department_id' => null,
        ]);

        Announcement::factory()->create([
            'title' => 'Deploy Freeze',
            'content' => 'No Friday deploys.',
            'author_id' => $admin->id,
            'department_id' => $eng->id,
        ]);

        $this->getJson('/api/v1/announcements?department_id=company-wide', $this->authHeaders($admin))
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.title', 'Company All Hands')
            ->assertJsonPath('data.0.author.profile.first_name', 'Alex');

        $this->getJson('/api/v1/announcements?pinned_only=true', $this->authHeaders($admin))
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.is_pinned', true);

        $this->getJson('/api/v1/announcements?search=freeze', $this->authHeaders($admin))
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.title', 'Deploy Freeze');
    }

    public function test_author_and_admin_can_update_and_delete_but_other_employees_cannot(): void
    {
        $author = User::factory()->create();
        $otherEmployee = User::factory()->create();
        $admin = User::factory()->admin()->create();
        $announcement = Announcement::factory()->create(['author_id' => $author->id]);

        // Other employee cannot update or delete
        $this->putJson("/api/v1/announcements/{$announcement->id}", [
            'title' => 'Hijacked',
            'content' => 'Nope',
        ], $this->authHeaders($otherEmployee))->assertForbidden();

        $this->deleteJson("/api/v1/announcements/{$announcement->id}", [], $this->authHeaders($otherEmployee))
            ->assertForbidden();

        // Author can update own announcement
        $this->putJson("/api/v1/announcements/{$announcement->id}", [
            'title' => 'Updated by Author',
            'content' => 'Updated content',
        ], $this->authHeaders($author))
            ->assertOk()
            ->assertJsonPath('data.title', 'Updated by Author');

        // Admin can delete any announcement
        $this->deleteJson("/api/v1/announcements/{$announcement->id}", [], $this->authHeaders($admin))
            ->assertNoContent();
    }

    public function test_only_admin_can_pin_announcements(): void
    {
        $admin = User::factory()->admin()->create();
        $employee = User::factory()->create();
        $announcement = Announcement::factory()->create(['author_id' => $employee->id, 'is_pinned' => false]);

        $this->patchJson("/api/v1/announcements/{$announcement->id}/pin", [
            'is_pinned' => true,
        ], $this->authHeaders($employee))->assertForbidden();

        $this->patchJson("/api/v1/announcements/{$announcement->id}/pin", [
            'is_pinned' => true,
        ], $this->authHeaders($admin))
            ->assertOk()
            ->assertJsonPath('data.is_pinned', true);
    }

    public function test_viewer_has_read_only_access_to_announcements(): void
    {
        $viewer = User::factory()->viewer()->create();
        $announcement = Announcement::factory()->create();

        $this->getJson('/api/v1/announcements', $this->authHeaders($viewer))->assertOk();
        $this->getJson("/api/v1/announcements/{$announcement->id}", $this->authHeaders($viewer))->assertOk();

        $this->postJson('/api/v1/announcements', [
            'title' => 'Blocked',
            'content' => 'Blocked',
        ], $this->authHeaders($viewer))->assertForbidden();
    }
}
