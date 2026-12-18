<?php

namespace App\Policies;

use App\Enums\UserRole;
use App\Models\Event;
use App\Models\User;

class EventPolicy
{
    public function create(User $user): bool
    {
        return $user->role !== UserRole::VIEWER && $user->canCreateEvents();
    }

    public function update(User $user, Event $event): bool
    {
        return $user->role !== UserRole::VIEWER
            && ($user->hasAdminAccess()
                || $user->isDepartmentHead()
                || $event->created_by_id === $user->id);
    }

    public function delete(User $user, Event $event): bool
    {
        return $user->role !== UserRole::VIEWER
            && ($user->hasAdminAccess()
                || $user->isDepartmentHead()
                || $event->created_by_id === $user->id);
    }
}
