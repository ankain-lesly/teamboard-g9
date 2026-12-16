<?php

namespace App\Policies;

use App\Models\Event;
use App\Models\User;

class EventPolicy
{
    public function update(User $user, Event $event): bool
    {
        return $user->hasAdminAccess() || $event->created_by_id === $user->id;
    }

    public function delete(User $user, Event $event): bool
    {
        return $user->hasAdminAccess() || $event->created_by_id === $user->id;
    }
}
