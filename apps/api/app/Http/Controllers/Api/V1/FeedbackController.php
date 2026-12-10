<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\FeedbackStoreRequest;
use App\Http\Resources\Api\V1\FeedbackResource;
use App\Models\Feedback;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class FeedbackController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $perPage = min(max($request->integer('per_page', 50), 1), 100);

        $entries = Feedback::query()
            ->orderByDesc('created_at')
            ->paginate($perPage);

        return FeedbackResource::collection($entries)
            ->response()
            ->setStatusCode(200);
    }

    public function store(FeedbackStoreRequest $request): JsonResponse
    {
        $entry = Feedback::create(array_merge(
            $request->validated(),
            ['submitted_by_id' => $request->user()->id]
        ));

        return (new FeedbackResource($entry))
            ->response()
            ->setStatusCode(201);
    }
}
