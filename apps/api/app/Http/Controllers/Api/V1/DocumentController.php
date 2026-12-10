<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\DocumentStoreRequest;
use App\Http\Resources\Api\V1\DocumentResource;
use App\Models\Document;
use Illuminate\Http\JsonResponse;

class DocumentController extends Controller
{
    public function index(): JsonResponse
    {
        $documents = Document::with(['category', 'uploadedBy'])
            ->orderByDesc('created_at')
            ->paginate(20);

        return DocumentResource::collection($documents)
            ->response()
            ->setStatusCode(200);
    }

    public function store(DocumentStoreRequest $request): JsonResponse
    {
        $this->authorize('document:upload');

        $document = Document::create(array_merge(
            $request->validated(),
            ['uploaded_by_id' => $request->user()->id]
        ));

        $document->load(['category', 'uploadedBy']);

        return (new DocumentResource($document))
            ->response()
            ->setStatusCode(201);
    }

    public function show(Document $document): JsonResponse
    {
        $document->load(['category', 'uploadedBy']);

        return (new DocumentResource($document))
            ->response()
            ->setStatusCode(200);
    }

    public function destroy(Document $document): JsonResponse
    {
        $this->authorize('delete', $document);

        $document->delete();

        return response()->json(null, 204);
    }
}
