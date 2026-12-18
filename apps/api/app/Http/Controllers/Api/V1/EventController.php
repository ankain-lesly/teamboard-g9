<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\EventRsvpRequest;
use App\Http\Requests\Api\V1\EventStoreRequest;
use App\Http\Requests\Api\V1\EventUpdateRequest;
use App\Http\Resources\Api\V1\EventResource;
use App\Models\Event;
use App\Models\User;
use App\Services\ActivityLogger;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class EventController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'filter' => ['sometimes', 'string', 'in:upcoming,past,all'],
            'search' => ['sometimes', 'string', 'max:255'],
            'department_id' => ['sometimes', 'string'],
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:100'],
        ]);

        $filter = $validated['filter'] ?? 'upcoming';
        $departmentId = $validated['department_id'] ?? '';
        $search = trim($validated['search'] ?? '');
        $perPage = min(max((int) ($validated['per_page'] ?? 20), 1), 100);
        $user = $request->user();
        $user->loadMissing('headedDepartments');
        $query = $this->eventQuery($user);

        if ($filter === 'upcoming') {
            $query->where('starts_at', '>=', now());
        } elseif ($filter === 'past') {
            $query->where('starts_at', '<', now());
        }

        if ($departmentId === 'company-wide') {
            $query->whereNull('department_id');
        } elseif ($departmentId !== '' && $departmentId !== 'all') {
            validator(
                ['department_id' => $departmentId],
                ['department_id' => ['ulid', 'exists:departments,id']]
            )->validate();
            $query->where('department_id', $departmentId);
        }

        if ($search !== '') {
            $needle = '%'.mb_strtolower($search).'%';
            $query->where(function (Builder $builder) use ($needle): void {
                $builder->whereRaw('LOWER(title) LIKE ?', [$needle])
                    ->orWhereRaw('LOWER(description) LIKE ?', [$needle])
                    ->orWhereRaw('LOWER(location) LIKE ?', [$needle]);
            });
        }

        $direction = $filter === 'past' ? 'desc' : 'asc';
        $events = $query->orderBy('starts_at', $direction)->paginate($perPage);

        return EventResource::collection($events)
            ->response()
            ->setStatusCode(200);
    }

    public function store(EventStoreRequest $request): JsonResponse
    {
        $this->authorize('create', Event::class);

        $event = Event::create([
            ...$request->validated(),
            'created_by_id' => $request->user()->id,
        ]);

        $this->loadEventResponseData($event, $request->user());

        ActivityLogger::log(
            $request->user(),
            $event->department_id,
            'event.created',
            ($request->user()->profile?->first_name ?? $request->user()->email).' created event '.$event->title,
            Event::class,
            $event->id,
        );

        return (new EventResource($event))
            ->response()
            ->setStatusCode(201);
    }

    public function show(Request $request, Event $event): JsonResponse
    {
        $this->loadEventResponseData($event, $request->user());

        return (new EventResource($event))
            ->response()
            ->setStatusCode(200);
    }

    public function update(EventUpdateRequest $request, Event $event): JsonResponse
    {
        $this->authorize('update', $event);
        $oldTitle = $event->title;
        $event->update($request->validated());
        $this->loadEventResponseData($event, $request->user());

        ActivityLogger::log(
            $request->user(),
            $event->department_id,
            'event.updated',
            ($request->user()->profile?->first_name ?? $request->user()->email).' updated event '.$event->title,
            Event::class,
            $event->id,
            ['old_title' => $oldTitle, 'new_title' => $event->title],
        );

        return (new EventResource($event))
            ->response()
            ->setStatusCode(200);
    }

    public function destroy(Event $event): JsonResponse
    {
        $this->authorize('delete', $event);
        $actor = request()->user();
        ActivityLogger::log(
            $actor,
            $event->department_id,
            'event.deleted',
            ($actor->profile?->first_name ?? $actor->email).' deleted event '.$event->title,
            Event::class,
            $event->id,
        );
        $event->delete();

        return response()->json(null, 204);
    }

    public function rsvp(EventRsvpRequest $request, Event $event): JsonResponse
    {
        $event->attendees()->syncWithoutDetaching([
            $request->user()->id => ['status' => $request->validated('status')],
        ]);
        $this->loadEventResponseData($event, $request->user());

        return (new EventResource($event))
            ->response()
            ->setStatusCode(200);
    }

    private function eventQuery(User $user): Builder
    {
        return Event::query()
            ->with(['department', 'creator.profile'])
            ->withCount([
                'attendees as attendees_count' => fn ($query) => $query->where('event_rsvps.status', 'going'),
            ])
            ->with([
                'attendees' => fn ($query) => $query->where('users.id', $user->id),
            ]);
    }

    private function loadEventResponseData(Event $event, User $user): void
    {
        $user->loadMissing('headedDepartments');
        $event->load(['department', 'creator.profile']);
        $event->loadCount([
            'attendees as attendees_count' => fn ($query) => $query->where('event_rsvps.status', 'going'),
        ]);
        $event->load([
            'attendees' => fn ($query) => $query->where('users.id', $user->id),
        ]);
    }
}
