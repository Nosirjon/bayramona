<?php

namespace App\Http\Controllers\Api\VendorCrm;

use App\Http\Controllers\Api\Concerns\ResolvesVendor;
use App\Http\Controllers\Controller;
use App\Services\VendorCrm\CalendarService;
use App\Support\ApiResponse;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CalendarController extends Controller
{
    use ResolvesVendor;

    public function __construct(private readonly CalendarService $calendar)
    {
    }

    public function index(Request $request): JsonResponse
    {
        $vendor = $this->vendorFor($request->user());
        if ($vendor instanceof JsonResponse) {
            return $vendor;
        }

        $data = $request->validate([
            'month' => ['nullable', 'date_format:Y-m'],
            'from' => ['nullable', 'date_format:Y-m-d'],
            'to' => ['nullable', 'date_format:Y-m-d'],
        ]);

        if (! empty($data['from']) && ! empty($data['to'])) {
            $from = Carbon::createFromFormat('Y-m-d', $data['from'])->startOfDay();
            $to = Carbon::createFromFormat('Y-m-d', $data['to'])->startOfDay();
        } else {
            $month = Carbon::createFromFormat('Y-m', $data['month'] ?? now()->format('Y-m'))->startOfMonth();
            $from = $month->copy()->startOfMonth();
            $to = $month->copy()->endOfMonth();
        }

        if ($from->gt($to) || $from->diffInDays($to) > 62) {
            return ApiResponse::fail('validation', __('api.validation'), 422);
        }

        return ApiResponse::ok([
            'from' => $from->toDateString(),
            'to' => $to->toDateString(),
            'days' => $this->calendar->month($vendor, $from, $to),
        ]);
    }

    public function block(Request $request): JsonResponse
    {
        $vendor = $this->vendorFor($request->user());
        if ($vendor instanceof JsonResponse) {
            return $vendor;
        }

        $data = $request->validate([
            'date' => ['required', 'date_format:Y-m-d'],
            'note' => ['nullable', 'string', 'max:255'],
        ]);

        $row = $this->calendar->block($vendor, $data['date'], $data['note'] ?? null);

        return ApiResponse::ok(['blocked' => $row->toApi()]);
    }

    public function unblock(Request $request): JsonResponse
    {
        $vendor = $this->vendorFor($request->user());
        if ($vendor instanceof JsonResponse) {
            return $vendor;
        }

        $data = $request->validate([
            'date' => ['required', 'date_format:Y-m-d'],
        ]);

        $this->calendar->unblock($vendor, $data['date']);

        return ApiResponse::ok(['deleted' => true, 'date' => $data['date']]);
    }
}
