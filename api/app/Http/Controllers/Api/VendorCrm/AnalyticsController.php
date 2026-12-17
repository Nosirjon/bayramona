<?php

namespace App\Http\Controllers\Api\VendorCrm;

use App\Http\Controllers\Api\Concerns\ResolvesVendor;
use App\Http\Controllers\Controller;
use App\Services\VendorCrm\AnalyticsService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class AnalyticsController extends Controller
{
    use ResolvesVendor;

    public function __invoke(Request $request, AnalyticsService $analytics): JsonResponse
    {
        $vendor = $this->vendorFor($request->user());
        if ($vendor instanceof JsonResponse) {
            return $vendor;
        }

        $data = $request->validate(['period' => ['nullable', Rule::in(AnalyticsService::PERIODS)]]);

        return ApiResponse::ok(['analytics' => $analytics->summary($vendor, $data['period'] ?? 'month')]);
    }
}
