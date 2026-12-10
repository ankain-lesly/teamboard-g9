<?php

namespace Tests\Feature;

use App\Models\Feedback;
use App\Models\User;
use Tests\TestCase;

class FeedbackApiTest extends TestCase
{
    public function test_authenticated_users_can_list_and_submit_feedback(): void
    {
        $viewer = User::factory()->viewer()->create();
        Feedback::factory()->create(['subject' => 'Existing item']);

        $this->getJson('/api/v1/feedback', $this->authHeaders($viewer))
            ->assertOk()
            ->assertJsonCount(1, 'data');

        $this->postJson('/api/v1/feedback', [
            'category' => 'IMPROVEMENT',
            'subject' => 'Dark mode contrast',
            'message' => 'Increase border contrast on cards.',
        ], $this->authHeaders($viewer))
            ->assertCreated()
            ->assertJsonPath('data.category', 'IMPROVEMENT')
            ->assertJsonPath('data.submitted_by_id', $viewer->id);

        $this->assertDatabaseHas('feedback', [
            'subject' => 'Dark mode contrast',
            'submitted_by_id' => $viewer->id,
        ]);
    }

    public function test_feedback_rejects_invalid_category(): void
    {
        $user = User::factory()->create();

        $this->postJson('/api/v1/feedback', [
            'category' => 'INVALID',
            'subject' => 'Oops',
            'message' => 'Test',
        ], $this->authHeaders($user))->assertUnprocessable();
    }
}
