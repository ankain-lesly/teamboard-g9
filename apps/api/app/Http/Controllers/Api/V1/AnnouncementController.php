<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\AnnouncementPinRequest;
use App\Http\Requests\Api\V1\AnnouncementStoreRequest;
use App\Http\Resources\Api\V1\AnnouncementResource;
use App\Models\Announcement;
use App\Services\ActivityLogger;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AnnouncementController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $perPage = min(max($request->integer('per_page', 20), 1), 100);
        $search = trim((string) $request->query('search', ''));
        $departmentId = trim((string) $request->query('department_id', ''));

        $query = Announcement::query()->with(['author.profile', 'department']);

        if ($departmentId === 'company-wide') {
            $query->whereNull('department_id');
        } elseif ($departmentId !== '' && $departmentId !== 'all') {
            $query->where('department_id', $departmentId);
        }

        if ($request->filled('pinned_only')) {
            $pinnedOnly = filter_var($request->query('pinned_only'), FILTER_VALIDATE_BOOLEAN);
            if ($pinnedOnly) {
                $query->where('is_pinned', true);
            }
        }

        if ($search !== '') {
            $needle = '%'.mb_strtolower($search).'%';
            $query->where(function ($q) use ($needle) {
                $q->whereRaw('LOWER(title) LIKE ?', [$needle])
                    ->orWhereRaw('LOWER(content) LIKE ?', [$needle])
                    ->orWhereHas('author', fn ($a) => $a->whereRaw('LOWER(email) LIKE ?', [$needle])
                        ->orWhereHas('profile', fn ($p) => $p->whereRaw('LOWER(first_name) LIKE ?', [$needle])
                            ->orWhereRaw('LOWER(last_name) LIKE ?', [$needle])));
            });
        }

        $announcements = $query
            ->orderByDesc('is_pinned')
            ->orderByDesc('created_at')
            ->paginate($perPage);

        return AnnouncementResource::collection($announcements)
            ->response()
            ->setStatusCode(200);
    }

    public function store(AnnouncementStoreRequest $request): JsonResponse
    {
        $this->authorize('announcement:create');

        $announcement = Announcement::create(array_merge(
            $request->validated(),
            [
                'is_pinned' => false,
                'author_id' => $request->user()->id,
            ]
        ));

        $announcement->load(['author.profile', 'department']);

        ActivityLogger::log(
            $request->user(),
            $announcement->department_id,
            'announcement.created',
            ($request->user()->profile?->first_name ?? $request->user()->email).' created announcement '.$announcement->title,
            Announcement::class,
            $announcement->id,
        );

        return (new AnnouncementResource($announcement))
            ->response()
            ->setStatusCode(201);
    }

    public function show(Announcement $announcement): JsonResponse
    {
        $announcement->load(['author.profile', 'department']);

        return (new AnnouncementResource($announcement))
            ->response()
            ->setStatusCode(200);
    }

    public function update(AnnouncementStoreRequest $request, Announcement $announcement): JsonResponse
    {
        $this->authorize('update', $announcement);
        $oldTitle = $announcement->title;
        $announcement->update($request->validated());
        $announcement->load(['author.profile', 'department']);

        ActivityLogger::log(
            $request->user(),
            $announcement->department_id,
            'announcement.updated',
            ($request->user()->profile?->first_name ?? $request->user()->email).' updated announcement '.$announcement->title,
            Announcement::class,
            $announcement->id,
            ['old_title' => $oldTitle, 'new_title' => $announcement->title],
        );

        return (new AnnouncementResource($announcement))
            ->response()
            ->setStatusCode(200);
    }

    public function destroy(Announcement $announcement): JsonResponse
    {
        $this->authorize('delete', $announcement);
        $actor = request()->user();
        ActivityLogger::log(
            $actor,
            $announcement->department_id,
            'announcement.deleted',
            ($actor->profile?->first_name ?? $actor->email).' deleted announcement '.$announcement->title,
            Announcement::class,
            $announcement->id,
        );
        $announcement->delete();

        return response()->json(null, 204);
    }

    public function pin(AnnouncementPinRequest $request, Announcement $announcement): JsonResponse
    {
        $this->authorize('announcement:pin');
        $oldPinned = $announcement->is_pinned;
        $announcement->update(['is_pinned' => $request->boolean('is_pinned')]);
        $announcement->load(['author.profile', 'department']);

        ActivityLogger::log(
            $request->user(),
            $announcement->department_id,
            'announcement.pinned',
            ($request->user()->profile?->first_name ?? $request->user()->email).' changed pin status for '.$announcement->title,
            Announcement::class,
            $announcement->id,
            ['old_is_pinned' => $oldPinned, 'new_is_pinned' => $announcement->is_pinned],
        );

        return (new AnnouncementResource($announcement))
            ->response()
            ->setStatusCode(200);
    }
}
