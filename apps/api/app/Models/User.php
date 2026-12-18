<?php

namespace App\Models;

use App\Enums\UserRole;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

/**
 * @property string $id
 * @property string $username
 * @property string $email
 * @property UserRole $role
 * @property bool $is_active
 */
class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasApiTokens, HasFactory, HasUlids, Notifiable;

    protected $fillable = [
        'username',
        'email',
        'password',
        'role',
        'is_active',
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'role' => UserRole::class,
            'is_active' => 'boolean',
        ];
    }

    public function profile(): HasOne
    {
        return $this->hasOne(EmployeeProfile::class);
    }

    public function announcements(): HasMany
    {
        return $this->hasMany(Announcement::class, 'author_id');
    }

    public function documents(): HasMany
    {
        return $this->hasMany(Document::class, 'uploaded_by_id');
    }

    public function headedDepartments(): HasMany
    {
        return $this->hasMany(Department::class, 'head_id');
    }

    public function hasAdminAccess(): bool
    {
        return $this->role === UserRole::ADMIN;
    }

    public function isDepartmentHead(): bool
    {
        if ($this->relationLoaded('headedDepartments')) {
            return $this->headedDepartments->isNotEmpty();
        }

        return $this->headedDepartments()->exists();
    }

    public function canCreateEvents(): bool
    {
        return $this->hasAdminAccess()
            || ($this->role === UserRole::EMPLOYEE && $this->isDepartmentHead());
    }

    public function canManageDepartmentHeads(): bool
    {
        if ($this->hasAdminAccess()) {
            return true;
        }

        return $this->headedDepartments()
            ->where('name', 'Human Resources')
            ->exists();
    }

    public function canSwitchRoles(): bool
    {
        return $this->hasAdminAccess() || $this->role === UserRole::EMPLOYEE;
    }

    /** @return array<int, string> */
    public function switchableRoles(): array
    {
        if ($this->hasAdminAccess()) {
            return [
                UserRole::ADMIN->value,
                UserRole::EMPLOYEE->value,
                UserRole::VIEWER->value,
            ];
        }

        if ($this->role === UserRole::EMPLOYEE) {
            return [
                UserRole::EMPLOYEE->value,
                UserRole::VIEWER->value,
            ];
        }

        return [];
    }
}
