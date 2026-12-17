<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\CrmProfile;
use App\Models\Order;
use App\Models\Service;
use App\Models\Vendor;
use App\Services\PushNotifier;
use App\Services\TelegramNotifier;
use App\Services\VendorCrm\CalendarService;
use App\Support\ApiResponse;
use App\Support\Media;
use App\Support\Phone;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;
use Throwable;

/**
 * The vendor's own request link (bayramona.uz/{locale}/b/{vendor}): clients coming from Instagram,
 * Telegram or a business card leave a request that lands on the vendor's board as a new lead.
 * No account needed; the form follows the service's CRM profile.
 */
class LeadController extends Controller
{
    public function __construct(private readonly CalendarService $calendar)
    {
    }

    /** What the public form needs: the vendor, its bookable services and their CRM profiles. */
    public function show(string $vendor): JsonResponse
    {
        $vendor = Vendor::query()->where('slug', $vendor)->where('is_active', true)->first();
        if (! $vendor) {
            return ApiResponse::fail('not_found', __('api.not_found'), 404);
        }

        $services = Service::query()->active()->where('vendor_id', $vendor->id)->with(['category', 'vendor'])->orderBy('title->ru')->get();
        $profiles = $services
            ->map(fn (Service $s) => CrmProfile::forService($s))
            ->unique('code')
            ->values();

        return ApiResponse::ok([
            'vendor' => [
                'slug' => $vendor->slug,
                'name' => $vendor->name,
                'city' => $vendor->city,
                'phone' => $vendor->phone ?? '',
                'cover_image' => Media::url($vendor->cover_image) ?? '',
            ],
            'services' => $services->map(fn (Service $s) => [
                'slug' => $s->slug,
                'title' => $s->title,
                'service_type' => $s->service_type,
                'price' => $s->price,
                'price_negotiable' => (bool) $s->price_negotiable,
                'crm_profile' => CrmProfile::codeForService($s),
            ])->values(),
            'profiles' => $profiles->map->toApi()->values(),
        ]);
    }

    public function store(Request $request, string $vendor): JsonResponse
    {
        $vendor = Vendor::query()->where('slug', $vendor)->where('is_active', true)->first();
        if (! $vendor) {
            return ApiResponse::fail('not_found', __('api.not_found'), 404);
        }

        $service = Service::query()->active()->where('vendor_id', $vendor->id)->where('slug', (string) $request->input('service_slug'))->first();
        if (! $service) {
            return ApiResponse::fail('not_found', __('api.not_found'), 404);
        }
        $profile = CrmProfile::forService($service);

        $data = $request->validate([
            'service_slug' => ['required', 'string'],
            'name' => ['required', 'string', 'max:160'],
            'phone' => ['required', 'string', 'max:32'],
            'date' => ['required', 'date_format:Y-m-d', 'after_or_equal:today'],
            'time' => ['nullable', 'date_format:H:i'],
            'guests' => ['nullable', 'integer', 'min:0', 'max:2000'],
            'hours' => ['nullable', 'integer', 'min:1', 'max:24'],
            'days' => ['nullable', 'integer', 'min:1', 'max:30'],
            'quantity' => ['nullable', 'integer', 'min:1', 'max:500'],
            'notes' => ['nullable', 'string', 'max:2000'],
            'details' => ['nullable', 'array'],
            ...$profile->detailRules(),
        ]);

        if (! Phone::isValid($data['phone'])) {
            throw ValidationException::withMessages(['phone' => __('api.invalid_phone')]);
        }

        $hours = isset($data['hours']) ? (int) $data['hours'] : null;
        if (! $this->calendar->canBook($vendor, $service, $data['date'], $data['time'] ?? null, $hours)) {
            throw ValidationException::withMessages(['date' => __('api.date_busy')]);
        }

        $order = Order::query()->create([
            'number' => Order::makeNumber(),
            'service_id' => $service->id,
            'vendor_id' => $vendor->id,
            'client_name' => trim($data['name']),
            'client_phone' => Phone::format($data['phone']),
            'client_phone_digits' => Phone::e164($data['phone']),
            'event_date' => $data['date'],
            'event_time' => $data['time'] ?? null,
            'guest_count' => (int) ($data['guests'] ?? 0),
            'hours' => $hours,
            'days' => isset($data['days']) ? (int) $data['days'] : null,
            'quantity' => (int) ($data['quantity'] ?? 1),
            'notes' => trim((string) ($data['notes'] ?? '')) ?: null,
            'details' => $profile->cleanDetails($data['details'] ?? null),
            'total_amount' => $this->quote($service, $data),
            'status' => Order::STATUS_PENDING,
            'stage' => $profile->defaultStageFor(Order::STATUS_PENDING),
            'payment_status' => Order::PAYMENT_UNPAID,
            'source' => Order::SOURCE_LEAD,
        ]);

        app(PushNotifier::class)->later($order, PushNotifier::NEW_ORDER);

        try {
            app(TelegramNotifier::class)->notifyOrderCreated($order);
        } catch (Throwable $e) {
            Log::error('Telegram notify after lead failed', ['order_id' => $order->id, 'error' => $e->getMessage()]);
        }

        return ApiResponse::ok(['number' => $order->number, 'event_date' => $order->event_date?->toDateString()], 201);
    }

    /**
     * @param  array<string, mixed>  $data
     */
    private function quote(Service $service, array $data): int
    {
        $price = (int) $service->price;

        return match ($service->service_type) {
            'per_guest' => $price * max(1, (int) ($data['guests'] ?? 1)),
            'hourly' => $price * max(1, (int) ($data['hours'] ?? 1)),
            'daily' => $price * max(1, (int) ($data['days'] ?? 1)),
            'piece' => $price * max(1, (int) ($data['quantity'] ?? 1)),
            default => $price,
        };
    }
}
