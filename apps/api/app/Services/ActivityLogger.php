<?php

namespace App\Services;

use App\Models\ActivityLog;
use App\Models\User;

class ActivityLogger
{
    public static function log(
        ?User $actor,
        ?string $departmentId,
        string $action,
        string $summary,
        ?string $subjectType = null,
        ?string $subjectId = null,
        ?array $metadata = null,
    ): ActivityLog {
        return ActivityLog::create([
            'actor_id' => $actor?->id,
            'department_id' => $departmentId,
            'action' => $action,
            'subject_type' => $subjectType,
            'subject_id' => $subjectId,
            'summary' => $summary,
            'metadata' => $metadata,
            'created_at' => now(),
        ]);
    }
}
