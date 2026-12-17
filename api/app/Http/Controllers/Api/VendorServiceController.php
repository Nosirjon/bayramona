<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\City;
use App\Models\Service;
use App\Models\User;
use App\Models\Vendor;
use App\Support\ApiResponse;
use App\Support\Media;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class VendorServiceController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $vendor = $this->vendorFor($request->user());
        if ($vendor instanceof JsonResponse) {
            return $vendor;
        }

        $services = $vendor->services()->with(['vendor', 'category'])->latest()->get()->map->toVendorApi()->values();

        return ApiResponse::ok([
            'services' => $services,
            'can_create' => $this->canCreate($vendor),
            'can_feature' => $vendor->canFeatureServices(),
            'feature_expires_at' => $vendor->canFeatureServices() ? $vendor->featureExpiresAt()?->toIso8601String() : null,
            'limits' => $this->limits($vendor),
        ]);
    }

    public function show(Request $request, string $slug): JsonResponse
    {
        $vendor = $this->vendorFor($request->user());
        if ($vendor instanceof JsonResponse) {
            return $vendor;
        }

        $service = $this->owned($vendor, $slug);
        if (! $service) {
            return ApiResponse::fail('not_found', __('api.not_found'), 404);
        }

        return ApiResponse::ok(['service' => $service->toVendorApi()]);
    }

    public function store(Request $request): JsonResponse
    {
        $vendor = $this->vendorFor($request->user());
        if ($vendor instanceof JsonResponse) {
            return $vendor;
        }

        if (! $this->canCreate($vendor)) {
            return ApiResponse::fail('service_limit', __('api.service_limit'), 422);
        }

        $service = Service::query()->create($this->payload($request, $vendor));

        return ApiResponse::ok(['service' => $service->fresh(['vendor', 'category'])->toVendorApi()], 201);
    }

    public function update(Request $request, string $slug): JsonResponse
    {
        $vendor = $this->vendorFor($request->user());
        if ($vendor instanceof JsonResponse) {
            return $vendor;
        }

        $service = $this->owned($vendor, $slug);
        if (! $service) {
            return ApiResponse::fail('not_found', __('api.not_found'), 404);
        }

        $service->update($this->payload($request, $vendor, $service));

        return ApiResponse::ok(['service' => $service->fresh(['vendor', 'category'])->toVendorApi()]);
    }

    public function feature(Request $request, string $slug): JsonResponse
    {
        $vendor = $this->vendorFor($request->user());
        if ($vendor instanceof JsonResponse) {
            return $vendor;
        }

        if (! $vendor->canFeatureServices()) {
            return ApiResponse::fail('feature_not_available', __('api.feature_not_available'), 422);
        }

        $service = $this->owned($vendor, $slug);
        if (! $service) {
            return ApiResponse::fail('not_found', __('api.not_found'), 404);
        }

        $featured = $request->boolean('featured');
        if ($featured && ! $service->is_featured) {
            $slots = $vendor->featuredSlots();
            if ($vendor->featuredUsed() >= $slots) {
                return ApiResponse::fail('feature_slots_full', __('api.feature_slots_full'), 422);
            }
        }

        $service->update([
            'is_featured' => $featured,
            'featured_until' => $featured ? $vendor->featureExpiresAt() : null,
        ]);

        return ApiResponse::ok([
            'service' => $service->fresh(['vendor', 'category'])->toVendorApi(),
            'can_feature' => true,
            'feature_expires_at' => $vendor->featureExpiresAt()?->toIso8601String(),
            'feature_slots' => [
                'used' => $vendor->featuredUsed(),
                'max' => $vendor->featuredSlots() === PHP_INT_MAX ? 0 : $vendor->featuredSlots(),
                'unlimited' => $vendor->featuredSlots() === PHP_INT_MAX,
            ],
        ]);
    }

    public function destroy(Request $request, string $slug): JsonResponse
    {
        $vendor = $this->vendorFor($request->user());
        if ($vendor instanceof JsonResponse) {
            return $vendor;
        }

        $service = $this->owned($vendor, $slug);
        if (! $service) {
            return ApiResponse::fail('not_found', __('api.not_found'), 404);
        }

        foreach ([...($service->images ?? []), ...($service->videos ?? [])] as $path) {
            Media::deleteIfStored($path);
        }

        $service->delete();

        return ApiResponse::ok(['deleted' => true]);
    }

    /**
     * @return array<string, mixed>
     */
    private function payload(Request $request, Vendor $vendor, ?Service $service = null): array
    {
        $data = $request->validate([
            'title' => ['required', 'string', 'max:160'],
            'description' => ['required', 'string', 'max:4000'],
            'additional_info' => ['nullable', 'string', 'max:4000'],
            'category' => ['required', 'string', 'max:80'],
            'city' => ['required', City::rule()],
            'price' => ['nullable', 'integer', 'min:0'],
            'price_negotiable' => ['sometimes', 'boolean'],
            'service_type' => ['required', Rule::in(array_keys(Service::TYPES))],
            'booking_method' => ['required', Rule::in(array_keys(Service::BOOKING))],
            'phone' => ['nullable', 'string', 'max:32'],
            'min_quantity' => ['nullable', 'integer', 'min:1', 'max:5000'],
            'max_quantity' => ['nullable', 'integer', 'min:1', 'max:5000'],
            'requires_date' => ['sometimes', 'boolean'],
            'advance_booking_days' => ['nullable', 'integer', 'min:0', 'max:365'],
            'available_days' => ['nullable', 'array'],
            'available_days.*' => ['integer', 'min:0', 'max:6'],
            'available_from' => ['nullable', 'date_format:H:i'],
            'available_to' => ['nullable', 'date_format:H:i'],
            'instagram' => ['nullable', 'string', 'max:180'],
            'telegram' => ['nullable', 'string', 'max:80'],
            'whatsapp' => ['nullable', 'string', 'max:32'],
            'latitude' => ['nullable', 'numeric', 'between:-90,90'],
            'longitude' => ['nullable', 'numeric', 'between:-180,180'],
            'images' => ['nullable', 'array', 'max:'.Service::MAX_IMAGES],
            'images.*' => ['nullable'],
            'keep_images' => ['nullable', 'array'],
            'keep_images.*' => ['nullable', 'string'],
            'cover_focus_x' => ['nullable', 'numeric', 'min:0', 'max:100'],
            'cover_focus_y' => ['nullable', 'numeric', 'min:0', 'max:100'],
            'videos' => ['nullable', 'array', 'max:'.Service::MAX_VIDEOS],
            'videos.*' => ['nullable'],
            'keep_videos' => ['nullable', 'array'],
            'keep_videos.*' => ['nullable', 'string'],
        ]);

        $category = Category::query()
            ->active()
            ->where(function ($query) use ($data) {
                $query->where('slug', $data['category'])
                    ->orWhere('code', $data['category']);
            })
            ->first();

        if (! $category) {
            throw ValidationException::withMessages([
                'category' => __('api.not_found'),
            ]);
        }

        $title = trim($data['title']);
        $description = trim($data['description']);
        $extra = trim((string) ($data['additional_info'] ?? ''));

        $creating = $service === null;

        return [
            'vendor_id' => $vendor->id,
            'category_id' => $category->id,
            'title' => ['ru' => $title, 'uz' => $title, 'en' => $title],
            'description' => ['ru' => $description, 'uz' => $description, 'en' => $description],
            'additional_info' => ['ru' => $extra, 'uz' => $extra, 'en' => $extra],
            'slug' => $creating
                ? Service::makeSlug($title)
                : $service->slug,
            'price' => (int) ($data['price'] ?? 0),
            'price_negotiable' => $request->boolean('price_negotiable'),
            'min_quantity' => (int) ($data['min_quantity'] ?? 1),
            'max_quantity' => isset($data['max_quantity']) ? (int) $data['max_quantity'] : null,
            'service_type' => $data['service_type'],
            'booking_method' => $data['booking_method'],
            'requires_date' => $request->boolean('requires_date'),
            'advance_booking_days' => (int) ($data['advance_booking_days'] ?? 1),
            'available_days' => array_values(array_unique(array_map('intval', $data['available_days'] ?? [0, 1, 2, 3, 4, 5, 6]))),
            'available_from' => $data['available_from'] ?? null,
            'available_to' => $data['available_to'] ?? null,
            'city' => $data['city'],
            'phone' => trim((string) ($data['phone'] ?? '')) ?: $vendor->phone,
            'social_links' => [
                'instagram' => trim((string) ($data['instagram'] ?? '')) ?: null,
                'telegram' => trim((string) ($data['telegram'] ?? '')) ?: null,
                'whatsapp' => trim((string) ($data['whatsapp'] ?? '')) ?: null,
            ],
            'latitude' => isset($data['latitude']) ? (float) $data['latitude'] : null,
            'longitude' => isset($data['longitude']) ? (float) $data['longitude'] : null,
            'images' => $this->media($request, $service?->images ?? [], 'images', 'keep_images', Service::MAX_IMAGES),
            'cover_focus_x' => Service::clampFocus($request->input('cover_focus_x', $service?->cover_focus_x ?? 50)),
            'cover_focus_y' => Service::clampFocus($request->input('cover_focus_y', $service?->cover_focus_y ?? 50)),
            'videos' => $this->media($request, $service?->videos ?? [], 'videos', 'keep_videos', Service::MAX_VIDEOS),
            'moderation_status' => $creating ? Service::MODERATION_PENDING : $service->moderation_status,
            'is_active' => $creating ? false : $service->is_active,
        ];
    }

    /**
     * @param  list<string>  $current
     * @return list<string>
     */
    private function media(Request $request, array $current, string $filesKey, string $keepKey, int $max): array
    {
        if ($request->hasFile($filesKey)) {
            return Media::sync(
                $current,
                $request->input($keepKey, $current),
                $request->file($filesKey),
                $max,
                'services',
            );
        }

        if ($request->exists($keepKey)) {
            $keep = array_values(array_filter(
                $request->input($keepKey, []) ?? [],
                fn ($path) => is_string($path) && in_array($path, $current, true),
            ));

            return array_slice($keep, 0, $max);
        }

        $urls = array_values(array_filter(
            $request->input($filesKey, $current) ?? [],
            fn ($path) => is_string($path) && $path !== '',
        ));

        return array_slice($urls, 0, $max);
    }

    private function canCreate(Vendor $vendor): bool
    {
        $plan = $vendor->currentSubscription()?->plan;
        if (! $plan || $plan->isUnlimitedServices()) {
            return true;
        }

        return $vendor->services()->count() < (int) $plan->max_services;
    }

    /**
     * @return array{current: int, max: int, unlimited: bool}
     */
    private function limits(Vendor $vendor): array
    {
        $plan = $vendor->currentSubscription()?->plan;
        $unlimited = ! $plan || $plan->isUnlimitedServices();

        return [
            'current' => $vendor->services()->count(),
            'max' => $unlimited ? 0 : (int) $plan->max_services,
            'unlimited' => $unlimited,
        ];
    }

    private function owned(Vendor $vendor, string $slug): ?Service
    {
        return $vendor->services()
            ->with(['vendor', 'category'])
            ->where(fn ($query) => $query->where('slug', $slug)->orWhere('code', $slug))
            ->first();
    }

    private function vendorFor(?User $user): Vendor|JsonResponse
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
