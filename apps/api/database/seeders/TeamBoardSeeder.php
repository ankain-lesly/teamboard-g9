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
            ['name' => 'Sales', 'description' => 'Customer acquisition, accounts, and partnerships.'],
            ['name' => 'Marketing', 'description' => 'Brand, communications, campaigns, and market research.'],
            ['name' => 'Finance', 'description' => 'Accounting, budgeting, forecasting, and reporting.'],
            ['name' => 'Customer Support', 'description' => 'Customer care, help desk, and service quality.'],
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

        $viewer = User::query()->updateOrCreate(
            ['email' => 'viewer@teamboard.test'],
            [
                'username' => 'viewer',
                'password' => 'password',
                'role' => UserRole::VIEWER,
                'is_active' => true,
            ],
        );

        EmployeeProfile::query()->updateOrCreate(
            ['user_id' => $viewer->id],
            [
                'first_name' => 'Taylor',
                'last_name' => 'View',
                'job_title' => 'Read-only Team Member',
                'phone' => '+1-555-0103',
                'department_id' => $departments['Customer Support']->id,
            ],
        );

        $additionalEmployees = [
            ['Ava', 'Stone', 'Marketing Specialist', 'Marketing'],
            ['Liam', 'Brown', 'Sales Manager', 'Sales'],
            ['Mia', 'Green', 'People Partner', 'Human Resources'],
            ['Noah', 'Gray', 'Financial Analyst', 'Finance'],
            ['Ella', 'White', 'Support Lead', 'Customer Support'],
            ['Ethan', 'Hall', 'Software Engineer', 'Engineering'],
            ['Grace', 'Young', 'UX Designer', 'Design'],
            ['Leo', 'King', 'Account Executive', 'Sales'],
            ['Chloe', 'Scott', 'Content Specialist', 'Marketing'],
            ['Jack', 'Green', 'Recruiter', 'Human Resources'],
            ['Sophia', 'Hill', 'Product Engineer', 'Engineering'],
            ['Henry', 'Baker', 'Data Analyst', 'Finance'],
            ['Zoe', 'Adams', 'Support Specialist', 'Customer Support'],
            ['Lucas', 'Clark', 'Graphic Designer', 'Design'],
            ['Nora', 'Lewis', 'Operations Coordinator', 'Operations'],
            ['Oscar', 'Walker', 'Backend Engineer', 'Engineering'],
            ['Ruby', 'Allen', 'HR Coordinator', 'Human Resources'],
            ['Daniel', 'Young', 'Growth Marketer', 'Marketing'],
            ['Isla', 'Martin', 'Account Manager', 'Sales'],
            ['Mateo', 'Wright', 'QA Engineer', 'Engineering'],
        ];

        foreach ($additionalEmployees as $index => [$firstName, $lastName, $jobTitle, $departmentName]) {
            $emailName = strtolower($firstName.'.'.$lastName);
            $employee = User::query()->updateOrCreate(
                ['email' => $emailName.'@teamboard.test'],
                [
                    'username' => strtolower($firstName).'.'.strtolower($lastName),
                    'password' => 'password',
                    'role' => UserRole::EMPLOYEE,
                    'is_active' => true,
                ],
            );

            EmployeeProfile::query()->updateOrCreate(
                ['user_id' => $employee->id],
                [
                    'first_name' => $firstName,
                    'last_name' => $lastName,
                    'job_title' => $jobTitle,
                    'phone' => '+1-555-'.str_pad((string) (110 + $index), 4, '0', STR_PAD_LEFT),
                    'department_id' => $departments[$departmentName]->id,
                ],
            );
        }

        $headAssignments = [
            'Engineering' => 'employee@teamboard.test',
            'Human Resources' => 'mia.green@teamboard.test',
            'Design' => 'designer@teamboard.test',
            'Operations' => 'nora.lewis@teamboard.test',
            'Sales' => 'liam.brown@teamboard.test',
            'Marketing' => 'ava.stone@teamboard.test',
            'Finance' => 'noah.gray@teamboard.test',
            'Customer Support' => 'ella.white@teamboard.test',
        ];

        foreach ($headAssignments as $departmentName => $headEmail) {
            $head = User::query()->where('email', $headEmail)->first();
            if ($head) {
                $departments[$departmentName]->update(['head_id' => $head->id]);
            }
        }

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
