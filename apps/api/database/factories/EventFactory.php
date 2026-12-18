<?php

namespace Database\Factories;

use App\Models\Department;
use App\Models\Event;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Event>
 */
class EventFactory extends Factory
{
    public function definition(): array
    {
        $startsAt = fake()->dateTimeBetween('+1 day', '+3 months');

        return [
            'title' => fake()->sentence(4),
            'description' => fake()->optional()->paragraph(),
            'location' => fake()->optional()->city(),
            'starts_at' => $startsAt,
            'ends_at' => fake()->optional()->dateTimeBetween($startsAt, '+3 months'),
            'department_id' => Department::factory(),
            'created_by_id' => User::factory(),
        ];
    }
}
