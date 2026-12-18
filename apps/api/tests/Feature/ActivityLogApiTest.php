<?php

namespace Tests\Feature;

use App\Models\Announcement;
use App\Models\Department;
use App\Models\DocumentCategory;
use App\Models\Document;
use App\Models\EmployeeProfile;
use App\Models\User;
use Tests\TestCase;

class ActivityLogApiTest extends TestCase
{
    public function test_major_actions_automatically_write_activity_logs(): void
    {
        $admin = User::factory()->admin()->create();
        $head = User::factory()->create();
        $category = DocumentCategory::factory()->create();
        $department = Department::factory()->create();

        $this->patchJson("/api/v1/departments/{$department->id}", [
            'head_id' => $head->id,
        ], $this->authHeaders($admin))->assertOk();

        $this->assertDatabaseHas('activity_logs', [
            'action' => 'department.head_assigned',
            'department_id' => $department->id,
            'actor_id' => $admin->id,
        ]);

        $announcement = $this->postJson('/api/v1/announcements', [
            'title' => 'Audited Announcement',
            'content' => 'This change should be logged.',
            'department_id' => $department->id,
        ], $this->authHeaders($admin))->assertCreated();

        $announcementId = $announcement->json('data.id');
        $this->assertDatabaseHas('activity_logs', [
            'action' => 'announcement.created',
            'subject_id' => $announcementId,
            'department_id' => $department->id,
        ]);

        $document = $this->postJson('/api/v1/documents', [
            'title' => 'Audited Document',
            'file_name' => 'audited.pdf',
            'file_url' => 'https://cdn.teamboard.test/documents/audited.pdf',
            'mime_type' => 'application/pdf',
            'file_size' => 1024,
            'category_id' => $category->id,
        ], $this->authHeaders($admin))->assertCreated();

        $this->assertDatabaseHas('activity_logs', [
            'action' => 'document.uploaded',
            'subject_id' => $document->json('data.id'),
        ]);

        $this->deleteJson("/api/v1/announcements/{$announcementId}", [], $this->authHeaders($admin))
            ->assertNoContent();
        $this->assertDatabaseHas('activity_logs', [
            'action' => 'announcement.deleted',
            'subject_id' => $announcementId,
        ]);
    }

    public function test_admin_sees_all_department_activity_logs(): void
    {
        $admin = User::factory()->admin()->create();
        $departmentA = Department::factory()->create();
        $departmentB = Department::factory()->create();

        \App\Models\ActivityLog::factory()->create([
            'department_id' => $departmentA->id,
            'actor_id' => $admin->id,
        ]);
        \App\Models\ActivityLog::factory()->create([
            'department_id' => $departmentB->id,
            'actor_id' => $admin->id,
        ]);
        \App\Models\ActivityLog::factory()->create([
            'department_id' => null,
            'actor_id' => $admin->id,
        ]);

        $this->getJson('/api/v1/activity-logs', $this->authHeaders($admin))
            ->assertOk()
            ->assertJsonCount(3, 'data');
    }

    public function test_department_head_sees_only_owned_department_logs_not_global_logs(): void
    {
        $head = User::factory()->create();
        $department = Department::factory()->create(['head_id' => $head->id]);
        $otherDepartment = Department::factory()->create();

        \App\Models\ActivityLog::factory()->create([
            'department_id' => $department->id,
            'actor_id' => $head->id,
            'action' => 'department.updated',
        ]);
        \App\Models\ActivityLog::factory()->create([
            'department_id' => $otherDepartment->id,
            'actor_id' => $head->id,
            'action' => 'department.updated',
        ]);
        \App\Models\ActivityLog::factory()->create([
            'department_id' => null,
            'actor_id' => $head->id,
            'action' => 'event.created',
        ]);

        $response = $this->getJson('/api/v1/activity-logs', $this->authHeaders($head))
            ->assertOk()
            ->assertJsonCount(1, 'data');

        $response->assertJsonPath('data.0.department.id', $department->id);
    }

    public function test_regular_employee_and_viewer_are_forbidden(): void
    {
        $employee = User::factory()->create();
        $viewer = User::factory()->viewer()->create();

        $this->getJson('/api/v1/activity-logs', $this->authHeaders($employee))
            ->assertForbidden();
        $this->getJson('/api/v1/activity-logs', $this->authHeaders($viewer))
            ->assertForbidden();
    }
}
