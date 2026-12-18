<?php

namespace App\Http\Resources\Api\V1;

use App\Models\Event;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Event */
class EventResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $department = $this->whenLoaded('department');
        $creator = $this->whenLoaded('creator');

        return [
            'id' => $this->id,
            'title' => $this->title,
            'description' => $this->description,
            'location' => $this->location,
            'starts_at' => $this->starts_at?->toISOString(),
            'ends_at' => $this->ends_at?->toISOString(),
            'department' => $department instanceof \App\Models\Department ? [
                'id' => $department->id,
                'name' => $department->name,
                'color' => $department->getAttribute('color'),
                'slug' => $department->getAttribute('slug'),
            ] : null,
            'creator' => $creator instanceof \App\Models\User ? [
                'id' => $creator->id,
                'full_name' => trim(($creator->profile?->first_name ?? '').' '.($creator->profile?->last_name ?? ''))
                    ?: $creator->email,
                'email' => $creator->email,
            ] : null,
            'attendees_count' => (int) ($this->attendees_count ?? 0),
            'is_going' => $this->isGoingFor($request->user()),
            'can_manage' => $request->user()?->can('update', $this->resource) ?? false,
            'created_by_id' => $this->created_by_id,
            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
        ];
    }
}
