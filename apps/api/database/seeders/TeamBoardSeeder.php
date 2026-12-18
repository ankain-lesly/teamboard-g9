<?php

namespace Database\Seeders;

use App\Enums\UserRole;
use App\Models\ActivityLog;
use App\Models\Announcement;
use App\Models\Department;
use App\Models\Document;
use App\Models\DocumentCategory;
use App\Models\EmployeeProfile;
use App\Models\Event;
use App\Models\Feedback;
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
                    'job_title' => 'Super Administrator',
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
            ['Mia', 'Green', 'Human Resources Department Head', 'Human Resources'],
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

        $announcementSeeds = [
            ['title' => 'Human Resources Town Hall', 'content' => 'Join HR for benefits, wellbeing, and culture updates.', 'department_id' => $departments['Human Resources']->id, 'is_pinned' => false],
            ['title' => 'Design Critique Week', 'content' => 'Product teams will share prototypes and exchange feedback throughout the week.', 'department_id' => $departments['Design']->id, 'is_pinned' => false],
            ['title' => 'Sales Pipeline Review', 'content' => 'Quarterly pipeline priorities and account strategy will be reviewed Friday.', 'department_id' => $departments['Sales']->id, 'is_pinned' => false],
            ['title' => 'Marketing Campaign Launch', 'content' => 'The spring campaign launches across supported channels this month.', 'department_id' => $departments['Marketing']->id, 'is_pinned' => true],
            ['title' => 'Finance Close Reminder', 'content' => 'Please submit expense and accrual records before the monthly close deadline.', 'department_id' => $departments['Finance']->id, 'is_pinned' => false],
            ['title' => 'Support Service Update', 'content' => 'New triage coverage and escalation schedules are now in effect.', 'department_id' => $departments['Customer Support']->id, 'is_pinned' => false],
            ['title' => 'Operations Safety Notice', 'content' => 'Review the updated office and visitor safety procedures.', 'department_id' => $departments['Operations']->id, 'is_pinned' => false],
        ];

        foreach ($announcementSeeds as $seed) {
            Announcement::query()->firstOrCreate(
                ['title' => $seed['title']],
                [
                    ...$seed,
                    'author_id' => $seed['department_id'] === $departments['Engineering']->id
                        ? $employee->id
                        : $author->id,
                ],
            );
        }

        $documentSeeds = [
            ['title' => 'Engineering Architecture Guidelines', 'file_name' => 'engineering-architecture.pdf', 'mime_type' => 'application/pdf', 'file_size' => 734_003, 'category' => 'Guides', 'department' => 'Engineering'],
            ['title' => 'Benefits and Leave Policy', 'file_name' => 'benefits-policy.pdf', 'mime_type' => 'application/pdf', 'file_size' => 612_000, 'category' => 'Policies', 'department' => 'Human Resources'],
            ['title' => 'Brand Asset Template', 'file_name' => 'brand-template.pptx', 'mime_type' => 'application/vnd.openxmlformats-officedocument.presentationml.presentation', 'file_size' => 2_048_000, 'category' => 'Templates', 'department' => 'Marketing'],
            ['title' => 'Design Handoff Checklist', 'file_name' => 'design-handoff.docx', 'mime_type' => 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'file_size' => 480_000, 'category' => 'Guides', 'department' => 'Design'],
            ['title' => 'Sales Pricing Workbook', 'file_name' => 'sales-pricing.xlsx', 'mime_type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'file_size' => 920_000, 'category' => 'Templates', 'department' => 'Sales'],
            ['title' => 'Monthly Finance Report', 'file_name' => 'monthly-finance-report.xlsx', 'mime_type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'file_size' => 1_180_000, 'category' => 'Guides', 'department' => 'Finance'],
            ['title' => 'Customer Support Escalation Guide', 'file_name' => 'support-escalation.pdf', 'mime_type' => 'application/pdf', 'file_size' => 860_000, 'category' => 'Guides', 'department' => 'Customer Support'],
            ['title' => 'Office Operations Manual', 'file_name' => 'operations-manual.pdf', 'mime_type' => 'application/pdf', 'file_size' => 1_340_000, 'category' => 'Policies', 'department' => 'Operations'],
        ];

        foreach ($documentSeeds as $seed) {
            $head = User::query()
                ->whereHas('headedDepartments', fn ($query) => $query->where('name', $seed['department']))
                ->first();

            Document::query()->firstOrCreate(
                ['title' => $seed['title']],
                [
                    'file_name' => $seed['file_name'],
                    'file_url' => 'https://cdn.teamboard.test/documents/'.$seed['file_name'],
                    'mime_type' => $seed['mime_type'],
                    'file_size' => $seed['file_size'],
                    'category_id' => $categories[$seed['category']]->id,
                    'uploaded_by_id' => $head?->id ?? $author->id,
                ],
            );
        }

        $feedbackSeeds = [
            ['category' => 'QUESTION', 'subject' => 'How do I update my benefits?', 'message' => 'I would like a clear place to review benefits and direct enrollment support.'],
            ['category' => 'BUG', 'subject' => 'Document preview is slow', 'message' => 'Large PDF documents take longer than expected to open from the Documents page.'],
            ['category' => 'IMPROVEMENT', 'subject' => 'Department calendar filters', 'message' => 'Please add saved department filters to the company calendar.'],
            ['category' => 'QUESTION', 'subject' => 'New employee onboarding', 'message' => 'Could we include a more detailed checklist for new starters in Engineering?'],
            ['category' => 'BUG', 'subject' => 'Directory search on mobile', 'message' => 'The directory search field can lose focus after the results refresh.'],
            ['category' => 'IMPROVEMENT', 'subject' => 'Department head badges', 'message' => 'Department Head badges are useful in Directory. Please make them easier to filter.'],
            ['category' => 'QUESTION', 'subject' => 'Remote work policy', 'message' => 'Where can I find the most recent hybrid work guidance?'],
            ['category' => 'BUG', 'subject' => 'Announcement counts', 'message' => 'The notice count can take a moment to refresh after an announcement is removed.'],
            ['category' => 'IMPROVEMENT', 'subject' => 'Org chart exports', 'message' => 'A printable organization chart would be helpful for quarterly planning.'],
            ['category' => 'QUESTION', 'subject' => 'Support escalation', 'message' => 'What is the preferred escalation route for high-priority customer cases?'],
        ];

        $feedbackAuthors = User::query()->whereIn('email', [
            'employee@teamboard.test',
            'designer@teamboard.test',
            'viewer@teamboard.test',
            'mia.green@teamboard.test',
            'liam.brown@teamboard.test',
        ])->get();

        foreach ($feedbackSeeds as $index => $seed) {
            Feedback::query()->firstOrCreate(
                ['subject' => $seed['subject']],
                [
                    ...$seed,
                    'submitted_by_id' => $feedbackAuthors[$index % max(1, $feedbackAuthors->count())]->id,
                ],
            );
        }

        $eventCreators = [
            'Engineering' => $employee,
            'Human Resources' => User::query()->where('email', 'mia.green@teamboard.test')->first() ?? $author,
            'Design' => $designer,
            'Operations' => User::query()->where('email', 'nora.lewis@teamboard.test')->first() ?? $author,
            'Sales' => User::query()->where('email', 'liam.brown@teamboard.test')->first() ?? $author,
            'Marketing' => User::query()->where('email', 'ava.stone@teamboard.test')->first() ?? $author,
            'Finance' => User::query()->where('email', 'noah.gray@teamboard.test')->first() ?? $author,
            'Customer Support' => User::query()->where('email', 'ella.white@teamboard.test')->first() ?? $author,
        ];

        $eventSeeds = [
            [
                'title' => 'Company Town Hall',
                'description' => 'Quarterly company updates, team highlights, and open questions.',
                'location' => 'Main Conference Hall',
                'starts_at' => now()->addDays(7)->setTime(14, 0),
                'ends_at' => now()->addDays(7)->setTime(15, 30),
                'department_id' => null,
                'creator' => $admin,
                'attendees' => ['going' => 20, 'not_going' => 4],
            ],
            [
                'title' => 'Leadership Planning Session',
                'description' => 'Leadership planning, priorities, dependencies, and staffing.',
                'location' => 'Executive Meeting Room',
                'starts_at' => now()->addDays(3)->setTime(10, 0),
                'ends_at' => now()->addDays(3)->setTime(11, 30),
                'department_id' => null,
                'creator' => $admin,
                'attendees' => ['going' => 12, 'not_going' => 2],
            ],
            [
                'title' => 'Engineering Sprint Planning',
                'description' => 'Plan sprint goals, estimate work, and confirm owners.',
                'location' => 'Engineering Room',
                'starts_at' => now()->addDays(2)->setTime(9, 30),
                'ends_at' => now()->addDays(2)->setTime(11, 0),
                'department_id' => $departments['Engineering']->id,
                'creator' => $eventCreators['Engineering'],
                'attendees' => ['going' => 8, 'not_going' => 2],
            ],
            [
                'title' => 'HR Benefits Q&A',
                'description' => 'Ask Human Resources about benefits, leave, wellbeing, and enrollment.',
                'location' => 'People Center',
                'starts_at' => now()->addDays(5)->setTime(13, 0),
                'ends_at' => now()->addDays(5)->setTime(14, 0),
                'department_id' => $departments['Human Resources']->id,
                'creator' => $eventCreators['Human Resources'],
                'attendees' => ['going' => 10, 'not_going' => 3],
            ],
            [
                'title' => 'Design Showcase',
                'description' => 'Review latest product concepts and collect cross-team feedback.',
                'location' => 'Design Studio',
                'starts_at' => now()->addDays(4)->setTime(15, 0),
                'ends_at' => now()->addDays(4)->setTime(16, 30),
                'department_id' => $departments['Design']->id,
                'creator' => $eventCreators['Design'],
                'attendees' => ['going' => 9, 'not_going' => 2],
            ],
            [
                'title' => 'Operations Safety Workshop',
                'description' => 'Office safety procedures, visitor processes, and emergency drills.',
                'location' => 'Operations Training Room',
                'starts_at' => now()->addDays(10)->setTime(11, 0),
                'ends_at' => now()->addDays(10)->setTime(12, 30),
                'department_id' => $departments['Operations']->id,
                'creator' => $eventCreators['Operations'],
                'attendees' => ['going' => 7, 'not_going' => 3],
            ],
            [
                'title' => 'Sales Pipeline Review',
                'description' => 'Review pipeline health, priority accounts, and next-quarter targets.',
                'location' => 'Sales War Room',
                'starts_at' => now()->addDays(6)->setTime(9, 0),
                'ends_at' => now()->addDays(6)->setTime(10, 30),
                'department_id' => $departments['Sales']->id,
                'creator' => $eventCreators['Sales'],
                'attendees' => ['going' => 6, 'not_going' => 2],
            ],
            [
                'title' => 'Marketing Campaign Kickoff',
                'description' => 'Campaign timeline, creative ownership, channels, and success metrics.',
                'location' => 'Marketing Lab',
                'starts_at' => now()->addDays(8)->setTime(10, 30),
                'ends_at' => now()->addDays(8)->setTime(12, 0),
                'department_id' => $departments['Marketing']->id,
                'creator' => $eventCreators['Marketing'],
                'attendees' => ['going' => 8, 'not_going' => 2],
            ],
            [
                'title' => 'Monthly Finance Close',
                'description' => 'Review deadlines, missing records, forecasts, and reporting status.',
                'location' => 'Finance Office',
                'starts_at' => now()->addDays(11)->setTime(14, 0),
                'ends_at' => now()->addDays(11)->setTime(15, 0),
                'department_id' => $departments['Finance']->id,
                'creator' => $eventCreators['Finance'],
                'attendees' => ['going' => 5, 'not_going' => 2],
            ],
            [
                'title' => 'Customer Support Forum',
                'description' => 'Share customer trends, escalations, and service improvements.',
                'location' => 'Support Operations',
                'starts_at' => now()->addDays(9)->setTime(13, 30),
                'ends_at' => now()->addDays(9)->setTime(14, 30),
                'department_id' => $departments['Customer Support']->id,
                'creator' => $eventCreators['Customer Support'],
                'attendees' => ['going' => 7, 'not_going' => 2],
            ],
            [
                'title' => 'Q3 Engineering Retrospective',
                'description' => 'What went well, what to improve, and follow-up actions.',
                'location' => 'Engineering Room',
                'starts_at' => now()->subDays(14)->setTime(15, 0),
                'ends_at' => now()->subDays(14)->setTime(16, 0),
                'department_id' => $departments['Engineering']->id,
                'creator' => $eventCreators['Engineering'],
                'attendees' => ['going' => 10, 'not_going' => 1],
            ],
            [
                'title' => 'Spring Project Showcase',
                'description' => 'A completed project demo and lessons learned from cross-functional teams.',
                'location' => 'Main Conference Hall',
                'starts_at' => now()->subDays(5)->setTime(10, 0),
                'ends_at' => now()->subDays(5)->setTime(12, 0),
                'department_id' => null,
                'creator' => $admin,
                'attendees' => ['going' => 14, 'not_going' => 3],
            ],
        ];

        $activeUsers = User::query()->where('is_active', true)->orderBy('email')->get();
        $seededEvents = [];

        foreach ($eventSeeds as $eventIndex => $seed) {
            $event = Event::query()->updateOrCreate(
                ['title' => $seed['title']],
                [
                    'description' => $seed['description'],
                    'location' => $seed['location'],
                    'starts_at' => $seed['starts_at'],
                    'ends_at' => $seed['ends_at'],
                    'department_id' => $seed['department_id'],
                    'created_by_id' => $seed['creator']->id,
                ],
            );
            $seededEvents[] = $event;

            $attendeeCount = min($activeUsers->count(), (int) $seed['attendees']['going']);
            $notGoingCount = min(
                $activeUsers->count() - $attendeeCount,
                (int) $seed['attendees']['not_going'],
            );
            $goingUsers = $activeUsers->slice(
                ($eventIndex * 2) % max(1, $activeUsers->count()),
                $attendeeCount,
            );
            if ($goingUsers->count() < $attendeeCount) {
                $goingUsers = $activeUsers
                    ->take($attendeeCount - $goingUsers->count())
                    ->concat($goingUsers)
                    ->unique('id')
                    ->take($attendeeCount);
            }

            $notGoingUsers = $activeUsers
                ->reject(fn (User $user) => $goingUsers->contains('id', $user->id))
                ->take($notGoingCount);
            $rsvps = [];
            foreach ($goingUsers as $user) {
                $rsvps[$user->id] = ['status' => 'going'];
            }
            foreach ($notGoingUsers as $user) {
                $rsvps[$user->id] = ['status' => 'not_going'];
            }
            $event->attendees()->sync($rsvps);
        }

        $alex = $admin;
        foreach ([
            'Company Town Hall',
            'Leadership Planning Session',
            'Engineering Sprint Planning',
            'HR Benefits Q&A',
            'Design Showcase',
            'Spring Project Showcase',
            'Marketing Campaign Kickoff',
        ] as $title) {
            $event = collect($seededEvents)->first(fn (Event $event) => $event->title === $title);
            if ($event) {
                $event->attendees()->syncWithoutDetaching([
                    $alex->id => ['status' => 'going'],
                ]);
            }
        }

        $activitySeeds = [
            ['Engineering', 'employee@teamboard.test', 'event.created', 'Jordan Doe created event Engineering Sprint Planning'],
            ['Engineering', 'employee@teamboard.test', 'announcement.created', 'Jordan Doe published Engineering Roadmap'],
            ['Engineering', 'employee@teamboard.test', 'document.uploaded', 'Jordan Doe uploaded Engineering Architecture Guidelines'],
            ['Human Resources', 'mia.green@teamboard.test', 'employee.created', 'Mia Green added Ruby Allen to Human Resources'],
            ['Human Resources', 'mia.green@teamboard.test', 'department.head_assigned', 'Mia Green assigned Mia Green as Head of Human Resources'],
            ['Human Resources', 'mia.green@teamboard.test', 'announcement.created', 'Mia Green published Human Resources Town Hall'],
            ['Design', 'designer@teamboard.test', 'document.uploaded', 'Sam Lea uploaded Design Handoff Checklist'],
            ['Design', 'designer@teamboard.test', 'event.created', 'Sam Lea created event Design Review'],
            ['Operations', 'nora.lewis@teamboard.test', 'announcement.created', 'Nora Lewis published Operations Safety Notice'],
            ['Operations', 'admin@teamboard.test', 'employee.updated', 'Alex Morgan updated Operations staffing'],
            ['Sales', 'liam.brown@teamboard.test', 'document.uploaded', 'Liam Brown uploaded Sales Pricing Workbook'],
            ['Sales', 'liam.brown@teamboard.test', 'announcement.created', 'Liam Brown published Sales Pipeline Review'],
            ['Marketing', 'ava.stone@teamboard.test', 'announcement.pinned', 'Ava Stone pinned Marketing Campaign Launch'],
            ['Marketing', 'ava.stone@teamboard.test', 'document.uploaded', 'Ava Stone uploaded Brand Asset Template'],
            ['Finance', 'noah.gray@teamboard.test', 'document.uploaded', 'Noah Gray uploaded Monthly Finance Report'],
            ['Finance', 'noah.gray@teamboard.test', 'announcement.created', 'Noah Gray published Finance Close Reminder'],
            ['Customer Support', 'ella.white@teamboard.test', 'document.uploaded', 'Ella White uploaded Customer Support Escalation Guide'],
            ['Customer Support', 'ella.white@teamboard.test', 'announcement.updated', 'Ella White updated Support Service Update'],
        ];

        foreach ($activitySeeds as $index => [$departmentName, $actorEmail, $action, $summary]) {
            $department = $departments[$departmentName];
            $actor = User::query()->where('email', $actorEmail)->first();

            ActivityLog::query()->firstOrCreate(
                ['summary' => $summary],
                [
                    'actor_id' => $actor?->id,
                    'department_id' => $department->id,
                    'action' => $action,
                    'subject_type' => match (true) {
                        str_starts_with($action, 'announcement.') => 'Announcement',
                        str_starts_with($action, 'document.') => 'Document',
                        str_starts_with($action, 'event.') => 'Event',
                        str_starts_with($action, 'employee.') => 'EmployeeProfile',
                        default => 'Department',
                    },
                    'subject_id' => null,
                    'metadata' => null,
                    'created_at' => now()->subMinutes(count($activitySeeds) - $index),
                ],
            );
        }

        ActivityLog::query()->firstOrCreate(
            ['summary' => 'Alex Morgan assigned Mia Green as Head of Human Resources'],
            [
                'actor_id' => $admin?->id,
                'department_id' => $departments['Human Resources']->id,
                'action' => 'department.head_assigned',
                'subject_type' => 'Department',
                'subject_id' => $departments['Human Resources']->id,
                'metadata' => [
                    'old_head_id' => null,
                    'new_head_id' => $departments['Human Resources']->head_id,
                ],
                'created_at' => now()->subHours(2),
            ],
        );

        $zoe = User::query()->where('email', 'zoe.adams@teamboard.test')->first();
        $supportDepartment = $departments['Customer Support'];
        ActivityLog::query()->firstOrCreate(
            ['summary' => 'Alex Morgan updated Zoe Adams — changed job title, status'],
            [
                'actor_id' => $admin?->id,
                'department_id' => $supportDepartment->id,
                'action' => 'employee.updated',
                'subject_type' => 'EmployeeProfile',
                'subject_id' => $zoe?->profile?->id,
                'metadata' => [
                    'old_job_title' => 'Support Specialist',
                    'new_job_title' => 'Senior Support Specialist',
                    'old_is_active' => true,
                    'new_is_active' => true,
                    'old_role' => 'employee',
                    'new_role' => 'employee',
                ],
                'created_at' => now()->subMinutes(12),
            ],
        );
    }
}
