<?php

namespace Tests\Feature;

use App\Models\Department;
use App\Models\Event;
use App\Models\User;
use Tests\TestCase;

class EventApiTest extends TestCase
{
    public function test_only_admins_and_department_heads_can_create_events(): void
    {
        $employee = User::factory()->create();
        $head = User::factory()->create();
        $admin = User::factory()->admin()->create();
        $viewer = User::factory()->viewer()->create();
        $department = Department::factory()->create(['name' => 'Engineering']);
        $headedDepartment = Department::factory()->create(['head_id' => $head->id]);
        $payload = [
            'title' => 'Engineering Planning',
            'starts_at' => now()->addDays(2)->toISOString(),
            'department_id' => $department->id,
        ];

        $this->postJson('/api/v1/events', $payload, $this->authHeaders($employee))
            ->assertForbidden();

        $this->postJson('/api/v1/events', $payload, $this->authHeaders($viewer))
            ->assertForbidden();

        $this->postJson('/api/v1/events', $payload, $this->authHeaders($admin))
            ->assertCreated()
            ->assertJsonPath('data.can_manage', true);

        $this->postJson('/api/v1/events', [
            ...$payload,
            'description' => 'Quarterly planning session.',
            'location' => 'Conference Room A',
            'department_id' => $headedDepartment->id,
        ], $this->authHeaders($head))
            ->assertCreated()
            ->assertJsonPath('data.title', 'Engineering Planning')
            ->assertJsonPath('data.department.id', $headedDepartment->id)
            ->assertJsonPath('data.creator.id', $head->id)
            ->assertJsonPath('data.creator.email', $head->email)
            ->assertJsonPath('data.attendees_count', 0)
            ->assertJsonPath('data.is_going', false)
            ->assertJsonPath('data.can_manage', true);
    }

    public function test_auth_me_exposes_event_creation_permission_for_admins_and_heads_only(): void
    {
        $admin = User::factory()->admin()->create();
        $head = User::factory()->create();
        $employee = User::factory()->create();
        $viewer = User::factory()->viewer()->create();
        Department::factory()->create(['head_id' => $head->id]);

        foreach ([$admin, $head] as $canCreate) {
            $this->getJson('/api/v1/auth/me', $this->authHeaders($canCreate))
                ->assertOk()
                ->assertJsonPath('data.can_create_events', true)
                ->assertJsonPath('data.is_department_head', $canCreate->id === $head->id)
                ->assertJsonPath('data.can_switch_roles', true);
        }

        $this->getJson('/api/v1/auth/me', $this->authHeaders($admin))
            ->assertOk()
            ->assertJsonPath('data.switchable_roles', ['admin', 'employee', 'viewer']);

        $this->getJson('/api/v1/auth/me', $this->authHeaders($head))
            ->assertOk()
            ->assertJsonPath('data.switchable_roles', ['employee', 'viewer']);

        $this->getJson('/api/v1/auth/me', $this->authHeaders($employee))
            ->assertOk()
            ->assertJsonPath('data.can_create_events', false)
            ->assertJsonPath('data.is_department_head', false)
            ->assertJsonPath('data.can_switch_roles', true)
            ->assertJsonPath('data.switchable_roles.0', 'employee')
            ->assertJsonPath('data.switchable_roles.1', 'viewer');

        $this->getJson('/api/v1/auth/me', $this->authHeaders($viewer))
            ->assertOk()
            ->assertJsonPath('data.can_create_events', false)
            ->assertJsonPath('data.is_department_head', false)
            ->assertJsonPath('data.can_switch_roles', false)
            ->assertJsonPath('data.switchable_roles', []);
    }

