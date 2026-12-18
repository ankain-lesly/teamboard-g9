<?php

namespace App\Http\Resources\Api\V1;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\Department */
class DepartmentResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $head = $this->whenLoaded('head');

        return [
            'id' => $this->id,
            'name' => $this->name,
            'description' => $this->description,
            'head_id' => $this->head_id,
            'head' => $head instanceof User ? [
                'id' => $head->id,
                'full_name' => trim(($head->profile?->first_name ?? '').' '.($head->profile?->last_name ?? ''))
                    ?: $head->email,
                'email' => $head->email,
                'job_title' => $head->profile?->job_title,
                'avatar_url' => $head->profile?->avatar_url,
            ] : null,
            'employee_count' => $this->whenCounted('employees'),
            'announcement_count' => $this->whenCounted('announcements'),
            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
        ];
    }
}
