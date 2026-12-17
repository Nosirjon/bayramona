<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\Service;
use App\Models\User;
use App\Models\Vendor;
use App\Support\ApiResponse;
use App\Support\Phone;
use App\Services\PushNotifier;
use App\Services\TelegramNotifier;
use App\Services\VendorCrm\CalendarService;
use App\Services\VendorCrm\ConflictService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Throwable;

class OrderController extends Controller
{
    public function store(Request $request, string $slug): JsonResponse
    {
        $service = Service::publishedBySlug($slug);
        if (! $service) {
            return ApiResponse::fail('not_found', __('api.not_found'), 404);
        }

        if (! $service->acceptsOnlineBooking()) {
            return ApiResponse::fail('booking_closed', __('api.booking_closed'), 422);
        }

        $user = auth('sanctum')->user();
        if ($service->isOwnedBy($user)) {
            return ApiResponse::fail('own_booking', __('api.own_booking'), 403);
        }

        $data = $request->validate([
            'name' => ['required', 'string', 'max:160'],
            'phone' => ['required', 'string', 'max:32'],
            'email' => ['nullable', 'email', 'max:160'],
            'date' => ['required', 'date_format:Y-m-d'],
            'time' => ['nullable', 'date_format:H:i'],
            'guests' => ['nullable', 'integer', 'min:0', 'max:2000'],
            'hours' => ['nullable', 'integer', 'min:1', 'max:24'],
            'days' => ['nullable', 'integer', 'min:1', 'max:30'],
            'quantity' => ['nullable', 'integer', 'min:1', 'max:500'],
            'notes' => ['nullable', 'string', 'max:2000'],
            'source' => ['nullable', Rule::in(Order::SOURCES)],
            'package_code' => ['nullable', 'string', 'max:20', 'regex:/^PK-[A-Z0-9]{4,12}$/i'],
        ]);

        if (! Phone::isValid($data['phone'])) {
            throw ValidationException::withMessages([
                'phone' => __('api.invalid_phone'),
            ]);
        }

        if (! $service->isDateBookable($data['date'])) {
            throw ValidationException::withMessages([
                'date' => __('api.date_unavailable'),
            ]);
        }

        $time = $data['time'] ?? null;
        if ($time && ! $service->isTimeBookable($time)) {
            throw ValidationException::withMessages([
                'time' => __('api.time_unavailable'),
            ]);
        }

        $vendor = $service->vendor;
        if ($vendor && ! app(CalendarService::class)->canBook(
            $vendor,
            $service,
            $data['date'],
            $time,
            isset($data['hours']) ? (int) $data['hours'] : null,
        )) {
            throw ValidationException::withMessages([
                'date' => __('api.date_busy'),
            ]);
        }

        $source = $data['source'] ?? Order::SOURCE_DIRECT;
        $packageCode = isset($data['package_code']) ? Str::upper(trim((string) $data['package_code'])) : null;
        if (in_array($source, [Order::SOURCE_CONSTRUCTOR, Order::SOURCE_HELP], true) && ! $packageCode) {
            throw ValidationException::withMessages([
                'package_code' => __('validation.required'),
            ]);
        }
        if ($source === Order::SOURCE_DIRECT) {
            $packageCode = null;
        }

        $order = Order::query()->create([
            'number' => Order::makeNumber(),
            'user_id' => $user?->id,
            'service_id' => $service->id,
            'vendor_id' => $service->vendor_id,
            'client_name' => trim($data['name']),
            'client_phone' => Phone::format($data['phone']),
            'client_phone_digits' => Phone::e164($data['phone']),
            'client_email' => trim((string) ($data['email'] ?? '')) ?: null,
            'event_date' => $data['date'],
            'event_time' => $time,
            'guest_count' => (int) ($data['guests'] ?? 0),
            'hours' => isset($data['hours']) ? (int) $data['hours'] : null,
            'days' => isset($data['days']) ? (int) $data['days'] : null,
            'quantity' => (int) ($data['quantity'] ?? 1),
            'notes' => trim((string) ($data['notes'] ?? '')) ?: null,
            'total_amount' => $this->quote($service, $data),
            'status' => Order::STATUS_PENDING,
            'payment_status' => Order::PAYMENT_UNPAID,
            'source' => $source,
            'package_code' => $packageCode,
        ]);

        app(PushNotifier::class)->later($order, PushNotifier::NEW_ORDER);

        try {
            app(TelegramNotifier::class)->notifyOrderCreated($order);
        } catch (Throwable $e) {
            Log::error('Telegram notify after order create failed', [
                'order_id' => $order->id,
                'error' => $e->getMessage(),
            ]);
        }

        return ApiResponse::ok(['order' => $order->fresh(['service', 'vendor'])->toApi()], 201);
    }

    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $query = Order::query()->with(['service.category', 'vendor'])->latest();

        if ($user->isAdmin()) {
            // all
        } elseif ($user->role === User::ROLE_VENDOR) {
            $vendor = Vendor::ensureForUser($user);
            if (! $vendor) {
                return ApiResponse::ok(['orders' => []]);
            }
            $query->where('vendor_id', $vendor->id);
        } else {
            $query->where(function ($inner) use ($user) {
                $inner->where('user_id', $user->id);
                if ($user->phone_digits) {
                    $inner->orWhere('client_phone_digits', $user->phone_digits);
                }
            });
        }

