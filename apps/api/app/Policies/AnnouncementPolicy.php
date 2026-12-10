<?php

namespace App\Policies;

use App\Models\Announcement;
use App\Models\User;

class AnnouncementPolicy
{
    public function update(User $user, Announcement $announcement): bool
    {
        return $user->hasAdminAccess() || $announcement->author_id === $user->id;
    }

    public function delete(User $user, Announcement $announcement): bool
    {
        return $user->hasAdminAccess() || $announcement->author_id === $user->id;
    }

    public function pin(User $user): bool
    {
        return $user->hasAdminAccess();
    }
}