    public function test_event_index_filters_upcoming_past_department_and_search(): void
    {
        $employee = User::factory()->create();
        $engineering = Department::factory()->create(['name' => 'Engineering']);
        $operations = Department::factory()->create(['name' => 'Operations']);

        Event::factory()->create([
            'title' => 'Engineering Roadmap',
            'department_id' => $engineering->id,
            'created_by_id' => $employee->id,
            'starts_at' => now()->addDay(),
        ]);
        Event::factory()->create([
            'title' => 'Engineering Retrospective',
            'department_id' => $engineering->id,
            'created_by_id' => $employee->id,
            'starts_at' => now()->subDay(),
        ]);
        Event::factory()->create([
            'title' => 'Operations Check-in',
            'department_id' => $operations->id,
            'created_by_id' => $employee->id,
            'starts_at' => now()->addHours(2),
        ]);

        $this->getJson(
            "/api/v1/events?filter=upcoming&department_id={$engineering->id}&search=roadmap",
            $this->authHeaders($employee)
        )
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.title', 'Engineering Roadmap');

        $this->getJson('/api/v1/events?filter=past', $this->authHeaders($employee))
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.title', 'Engineering Retrospective');

        $this->getJson('/api/v1/events?filter=all', $this->authHeaders($employee))
            ->assertOk()
            ->assertJsonCount(3, 'data');
    }

    public function test_attendee_visibility_is_limited_to_admins_and_own_department_heads(): void
    {
        $admin = User::factory()->admin()->create();
        $head = User::factory()->create();
        $otherEmployee = User::factory()->create();
        $viewer = User::factory()->viewer()->create();
        $attendee = User::factory()->create();
        $ownDepartment = Department::factory()->create(['head_id' => $head->id]);
        $otherDepartment = Department::factory()->create();

        $ownEvent = Event::factory()->create([
            'department_id' => $ownDepartment->id,
            'created_by_id' => $otherEmployee->id,
        ]);
        $ownEvent->attendees()->attach($attendee->id, ['status' => 'going']);

        $this->getJson("/api/v1/events/{$ownEvent->id}", $this->authHeaders($admin))
            ->assertOk()
            ->assertJsonPath('data.can_view_attendees', true)
            ->assertJsonCount(1, 'data.attendees')
            ->assertJsonPath('data.attendees.0.id', $attendee->id);

        $this->getJson("/api/v1/events/{$ownEvent->id}", $this->authHeaders($head))
            ->assertOk()
            ->assertJsonPath('data.can_view_attendees', true)
            ->assertJsonCount(1, 'data.attendees');

        $this->getJson("/api/v1/events/{$ownEvent->id}", $this->authHeaders($otherEmployee))
            ->assertOk()
            ->assertJsonPath('data.can_view_attendees', false)
            ->assertJsonCount(0, 'data.attendees');

        $this->getJson("/api/v1/events/{$ownEvent->id}", $this->authHeaders($viewer))
            ->assertOk()
            ->assertJsonPath('data.can_view_attendees', false)
            ->assertJsonCount(0, 'data.attendees');

        $otherEvent = Event::factory()->create([
            'department_id' => $otherDepartment->id,
            'created_by_id' => $otherEmployee->id,
        ]);
        $this->getJson("/api/v1/events/{$otherEvent->id}", $this->authHeaders($head))
            ->assertOk()
            ->assertJsonPath('data.can_view_attendees', false)
            ->assertJsonCount(0, 'data.attendees');
    }

    public function test_partial_patch_updates_only_location_and_description(): void
    {
        $admin = User::factory()->admin()->create();
        $startsAt = now()->addDay()->startOfHour();
        $event = Event::factory()->create([
            'title' => 'Original Planning Event',
            'description' => 'Original description',
            'location' => 'Conference Room A',
            'starts_at' => $startsAt,
            'created_by_id' => $admin->id,
        ]);

        $this->patchJson("/api/v1/events/{$event->id}", [
            'location' => 'Conference Room B',
            'description' => 'Updated description',
        ], $this->authHeaders($admin))
            ->assertOk()
            ->assertJsonPath('data.location', 'Conference Room B')
            ->assertJsonPath('data.description', 'Updated description')
            ->assertJsonPath('data.title', 'Original Planning Event');

        $this->assertDatabaseHas('events', [
            'id' => $event->id,
            'title' => 'Original Planning Event',
            'description' => 'Updated description',
            'location' => 'Conference Room B',
        ]);
    }

