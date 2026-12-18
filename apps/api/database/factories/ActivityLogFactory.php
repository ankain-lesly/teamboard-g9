<?php

namespace Database\Factories;

use App\Models\ActivityLog;
use App\Models\Department;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<ActivityLog>
 */
class ActivityLogFactory extends Factory
{
    protected $model = ActivityLog::class;

    public function definition(): array
    {
        return [
            'actor_id' => User::factory(),
            'department_id' => Department::factory(),
            'action' => 'department.updated',
            'subject_type' => 'Department',
            'subject_id' => null,
            'summary' => fake()->sentence(),
            'metadata' => null,
            'created_at' => now(),
        ];
    }
}
