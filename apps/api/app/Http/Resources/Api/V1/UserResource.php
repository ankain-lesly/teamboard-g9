<?php

namespace App\Http\Resources\Api\V1;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\User */
class UserResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        /** @var User $user */
        $user = $this->resource;

        return [
            'id' => $this->id,
            'username' => $this->username,
            'email' => $this->email,
            'role' => $this->role->value,
            'is_active' => $this->is_active,
            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
            'profile' => new EmployeeResource($this->whenLoaded('profile')),
            'can_create_events' => $this->when(
                $request->is('api/v1/auth/*'),
                fn (): bool => $user->canCreateEvents(),
            ),
            'is_department_head' => $this->when(
                $request->is('api/v1/auth/*'),
                fn (): bool => $user->isDepartmentHead(),
            ),
            'can_switch_roles' => $this->when(
                $request->is('api/v1/auth/*'),
                fn (): bool => $user->canSwitchRoles(),
            ),
            'switchable_roles' => $this->when(
                $request->is('api/v1/auth/*'),
                fn (): array => $user->switchableRoles(),
            ),
        ];
    }
}
