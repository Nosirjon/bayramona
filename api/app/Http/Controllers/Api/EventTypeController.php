<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\EventType;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;

class EventTypeController extends Controller
{
    public function index(): JsonResponse
    {
        return ApiResponse::ok([
            'event_types' => EventType::query()->active()->ordered()->get()->map->toApi()->values(),
        ]);
    }
}
