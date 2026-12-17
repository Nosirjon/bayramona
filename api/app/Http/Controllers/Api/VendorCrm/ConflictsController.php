<?php

namespace App\Http\Controllers\Api\VendorCrm;

use App\Http\Controllers\Api\Concerns\ResolvesVendor;
use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\Service;
use App\Services\VendorCrm\ConflictService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Orders that clash with a date and time the vendor is about to save. */
class ConflictsController extends Controller
{
    use ResolvesVendor;

    public function __invoke(Request $request, ConflictService $conflicts): JsonResponse
    {
        $vendor = $this->vendorFor($request->user());
        if ($vendor instanceof JsonResponse) {
            return $vendor;
        }

        $data = $request->validate([
            'date' => ['required', 'date_format:Y-m-d'],
            'time' => ['nullable', 'date_format:H:i'],
            'end_time' => ['nullable', 'date_format:H:i'],
            'hours' => ['nullable', 'integer', 'min:1', 'max:24'],
            'service_slug' => ['nullable', 'string', 'max:160'],
            'order_id' => ['nullable', 'integer'],
        ]);

        $order = isset($data['order_id'])
            ? Order::query()->where('vendor_id', $vendor->id)->find($data['order_id'])
            : null;
        $service = $order?->service ?? Service::query()
            ->where('vendor_id', $vendor->id)
            ->where('slug', (string) ($data['service_slug'] ?? ''))
            ->first();

        return ApiResponse::ok(['conflicts' => $conflicts->check(
            $vendor,
            $service,
            $data['date'],
            $data['time'] ?? null,
            $data['end_time'] ?? null,
            isset($data['hours']) ? (int) $data['hours'] : null,
            $order?->id,
        )]);
    }
}
