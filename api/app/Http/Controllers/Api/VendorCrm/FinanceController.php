<?php

namespace App\Http\Controllers\Api\VendorCrm;

use App\Http\Controllers\Api\Concerns\ResolvesVendor;
use App\Http\Controllers\Controller;
use App\Services\VendorCrm\FinanceService;
use App\Support\ApiResponse;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class FinanceController extends Controller
{
    use ResolvesVendor;

    public function __construct(private readonly FinanceService $finance)
    {
    }

    public function __invoke(Request $request): JsonResponse
    {
        $vendor = $this->vendorFor($request->user());
        if ($vendor instanceof JsonResponse) {
            return $vendor;
        }

        $data = $request->validate([
            'month' => ['nullable', 'date_format:Y-m'],
        ]);

        $month = ! empty($data['month'])
            ? Carbon::createFromFormat('Y-m', $data['month'])->startOfMonth()
            : now()->startOfMonth();

        return ApiResponse::ok([
            'finance' => $this->finance->summary($vendor, $month),
        ]);
    }
}