    public function test_rsvp_status_updates_going_count_and_current_user_state(): void
    {
        $employee = User::factory()->create();
        $event = Event::factory()->create(['created_by_id' => $employee->id]);
        $headers = $this->authHeaders($employee);

        $this->postJson("/api/v1/events/{$event->id}/rsvp", [
            'status' => 'going',
        ], $headers)
            ->assertOk()
            ->assertJsonPath('data.attendees_count', 1)
            ->assertJsonPath('data.is_going', true);

        $this->postJson("/api/v1/events/{$event->id}/rsvp", [
            'status' => 'not_going',
        ], $headers)
            ->assertOk()
            ->assertJsonPath('data.attendees_count', 0)
            ->assertJsonPath('data.is_going', false);

        $this->assertDatabaseCount('event_rsvps', 1);
    }

    public function test_only_admins_department_heads_or_creators_can_update_and_delete_events(): void
    {
        $creator = User::factory()->create();
        $otherEmployee = User::factory()->create();
        $admin = User::factory()->admin()->create();
        $head = User::factory()->create();
        $viewer = User::factory()->viewer()->create();
        Department::factory()->create(['head_id' => $head->id]);
        $event = Event::factory()->create(['created_by_id' => $creator->id]);

        $this->patchJson("/api/v1/events/{$event->id}", [
            'title' => 'Not allowed',
            'starts_at' => now()->addDay()->toISOString(),
        ], $this->authHeaders($otherEmployee))->assertForbidden();

        $this->deleteJson("/api/v1/events/{$event->id}", [], $this->authHeaders($otherEmployee))
            ->assertForbidden();

        $this->deleteJson("/api/v1/events/{$event->id}", [], $this->authHeaders($viewer))
            ->assertForbidden();

        $this->patchJson("/api/v1/events/{$event->id}", [
            'title' => 'Updated Planning',
            'starts_at' => now()->addDay()->toISOString(),
        ], $this->authHeaders($head))
            ->assertOk()
            ->assertJsonPath('data.title', 'Updated Planning')
            ->assertJsonPath('data.can_manage', true);

        $this->deleteJson("/api/v1/events/{$event->id}", [], $this->authHeaders($head))
            ->assertNoContent();

        $creatorEvent = Event::factory()->create(['created_by_id' => $creator->id]);
        $this->deleteJson("/api/v1/events/{$creatorEvent->id}", [], $this->authHeaders($creator))
            ->assertNoContent();

        $adminEvent = Event::factory()->create(['created_by_id' => $otherEmployee->id]);
        $this->deleteJson("/api/v1/events/{$adminEvent->id}", [], $this->authHeaders($admin))
            ->assertNoContent();
    }

    public function test_viewer_can_read_events_but_is_blocked_from_writes_and_rsvp(): void
    {
        $viewer = User::factory()->viewer()->create();
        $event = Event::factory()->create();
        $headers = $this->authHeaders($viewer);

        $this->getJson('/api/v1/events', $headers)->assertOk();
        $this->getJson("/api/v1/events/{$event->id}", $headers)->assertOk();
        $this->postJson('/api/v1/events', [
            'title' => 'Viewer Event',
            'starts_at' => now()->addDay()->toISOString(),
        ], $headers)->assertForbidden();
        $this->postJson("/api/v1/events/{$event->id}/rsvp", [
            'status' => 'going',
        ], $headers)->assertForbidden();
        $this->patchJson("/api/v1/events/{$event->id}", [
            'title' => 'Viewer Edit',
            'starts_at' => now()->addDay()->toISOString(),
        ], $headers)->assertForbidden();
        $this->deleteJson("/api/v1/events/{$event->id}", [], $headers)
            ->assertForbidden();
    }
}
