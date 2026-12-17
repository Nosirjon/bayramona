<?php

namespace App\Http\Controllers\Api\VendorCrm;

use App\Http\Controllers\Api\Concerns\ResolvesVendor;
use App\Http\Controllers\Controller;
use App\Models\CrmProfile;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** CRM profiles (funnel stages, request fields, wording) the vendor's cabinet adapts itself to. */
class ProfilesController extends Controller
{
    use ResolvesVendor;

    public function __invoke(Request $request): JsonResponse
    {
        $vendor = $this->vendorFor($request->user());
        if ($vendor instanceof JsonResponse) {
            return $vendor;
        }

        CrmProfile::syncCatalogue();

        return ApiResponse::ok([
            'profiles' => CrmProfile::query()->active()->ordered()->get()->map->toApi()->values(),
            // The vendor's public request link lives at /{locale}/b/{slug} on the site.
            'vendor' => ['slug' => $vendor->slug, 'name' => $vendor->name],
            // Always automatic: each service follows its category. Read by older versions of the app.
            'types' => [],
        ]);
    }

    /**
     * Types are no longer chosen: they follow the services. Kept because installed versions of
     * the app still have the old picker; it is told that everything is automatic.
     */
    public function update(Request $request): JsonResponse
    {
        $vendor = $this->vendorFor($request->user());
        if ($vendor instanceof JsonResponse) {
            return $vendor;
        }

        return ApiResponse::ok(['types' => []]);
    }
}
