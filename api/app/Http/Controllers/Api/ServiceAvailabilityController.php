<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Service;
use App\Services\VendorCrm\CalendarService;
use App\Support\ApiResponse;
use Carbon\Carbon;
use Carbon\CarbonPeriod;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ServiceAvailabilityController extends Controller
{
    public function __construct(private readonly CalendarService $calendar)
    {
    }

    public function __invoke(Request $request, string $slug): JsonResponse
    {
        $service = Service::publishedBySlug($slug);
        if (! $service || ! $service->vendor) {
            return ApiResponse::fail('not_found', __('api.not_found'), 404);
        }

        $data = $request->validate([
            'month' => ['nullable', 'date_format:Y-m'],
        ]);

        $month = Carbon::createFromFormat('Y-m', $data['month'] ?? now()->format('Y-m'))->startOfMonth();
        $from = $month->copy()->startOfMonth();
        $to = $month->copy()->endOfMonth();

        $closed = $this->calendar->closedDates($service->vendor, $from, $to, $service);
        $weekdayClosed = [];
        foreach (CarbonPeriod::create($from, $to) as $day) {
            $key = $day->format('Y-m-d');
            if (! $service->isDateBookable($key) && ! in_array($key, $closed, true)) {
                $weekdayClosed[] = $key;
            }
        }

        return ApiResponse::ok([
            'month' => $month->format('Y-m'),
            'closed_dates' => array_values(array_unique([...$closed, ...$weekdayClosed])),
            'blocked_or_busy' => $closed,
        ]);
    }
}
