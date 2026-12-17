<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Vendor;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;

class VendorController extends Controller
{
    public function show(string $slug): JsonResponse
    {
        $vendor = Vendor::query()
            ->where('is_active', true)
            ->where('slug', $slug)
            ->first();

        if (! $vendor) {
            return ApiResponse::fail('not_found', __('api.not_found'), 404);
        }

        $services = $vendor->services()
            ->active()
            ->with(['vendor', 'category'])
            ->orderByDesc('view_count')
            ->get()
            ->map->toApi()
            ->values();

        return ApiResponse::ok([
            'vendor' => $vendor->toApi(),
            'services' => $services,
        ]);
    }
}
