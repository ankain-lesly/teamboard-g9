<?php

namespace App\Providers;

use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        // TeamBoard RBAC Gates
        Gate::define('employee:manage', fn (User $user) =>
            $user->hasAdminAccess() || $user->isDepartmentHead()
        );
        Gate::define('department:manage', fn (User $user) => $user->canManageDepartmentHeads());
        Gate::define('employee:view', fn (User $user) => in_array($user->role, [UserRole::ADMIN, UserRole::EMPLOYEE, UserRole::VIEWER], true));
        Gate::define('announcement:create', fn (User $user) => in_array($user->role, [UserRole::ADMIN, UserRole::EMPLOYEE], true));
        Gate::define('announcement:delete_any', fn (User $user) => $user->role === UserRole::ADMIN);
        Gate::define('announcement:pin', fn (User $user) => $user->role === UserRole::ADMIN);
        Gate::define('document:upload', fn (User $user) => in_array($user->role, [UserRole::ADMIN, UserRole::EMPLOYEE], true));
        Gate::define('document:delete_any', fn (User $user) => $user->role === UserRole::ADMIN);
    }
}