        // The CRM asks for the whole list; other clients keep the latest 100.
        $limit = max(1, min(1000, (int) $request->query('limit', 100)));
        $orders = $query->limit($limit)->get()->map(fn (Order $order) => $order->toApi($user))->values();

        return ApiResponse::ok(['orders' => $orders]);
    }

    /** One order with its timeline (status changes and the vendor's notes), for the owner, the client or an admin. */
    public function show(Request $request, Order $order): JsonResponse
    {
        $user = $request->user();
        $order->loadMissing('service.vendor', 'service.category', 'vendor');
        if (! $user || (! $user->isAdmin() && ! $order->isRunBy($user) && ! $order->belongsToUser($user))) {
            return ApiResponse::fail('forbidden', __('api.forbidden'), 403);
        }

        $comments = $order->comments()->with('user:id,name')->get()->map(fn ($c) => [
            'id' => $c->id,
            'kind' => $c->kind,
            'body' => $c->body,
            'author' => $c->user?->name,
            'created_at' => $c->created_at?->toIso8601String(),
        ])->values();

        return ApiResponse::ok(['order' => $order->toApi($user), 'comments' => $comments]);
    }

    public function update(Request $request, Order $order): JsonResponse
    {
        $user = $request->user();
        $order->loadMissing('service.vendor');
        $isVendorOwner = $order->isRunBy($user);
        $isAdmin = (bool) $user?->isAdmin();
        $isClient = (bool) $order->belongsToUser($user);
        $allowedStatuses = $order->allowedNextStatusesFor($user);

        if (! $isVendorOwner && ! $isAdmin && ! $isClient) {
            return ApiResponse::fail('forbidden', __('api.forbidden'), 403);
        }

        if ($isClient && ! $isVendorOwner && ! $isAdmin) {
            if ($allowedStatuses === []) {
                return ApiResponse::fail('forbidden', __('api.forbidden'), 403);
            }
            $data = $request->validate([
                'status' => ['required', Rule::in($allowedStatuses)],
            ]);
            $oldStatus = $order->status;
            $oldPayment = $order->payment_status;
            $order->applyStatus($data['status']);
            $order->save();
            $order->logStatusAndPayment($user, $oldStatus, $oldPayment);
            if ($order->status === Order::STATUS_CANCELLED && $oldStatus !== Order::STATUS_CANCELLED) {
                app(PushNotifier::class)->later($order, PushNotifier::CANCELLED);
            }
            if (! $order->user_id) {
                $order->update(['user_id' => $user->id]);
            }

            return ApiResponse::ok(['order' => $order->fresh(['service', 'vendor'])->toApi($user)]);
        }

        $profile = $order->crmProfile();
        $rules = [
            // A funnel stage from the service's CRM profile; it decides the core status below.
            'stage' => ['nullable', 'string', Rule::in(array_column($profile->stageList(), 'code'))],
            'details' => ['nullable', 'array'],
            ...$profile->detailRules(),
            'payment_status' => ['nullable', Rule::in(Order::PAYMENT_STATUSES)],
            'amount_paid' => ['nullable', 'integer', 'min:0', 'max:500000000'],
            'total_amount' => ['nullable', 'integer', 'min:0', 'max:500000000'],
            'event_date' => ['nullable', 'date_format:Y-m-d'],
            'event_time' => ['nullable', 'date_format:H:i'],
            'event_end_time' => ['nullable', 'date_format:H:i'],
            // The vendor has seen the clashing orders and saves anyway.
            'force' => ['nullable', 'boolean'],
            'guest_count' => ['nullable', 'integer', 'min:0', 'max:2000'],
            'hours' => ['nullable', 'integer', 'min:1', 'max:24'],
            'days' => ['nullable', 'integer', 'min:1', 'max:30'],
            'quantity' => ['nullable', 'integer', 'min:1', 'max:500'],
            'notes' => ['nullable', 'string', 'max:2000'],
            'vendor_note' => ['nullable', 'string', 'max:2000'],
            'notify_sms' => ['nullable', 'boolean'],
        ];
        if ($allowedStatuses !== []) {
            $rules['status'] = ['nullable', Rule::in($allowedStatuses)];
        }

        $data = $request->validate($rules);

        if ($allowedStatuses === [] && $request->filled('status')) {
            return ApiResponse::fail('forbidden', __('api.forbidden'), 403);
        }

        if (! empty($data['stage'])) {
            // Moving within the same core status (e.g. "съёмка" → "обработка") is always fine;
            // crossing into another status follows the same rules as a plain status change.
            $target = $profile->statusForStage($data['stage']);
            if ($target === null || ($target !== $order->status && ! in_array($target, $allowedStatuses, true))) {
                return ApiResponse::fail('status_changed', __('api.status_changed'), 409);
            }
            $data['status'] = $target;
        }

        if (array_key_exists('details', $data) && is_array($data['details'])) {
            $order->details = array_merge($order->details ?? [], $profile->cleanDetails($data['details']));
            $order->save();
        }

        $hasUpdate = collect($data)->except('force')->contains(fn ($v) => $v !== null && $v !== '');
        if (! $hasUpdate) {
            return ApiResponse::fail('validation', __('api.validation'), 422);
        }

        $oldStatus = $order->status;
        $oldStage = $order->stage ?? $profile->defaultStageFor($order->status);
        $oldPayment = $order->payment_status;
        $oldPaid = $order->effectivePaidAmount();

        // The end time drives the duration; without a start there is nothing to end.
        $newTime = array_key_exists('event_time', $data) ? $data['event_time'] : $order->event_time;
        $newEnd = array_key_exists('event_end_time', $data) ? $data['event_end_time'] : $order->event_end_time;
        if (array_key_exists('event_end_time', $data) && filled($newEnd) && (blank($newTime) || $newEnd === $newTime)) {
            throw ValidationException::withMessages(['event_end_time' => __('api.validation')]);
        }
        // A client that only knows durations (the mobile apps) replaces the end time by sending hours.
        $hoursOnly = isset($data['hours']) && ! array_key_exists('event_end_time', $data) && (int) $data['hours'] !== (int) $order->hours;
        if (blank($newTime) || $hoursOnly) {
            $newEnd = null;
        }
        if (! isset($data['hours']) && ($newEnd !== $order->event_end_time || (filled($newEnd) && $newTime !== $order->event_time))) {
            $data['hours'] = ConflictService::hoursBetween($newTime, $newEnd);
        }

        // Saving an order with the same date and time must not trip over a clash the vendor already accepted.
        $moved = (! empty($data['event_date']) && $data['event_date'] !== $order->event_date?->toDateString())
            || $newTime !== $order->event_time
            || $newEnd !== $order->event_end_time
            || (isset($data['hours']) && (int) $data['hours'] !== (int) $order->hours);
        if ($moved && ! ($data['force'] ?? false)) {
            $vendor = $order->vendor ?: $order->service?->vendor;
            $service = $order->service;
            if ($vendor && $service) {
                $date = $data['event_date'] ?? $order->event_date?->toDateString();
                $time = array_key_exists('event_time', $data) ? $data['event_time'] : $order->event_time;
                $hours = array_key_exists('hours', $data) ? (int) $data['hours'] : $order->hours;
                if ($date && ! app(CalendarService::class)->canBook($vendor, $service, $date, $time, $hours ? (int) $hours : null, $order->id, $newEnd)) {
                    throw ValidationException::withMessages([
                        'event_date' => __('api.date_busy'),
                    ]);
                }
            }
        }

        $payload = [];
        foreach (['status', 'payment_status', 'event_date', 'guest_count', 'hours', 'days', 'quantity', 'total_amount', 'amount_paid'] as $field) {
            if (array_key_exists($field, $data) && $data[$field] !== null) {
                $payload[$field] = $data[$field];
            }
        }
        if (array_key_exists('event_time', $data)) {
            $payload['event_time'] = $data['event_time'];
        }
        if ($newEnd !== $order->event_end_time) {
            $payload['event_end_time'] = $newEnd;
            $payload['hours'] = $data['hours'] ?? null;
        }
        if (array_key_exists('notes', $data)) {
            $payload['notes'] = $data['notes'];
        }

        if ($payload !== []) {
            $order->fill($payload);
            if (array_key_exists('status', $payload)) {
                $order->applyStatus($payload['status'], $data['stage'] ?? null);
            }
            if (array_key_exists('amount_paid', $payload) || array_key_exists('payment_status', $payload) || array_key_exists('total_amount', $payload)) {
                if (array_key_exists('payment_status', $payload) && ! array_key_exists('amount_paid', $payload)) {
                    if ($order->payment_status === Order::PAYMENT_PAID) {
                        $order->amount_paid = (int) $order->total_amount;
                    } elseif ($order->payment_status === Order::PAYMENT_UNPAID) {
                        $order->amount_paid = 0;
                    }
                } else {
                    $order->syncPaymentStatusFromAmount();
                }
            }
            $order->save();
            $order->logStatusAndPayment($user, $oldStatus, $oldPayment, $oldStage);

            $newPaid = $order->effectivePaidAmount();
            $shouldSms = array_key_exists('notify_sms', $data) ? (bool) $data['notify_sms'] : true;
            if ($shouldSms && $newPaid > $oldPaid) {
                $vendor = $order->vendor ?: $order->service?->vendor;
                if ($vendor) {
                    app(\App\Services\VendorCrm\BookingNotifyService::class)
                        ->notifyAdvance($order, $vendor, $newPaid - $oldPaid);
                }
            }
        }

        if (! empty($data['vendor_note'])) {
            $order->comments()->create([
                'user_id' => $user->id,
                'kind' => \App\Models\OrderComment::KIND_NOTE,
                'body' => trim($data['vendor_note']),
            ]);
        }

        return ApiResponse::ok(['order' => $order->fresh(['service', 'vendor'])->toApi($user)]);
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
