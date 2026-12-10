<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\AnnouncementPinRequest;
use App\Http\Requests\Api\V1\AnnouncementStoreRequest;
use App\Http\Resources\Api\V1\AnnouncementResource;
use App\Models\Announcement;
use Illuminate\Http\JsonResponse;

class AnnouncementController extends Controller
{
    public function index(): JsonResponse
    {
        $announcements = Announcement::with(['author', 'department'])
            ->orderByDesc('is_pinned')
            ->orderByDesc('created_at')
            ->paginate(20);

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

        $announcement->load(['author', 'department']);

        return (new AnnouncementResource($announcement))
            ->response()
            ->setStatusCode(201);
    }

    public function show(Announcement $announcement): JsonResponse
    {
        $announcement->load(['author', 'department']);

        return (new AnnouncementResource($announcement))
            ->response()
            ->setStatusCode(200);
    }

    public function update(AnnouncementStoreRequest $request, Announcement $announcement): JsonResponse
    {
        $this->authorize('update', $announcement);

        $announcement->update($request->validated());
        $announcement->load(['author', 'department']);

        return (new AnnouncementResource($announcement))
            ->response()
            ->setStatusCode(200);
    }

    public function destroy(Announcement $announcement): JsonResponse
    {
        $this->authorize('delete', $announcement);

        $announcement->delete();

        return response()->json(null, 204);
    }

    public function pin(AnnouncementPinRequest $request, Announcement $announcement): JsonResponse
    {
        $this->authorize('announcement:pin');

        $announcement->update(['is_pinned' => $request->boolean('is_pinned')]);
        $announcement->load(['author', 'department']);

        return (new AnnouncementResource($announcement))
            ->response()
            ->setStatusCode(200);
    }
}
