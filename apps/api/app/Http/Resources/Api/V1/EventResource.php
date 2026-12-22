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
        $user = $request->user();
        $canViewAttendees = false;

        if ($user?->hasAdminAccess()) {
            $canViewAttendees = true;
        } elseif ($user?->isDepartmentHead()) {
            $canViewAttendees = $department instanceof \App\Models\Department
                && $user->headedDepartments()->whereKey($department->id)->exists();
        }

        $attendees = $canViewAttendees && $this->relationLoaded('attendees')
            ? $this->attendees
                ->filter(fn (\App\Models\User $attendee) => $attendee->pivot->status === 'going')
                ->map(fn (\App\Models\User $attendee) => [
                    'id' => $attendee->id,
                    'full_name' => trim(($attendee->profile?->first_name ?? '').' '.($attendee->profile?->last_name ?? ''))
                        ?: $attendee->email,
                    'email' => $attendee->email,
                    'avatar_url' => $attendee->profile?->avatar_url,
                    'status' => $attendee->pivot->status,
                ])
                ->values()
            : [];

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
            'is_assigned_to_me' => $this->isGoingFor($request->user()),
            'is_created_by_me' => $request->user()?->id === $this->created_by_id,
            'can_manage' => $request->user()?->can('update', $this->resource) ?? false,
            'can_view_attendees' => $canViewAttendees,
            'attendees' => $attendees,
            'created_by_id' => $this->created_by_id,
            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
        ];
    }
}
