<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\DocumentCategoryStoreRequest;
use App\Http\Resources\Api\V1\DocumentCategoryResource;
use App\Models\DocumentCategory;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DocumentCategoryController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $perPage = min(max($request->integer('per_page', 20), 1), 100);

        $categories = DocumentCategory::query()
            ->withCount('documents')
            ->orderBy('name')
            ->paginate($perPage);

        return DocumentCategoryResource::collection($categories)
            ->response()
            ->setStatusCode(200);
    }

    public function store(DocumentCategoryStoreRequest $request): JsonResponse
    {
        $this->authorize('employee:manage');

        $category = DocumentCategory::create($request->validated());
        $category->loadCount('documents');

        return (new DocumentCategoryResource($category))
            ->response()
            ->setStatusCode(201);
    }
}
