<?php

namespace App\Http\Resources\Api\V1;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\ActivityLog */
class ActivityLogResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $actor = $this->whenLoaded('actor');
        $department = $this->whenLoaded('department');

        return [
            'id' => $this->id,
            'actor' => $actor instanceof \App\Models\User ? [
                'id' => $actor->id,
                'full_name' => trim(($actor->profile?->first_name ?? '').' '.($actor->profile?->last_name ?? ''))
                    ?: $actor->email,
                'email' => $actor->email,
            ] : null,
            'department' => $department instanceof \App\Models\Department ? [
                'id' => $department->id,
                'name' => $department->name,
            ] : null,
            'action' => $this->action,
            'subject_type' => $this->subject_type,
            'subject_id' => $this->subject_id,
            'summary' => $this->summary,
            'metadata' => $this->metadata,
            'created_at' => $this->created_at?->toISOString(),
        ];
    }
}
