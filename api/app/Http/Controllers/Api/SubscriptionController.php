<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Subscription;
use App\Models\SubscriptionPlan;
use App\Models\User;
use App\Models\Vendor;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SubscriptionController extends Controller
{
    public function plans(): JsonResponse
    {
        $plans = SubscriptionPlan::query()->active()->ordered()->get()->map->toApi()->values();

        return ApiResponse::ok(['plans' => $plans]);
    }

    public function index(Request $request): JsonResponse
    {
        $vendor = $this->vendorFor($request->user());
        if ($vendor instanceof JsonResponse) {
            return $vendor;
        }

        $current = $vendor->currentSubscription()
            ?? $vendor->pendingSubscription(SubscriptionPlan::TYPE_ACCESS);
        $currentFeatured = $vendor->currentFeaturedSubscription()
            ?? $vendor->pendingSubscription(SubscriptionPlan::TYPE_FEATURED);

        $history = $vendor->subscriptions()->with('plan')->latest()->limit(20)->get()->map->toApi()->values();
        $accessPlans = SubscriptionPlan::query()->active()->access()->ordered()->get()->map->toApi()->values();
        $featuredPlans = SubscriptionPlan::query()->active()->featured()->ordered()->get()->map->toApi()->values();

        $services = $vendor->services()->count();
        $orders = $vendor->orders()->whereMonth('created_at', now()->month)->whereYear('created_at', now()->year)->count();
        $plan = $current?->plan;
        $canFeature = $vendor->canFeatureServices();

        return ApiResponse::ok([
            'current' => $current?->toApi(),
            'current_featured' => $currentFeatured?->toApi(),
            'history' => $history,
            'plans' => $accessPlans,
            'featured_plans' => $featuredPlans,
            'can_feature' => $canFeature,
            'feature_expires_at' => $canFeature ? $vendor->featureExpiresAt()?->toIso8601String() : null,
            'feature_slots' => [
                'used' => $vendor->featuredUsed(),
                'max' => $canFeature ? ($vendor->featuredSlots() === PHP_INT_MAX ? 0 : $vendor->featuredSlots()) : 0,
                'unlimited' => $canFeature && $vendor->featuredSlots() === PHP_INT_MAX,
            ],
            'feature_services' => $vendor->services()->with(['vendor', 'category'])->latest()->get()->map->toVendorApi()->values(),
            'limits' => [
                'services' => [
                    'current' => $services,
                    'max' => (int) ($plan?->max_services ?? 0),
                    'unlimited' => $plan ? $plan->isUnlimitedServices() : false,
                ],
                'orders' => [
                    'current' => $orders,
                    'max' => (int) ($plan?->max_orders_per_month ?? 0),
                    'unlimited' => $plan ? $plan->isUnlimitedOrders() : false,
                ],
            ],
        ]);
    }

    public function subscribe(Request $request, string $slug): JsonResponse
    {
        $vendor = $this->vendorFor($request->user());
        if ($vendor instanceof JsonResponse) {
            return $vendor;
        }

        $plan = SubscriptionPlan::query()->active()->where('slug', $slug)->first();
        if (! $plan) {
            return ApiResponse::fail('not_found', __('api.not_found'), 404);
        }

        if ($plan->isFeatured()) {
            if ($vendor->currentFeaturedSubscription()) {
                return ApiResponse::fail('featured_active', __('api.featured_active'), 422);
            }
            if ($vendor->pendingSubscription(SubscriptionPlan::TYPE_FEATURED)) {
                return ApiResponse::fail('subscription_pending', __('api.subscription_pending'), 422);
            }
            if ($vendor->services()->count() === 0) {
                return ApiResponse::fail('feature_needs_service', __('api.feature_needs_service'), 422);
            }
        } else {
            if ($vendor->currentSubscription()) {
                return ApiResponse::fail('subscription_active', __('api.subscription_active'), 422);
            }
            if ($vendor->pendingSubscription(SubscriptionPlan::TYPE_ACCESS)) {
                return ApiResponse::fail('subscription_pending', __('api.subscription_pending'), 422);
            }
        }

        $starts = now()->toDateString();
        $subscription = Subscription::query()->create([
            'vendor_id' => $vendor->id,
            'subscription_plan_id' => $plan->id,
            'status' => Subscription::STATUS_ACTIVE,
            'starts_at' => $starts,
            'expires_at' => now()->addDays((int) $plan->duration_days)->toDateString(),
            'amount_paid' => $plan->price,
            'currency' => $plan->currency ?: 'UZS',
            'payment_method' => 'other',
            'notes' => $plan->isFeatured()
                ? 'Топ в каталоге — оформлено в кабинете'
                : 'Кабинет — оформлено поставщиком',
        ]);

        return ApiResponse::ok(['subscription' => $subscription->fresh('plan')->toApi()], 201);
    }

    public function cancel(Request $request, Subscription $subscription): JsonResponse
    {
        $vendor = $this->vendorFor($request->user());
        if ($vendor instanceof JsonResponse) {
            return $vendor;
        }
        if ((int) $subscription->vendor_id !== (int) $vendor->id) {
            return ApiResponse::fail('forbidden', __('api.forbidden'), 403);
        }
        if (! $subscription->isLive()) {
            return ApiResponse::fail('subscription_not_active', __('api.subscription_not_active'), 422);
        }

        $subscription->loadMissing('plan');
        $subscription->cancel();
        if ($subscription->plan?->isFeatured()) {
            $vendor->clearFeaturedServices();
        }

        return ApiResponse::ok(['subscription' => $subscription->fresh('plan')->toApi()]);
    }

    public function renew(Request $request, Subscription $subscription): JsonResponse
    {
        $vendor = $this->vendorFor($request->user());
        if ($vendor instanceof JsonResponse) {
            return $vendor;
        }
        if ((int) $subscription->vendor_id !== (int) $vendor->id) {
            return ApiResponse::fail('forbidden', __('api.forbidden'), 403);
        }
        if ($subscription->status === Subscription::STATUS_CANCELLED) {
            return ApiResponse::fail('subscription_cannot_renew', __('api.subscription_cannot_renew'), 422);
        }

        $subscription->loadMissing('plan');
        $subscription->renew();
        if ($subscription->plan?->isFeatured()) {
            $vendor->syncFeaturedUntilFromSubscription();
        }

        return ApiResponse::ok(['subscription' => $subscription->fresh('plan')->toApi()]);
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
