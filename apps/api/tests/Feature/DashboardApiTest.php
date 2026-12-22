<?php

namespace Tests\Feature;

use App\Models\Announcement;
use App\Models\Department;
use App\Models\Document;
use App\Models\DocumentCategory;
use App\Models\EmployeeProfile;
use App\Models\Feedback;
use App\Models\Event;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Tests\TestCase;

class DashboardApiTest extends TestCase
{
    public function test_dashboard_stats_returns_accurate_counts(): void
    {
        $viewer = User::factory()->viewer()->create();
        $department = Department::factory()->create();
        $category = DocumentCategory::factory()->create();

        EmployeeProfile::factory()->count(2)->create(['department_id' => $department->id]);
        Announcement::factory()->pinned()->create(['department_id' => $department->id]);
        Announcement::factory()->count(2)->create(['department_id' => $department->id]);
        Document::factory()->count(3)->create(['category_id' => $category->id, 'file_size' => 1000]);
        Feedback::factory()->count(2)->create();

        $this->getJson('/api/v1/dashboard/stats', $this->authHeaders($viewer))
            ->assertOk()
            ->assertJsonPath('data.total_employees', 2)
            ->assertJsonPath('data.active_employees', 2)
            ->assertJsonPath('data.total_departments', 1)
            ->assertJsonPath('data.total_announcements', 3)
            ->assertJsonPath('data.pinned_announcements', 1)
            ->assertJsonPath('data.total_documents', 3)
            ->assertJsonPath('data.total_document_categories', 1)
            ->assertJsonPath('data.total_storage_bytes', 3000)
            ->assertJsonPath('data.total_feedback', 2);
    }

    public function test_database_seeder_runs_cleanly_and_is_idempotent(): void
    {
        $this->seed(DatabaseSeeder::class);
        $this->seed(DatabaseSeeder::class);

        $this->assertDatabaseHas('users', ['email' => 'admin@teamboard.test', 'role' => 'admin']);
        $this->assertDatabaseCount('users', 24);
        $this->assertDatabaseCount('departments', 8);
        $this->assertDatabaseCount('document_categories', 4);
        $this->assertDatabaseCount('employee_profiles', 24);
        $this->assertDatabaseCount('announcements', 9);
        $this->assertDatabaseCount('documents', 10);
        $this->assertDatabaseCount('feedback', 10);
        $this->assertDatabaseCount('activity_logs', 20);
        $this->assertDatabaseCount('events', 12);
        $alex = User::where('email', 'admin@teamboard.test')->first();
        $townHall = Event::where('title', 'Company Town Hall')->first();
        $this->assertNotNull($alex);
        $this->assertNotNull($townHall);
        $this->assertDatabaseHas('event_rsvps', [
            'event_id' => $townHall->id,
            'user_id' => $alex->id,
            'status' => 'going',
        ]);
        $this->assertDatabaseMissing('departments', ['head_id' => null]);
    }
}
