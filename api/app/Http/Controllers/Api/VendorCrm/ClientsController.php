<?php

namespace App\Http\Controllers\Api\VendorCrm;

use App\Http\Controllers\Api\Concerns\ResolvesVendor;
use App\Http\Controllers\Controller;
use App\Services\VendorCrm\ClientsService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ClientsController extends Controller
{
    use ResolvesVendor;

    public function __construct(private readonly ClientsService $clients)
    {
    }

    public function __invoke(Request $request): JsonResponse
    {
        $vendor = $this->vendorFor($request->user());
        if ($vendor instanceof JsonResponse) {
            return $vendor;
        }

        return ApiResponse::ok([
            'clients' => $this->clients->list($vendor),
        ]);
    }
}
