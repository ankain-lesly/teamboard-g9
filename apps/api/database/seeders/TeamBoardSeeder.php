<?php

namespace Database\Seeders;

use App\Enums\UserRole;
use App\Models\Announcement;
use App\Models\Department;
use App\Models\Document;
use App\Models\DocumentCategory;
use App\Models\EmployeeProfile;
use App\Models\User;
use Illuminate\Database\Seeder;

class TeamBoardSeeder extends Seeder
{
    public function run(): void
    {
        $departments = collect([
            ['name' => 'Engineering', 'description' => 'Product engineering, infrastructure, and QA.'],
            ['name' => 'Human Resources', 'description' => 'People operations, recruiting, and culture.'],
            ['name' => 'Design', 'description' => 'Product design, brand, and user research.'],
            ['name' => 'Operations', 'description' => 'Finance, legal, and workplace operations.'],
        ])->mapWithKeys(fn (array $data) => [
            $data['name'] => Department::query()->firstOrCreate(
                ['name' => $data['name']],
                ['description' => $data['description']],
            ),
        ]);

        $categories = collect([
            'Policies',
            'Onboarding',
            'Templates',
            'Guides',
        ])->mapWithKeys(fn (string $name) => [
            $name => DocumentCategory::query()->firstOrCreate(['name' => $name]),
        ]);

        $admin = User::query()->where('email', 'admin@teamboard.test')->first();

        if ($admin) {
            EmployeeProfile::query()->updateOrCreate(
                ['user_id' => $admin->id],
                [
                    'first_name' => 'Alex',
                    'last_name' => 'Morgan',
                    'job_title' => 'Operations Administrator',
                    'phone' => '+1-555-0100',
                    'department_id' => $departments['Operations']->id,
                ],
            );
        }

        $employee = User::query()->updateOrCreate(
            ['email' => 'employee@teamboard.test'],
            [
                'username' => 'jdoe',
                'password' => 'password',
                'role' => UserRole::EMPLOYEE,
                'is_active' => true,
            ],
        );

        EmployeeProfile::query()->updateOrCreate(
            ['user_id' => $employee->id],
            [
                'first_name' => 'Jordan',
                'last_name' => 'Doe',
                'job_title' => 'Senior Software Engineer',
                'phone' => '+1-555-0101',
                'department_id' => $departments['Engineering']->id,
            ],
        );

        $designer = User::query()->updateOrCreate(
            ['email' => 'designer@teamboard.test'],
            [
                'username' => 'slea',
                'password' => 'password',
                'role' => UserRole::EMPLOYEE,
                'is_active' => true,
            ],
        );

        EmployeeProfile::query()->updateOrCreate(
            ['user_id' => $designer->id],
            [
                'first_name' => 'Sam',
                'last_name' => 'Lea',
                'job_title' => 'Product Designer',
                'phone' => '+1-555-0102',
                'department_id' => $departments['Design']->id,
            ],
        );

        User::query()->updateOrCreate(
            ['email' => 'viewer@teamboard.test'],
            [
                'username' => 'viewer',
                'password' => 'password',
                'role' => UserRole::VIEWER,
                'is_active' => true,
            ],
        );

        $author = $admin ?? $employee;

        Announcement::query()->firstOrCreate(
            ['title' => 'Welcome to TeamBoard'],
            [
                'content' => 'Welcome to our internal team hub! Find company announcements, employee directory, and shared documents here.',
                'is_pinned' => true,
                'author_id' => $author->id,
                'department_id' => null,
            ],
        );

        Announcement::query()->firstOrCreate(
            ['title' => 'Q4 Engineering All-Hands'],
            [
                'content' => 'Join us this Friday at 2:00 PM UTC for our Q4 roadmap review and architecture demos.',
                'is_pinned' => false,
                'author_id' => $employee->id,
                'department_id' => $departments['Engineering']->id,
            ],
        );

        Document::query()->firstOrCreate(
            ['title' => 'Employee Handbook'],
            [
                'file_name' => 'employee-handbook.pdf',
                'file_url' => 'https://cdn.teamboard.test/documents/employee-handbook.pdf',
                'mime_type' => 'application/pdf',
                'file_size' => 1_048_576,
                'category_id' => $categories['Policies']->id,
                'uploaded_by_id' => $author->id,
            ],
        );

        Document::query()->firstOrCreate(
            ['title' => 'Engineering Onboarding Checklist'],
            [
                'file_name' => 'engineering-onboarding.pdf',
                'file_url' => 'https://cdn.teamboard.test/documents/engineering-onboarding.pdf',
                'mime_type' => 'application/pdf',
                'file_size' => 524_288,
                'category_id' => $categories['Onboarding']->id,
                'uploaded_by_id' => $employee->id,
            ],
        );
    }
}
