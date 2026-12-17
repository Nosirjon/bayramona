<?php

namespace App\Http\Controllers\Api\Concerns;

use App\Models\User;
use App\Models\Vendor;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;

trait ResolvesVendor
{
    protected function vendorFor(?User $user): Vendor|JsonResponse
    {
        if (! $user || $user->role !== User::ROLE_VENDOR) {
            return ApiResponse::fail('vendor_only', __('api.vendor_only'), 403);
        }

        $vendor = Vendor::ensureForUser($user);
        if (! $vendor) {
            return ApiResponse::fail('no_vendor', __('api.no_vendor'), 422);
        }

        return $vendor;
    }
}
