<?php

namespace App\Models;

use Database\Factories\EventFactory;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class Event extends Model
{
    /** @use HasFactory<EventFactory> */
    use HasFactory, HasUlids;

    protected $fillable = [
        'title',
        'description',
        'location',
        'starts_at',
        'ends_at',
        'department_id',
        'created_by_id',
    ];

    protected function casts(): array
    {
        return [
            'starts_at' => 'datetime',
            'ends_at' => 'datetime',
        ];
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by_id');
    }

    public function department(): BelongsTo
    {
        return $this->belongsTo(Department::class);
    }

    public function attendees(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'event_rsvps', 'event_id', 'user_id')
            ->withPivot('status')
            ->withTimestamps();
    }

    public function isGoingFor(?User $user): bool
    {
        if (! $user) {
            return false;
        }

        if ($this->relationLoaded('attendees')) {
            return $this->attendees->contains(
                fn (User $attendee) => $attendee->is($user) && $attendee->pivot->status === 'going'
            );
        }

        return $this->attendees()
            ->whereKey($user->id)
            ->wherePivot('status', 'going')
            ->exists();
    }
}
