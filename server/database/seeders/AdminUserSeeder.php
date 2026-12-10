<?php

namespace Database\Seeders;

use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Database\Seeder;

class AdminUserSeeder extends Seeder
{
    public function run(): void
    {
        User::query()->updateOrCreate(
            ['email' => 'admin@teamboard.test'],
            [
                'username' => 'admin',
                'password' => 'password',
                'role' => UserRole::ADMIN,
                'is_active' => true,
            ],
        );
    }
}
