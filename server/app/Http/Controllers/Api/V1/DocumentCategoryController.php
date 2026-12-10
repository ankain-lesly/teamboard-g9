<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\DocumentCategoryStoreRequest;
use App\Http\Resources\Api\V1\DocumentCategoryResource;
use App\Models\DocumentCategory;
use Illuminate\Http\JsonResponse;

class DocumentCategoryController extends Controller
{
    public function index(): JsonResponse
    {
        $categories = DocumentCategory::orderBy('name')->paginate(20);

        return DocumentCategoryResource::collection($categories)
            ->response()
            ->setStatusCode(200);
    }

    public function store(DocumentCategoryStoreRequest $request): JsonResponse
    {
        $this->authorize('employee:manage');

        $category = DocumentCategory::create($request->validated());

        return (new DocumentCategoryResource($category))
            ->response()
            ->setStatusCode(201);
    }
}
