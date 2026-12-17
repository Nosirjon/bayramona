<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\City;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;

class CityController extends Controller
{
    public function index(): JsonResponse
    {
        return ApiResponse::ok([
            'cities' => City::query()->active()->ordered()->get()->map->toApi()->values(),
        ]);
    }
}
