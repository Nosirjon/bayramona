<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;

class CategoryController extends Controller
{
    public function index(): JsonResponse
    {
        return ApiResponse::ok([
            'categories' => Category::query()->active()->ordered()->get()->map->toApi()->values(),
        ]);
    }

    public function show(string $slug): JsonResponse
    {
        $category = Category::query()
            ->active()
            ->where(fn ($query) => $query->where('slug', $slug)->orWhere('code', $slug))
            ->first();

        if (! $category) {
            return ApiResponse::fail('not_found', __('api.not_found'), 404);
        }

        return ApiResponse::ok(['category' => $category->toApi()]);
    }
}
