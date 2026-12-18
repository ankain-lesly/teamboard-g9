<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\DocumentStoreRequest;
use App\Http\Resources\Api\V1\DocumentResource;
use App\Models\Document;
use App\Services\ActivityLogger;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DocumentController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $perPage = min(max($request->integer('per_page', 20), 1), 100);
        $search = trim((string) $request->query('search', ''));
        $categoryId = trim((string) $request->query('category_id', ''));
        $mimeType = strtolower(trim((string) $request->query('mime_type', '')));

        $query = Document::query()->with(['category', 'uploadedBy.profile']);

        if ($categoryId !== '' && $categoryId !== 'all') {
            $query->where('category_id', $categoryId);
        }

        if ($mimeType !== '' && $mimeType !== 'all') {
            if ($mimeType === 'pdf') {
                $query->whereRaw('LOWER(mime_type) LIKE ?', ['%pdf%']);
            } elseif ($mimeType === 'sheet') {
                $query->where(fn ($q) => $q->whereRaw('LOWER(mime_type) LIKE ?', ['%spreadsheet%'])
                    ->orWhereRaw('LOWER(mime_type) LIKE ?', ['%csv%'])
                    ->orWhereRaw('LOWER(mime_type) LIKE ?', ['%excel%']));
            } elseif ($mimeType === 'doc') {
                $query->where(fn ($q) => $q->whereRaw('LOWER(mime_type) LIKE ?', ['%wordprocessing%'])
                    ->orWhereRaw('LOWER(mime_type) LIKE ?', ['%msword%'])
                    ->orWhereRaw('LOWER(mime_type) LIKE ?', ['%text/plain%']));
            } elseif ($mimeType === 'image') {
                $query->whereRaw('LOWER(mime_type) LIKE ?', ['image/%']);
            }
        }

        if ($search !== '') {
            $needle = '%'.mb_strtolower($search).'%';
            $query->where(function ($q) use ($needle) {
                $q->whereRaw('LOWER(title) LIKE ?', [$needle])
                    ->orWhereRaw('LOWER(file_name) LIKE ?', [$needle])
                    ->orWhereHas('category', fn ($c) => $c->whereRaw('LOWER(name) LIKE ?', [$needle]));
            });
        }

        $documents = $query
            ->orderByDesc('created_at')
            ->paginate($perPage);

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

        $document->load(['category', 'uploadedBy.profile']);

        ActivityLogger::log(
            $request->user(),
            $request->user()->profile?->department_id,
            'document.uploaded',
            ($request->user()->profile?->first_name ?? $request->user()->email).' uploaded document '.$document->title,
            Document::class,
            $document->id,
        );

        return (new DocumentResource($document))
            ->response()
            ->setStatusCode(201);
    }

    public function show(Document $document): JsonResponse
    {
        $document->load(['category', 'uploadedBy.profile']);

        return (new DocumentResource($document))
            ->response()
            ->setStatusCode(200);
    }

    public function destroy(Document $document): JsonResponse
    {
        $this->authorize('delete', $document);
        $actor = request()->user();
        $departmentId = $document->uploadedBy?->profile?->department_id;
        ActivityLogger::log(
            $actor,
            $departmentId,
            'document.deleted',
            ($actor->profile?->first_name ?? $actor->email).' deleted document '.$document->title,
            Document::class,
            $document->id,
        );
        $document->delete();

        return response()->json(null, 204);
    }
}
