<?php

namespace Database\Factories;

use App\Models\Feedback;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Feedback>
 */
class FeedbackFactory extends Factory
{
    public function definition(): array
    {
        return [
            'category' => fake()->randomElement(['BUG', 'IMPROVEMENT', 'QUESTION']),
            'subject' => fake()->sentence(5),
            'message' => fake()->paragraph(),
            'submitted_by_id' => User::factory(),
        ];
    }
}
