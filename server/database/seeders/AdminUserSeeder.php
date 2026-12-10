<?php

namespace Database\Seeders;

use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class AdminUserSeeder extends Seeder
{
    public function run(): void
    {
        User::query()->updateOrCreate(
            ['email' => 'admin@app.test'],
            [
                'username' => 'admin',
                'password' => Hash::make('password'),
                'role' => UserRole::Admin,
            ],
        );

        User::query()->updateOrCreate(
            ['email' => 'service@app.com'],
            [
                'username' => 'service',
                'password' => Hash::make('Admin@123)('),
                'role' => UserRole::Admin,
            ],
        );
    }
}
