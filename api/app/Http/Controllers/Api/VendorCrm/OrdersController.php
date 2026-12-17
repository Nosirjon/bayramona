<?php

namespace App\Http\Controllers\Api\VendorCrm;

use App\Http\Controllers\Api\Concerns\ResolvesVendor;
use App\Http\Controllers\Controller;
use App\Models\CrmProfile;
use App\Models\Order;
use App\Models\Service;
use App\Models\User;
use App\Services\VendorCrm\BookingNotifyService;
use App\Services\VendorCrm\CalendarService;
use App\Services\VendorCrm\ClientAccountService;
use App\Services\VendorCrm\ConflictService;
use App\Support\ApiResponse;
use App\Support\Phone;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class OrdersController extends Controller
{
    use ResolvesVendor;

    public function __construct(
        private readonly CalendarService $calendar,
        private readonly ClientAccountService $clients,
        private readonly BookingNotifyService $notify,
    ) {
    }

    /**
     * Manual / offline booking created by the vendor.
     */
    public function store(Request $request): JsonResponse
    {
        $vendor = $this->vendorFor($request->user());
        if ($vendor instanceof JsonResponse) {
            return $vendor;
        }

        $service = Service::query()
            ->where('vendor_id', $vendor->id)
            ->where('slug', (string) $request->input('service_slug'))
            ->first();
        $profile = CrmProfile::forService($service);

        $data = $request->validate([
            'service_slug' => ['required', 'string', 'max:160'],
            'stage' => ['nullable', 'string', Rule::in(array_column($profile->stageList(), 'code'))],
            'details' => ['nullable', 'array'],
            ...$profile->detailRules(),
            'name' => ['required', 'string', 'max:160'],
            'phone' => ['required', 'string', 'max:32'],
            'email' => ['nullable', 'email', 'max:160'],
            'date' => ['required', 'date_format:Y-m-d'],
            'time' => ['nullable', 'date_format:H:i', 'required_with:end_time'],
            'end_time' => ['nullable', 'date_format:H:i', 'different:time'],
            // The vendor has seen the clashing orders and saves anyway.
            'force' => ['nullable', 'boolean'],
            'guests' => ['nullable', 'integer', 'min:0', 'max:2000'],
            'hours' => ['nullable', 'integer', 'min:1', 'max:24'],
            'days' => ['nullable', 'integer', 'min:1', 'max:30'],
            'quantity' => ['nullable', 'integer', 'min:1', 'max:500'],
            'notes' => ['nullable', 'string', 'max:2000'],
            'total_amount' => ['nullable', 'integer', 'min:0', 'max:500000000'],
            'amount_paid' => ['nullable', 'integer', 'min:0', 'max:500000000'],
            'status' => ['nullable', Rule::in([Order::STATUS_PENDING, Order::STATUS_CONFIRMED, Order::STATUS_IN_PROGRESS, Order::STATUS_COMPLETED])],
            'payment_status' => ['nullable', Rule::in(Order::PAYMENT_STATUSES)],
            'notify_sms' => ['nullable', 'boolean'],
        ]);

        if (! Phone::isValid($data['phone'])) {
            throw ValidationException::withMessages([
                'phone' => __('api.invalid_phone'),
            ]);
        }

        if (! $service) {
            return ApiResponse::fail('not_found', __('api.not_found'), 404);
        }

        $endTime = $data['end_time'] ?? null;
        $hours = isset($data['hours']) ? (int) $data['hours'] : ConflictService::hoursBetween($data['time'] ?? null, $endTime);
        $data['hours'] = $hours;
        if (! ($data['force'] ?? false) && ! $this->calendar->canBook($vendor, $service, $data['date'], $data['time'] ?? null, $hours, null, $endTime)) {
            throw ValidationException::withMessages([
                'date' => __('api.date_busy'),
            ]);
        }

        $existed = User::query()->where('phone_digits', Phone::e164($data['phone']))->exists();
        $client = $this->clients->ensureClient(
            $data['name'],
            $data['phone'],
            $data['email'] ?? null,
            $request->user()?->locale,
        );
        $accountCreated = ! $existed;

        $total = array_key_exists('total_amount', $data) && $data['total_amount'] !== null
            ? (int) $data['total_amount']
            : $this->quote($service, $data);

        $amountPaid = (int) ($data['amount_paid'] ?? 0);
        $paymentStatus = $data['payment_status'] ?? Order::PAYMENT_UNPAID;
        if ($amountPaid >= $total && $total > 0) {
            $paymentStatus = Order::PAYMENT_PAID;
            $amountPaid = $total;
        } elseif ($amountPaid > 0 && $paymentStatus === Order::PAYMENT_UNPAID) {
            $paymentStatus = Order::PAYMENT_PARTIAL;
        }

        // The stage decides the core status when given; a status alone lands on the profile's first stage for it.
        $status = $data['status'] ?? Order::STATUS_CONFIRMED;
        $stage = $data['stage'] ?? null;
        if ($stage !== null) {
            $status = $profile->statusForStage($stage) ?? $status;
            if ($status === Order::STATUS_CANCELLED) {
                $status = Order::STATUS_PENDING;
                $stage = $profile->defaultStageFor($status);
            }
        } else {
            $stage = $profile->defaultStageFor($status);
        }

        $order = Order::query()->create([
            'number' => Order::makeNumber(),
            'user_id' => $client->id,
            'service_id' => $service->id,
            'vendor_id' => $vendor->id,
            'client_name' => trim($data['name']),
            'client_phone' => Phone::format($data['phone']),
            'client_phone_digits' => Phone::e164($data['phone']),
            'client_email' => trim((string) ($data['email'] ?? '')) ?: null,
            'event_date' => $data['date'],
            'event_time' => $data['time'] ?? null,
            'event_end_time' => $endTime,
            'guest_count' => (int) ($data['guests'] ?? 0),
            'hours' => $hours,
            'days' => isset($data['days']) ? (int) $data['days'] : null,
            'quantity' => (int) ($data['quantity'] ?? 1),
            'notes' => trim((string) ($data['notes'] ?? '')) ?: null,
            'total_amount' => $total,
            'amount_paid' => $amountPaid,
            'details' => $profile->cleanDetails($data['details'] ?? null),
            'status' => $status,
            'stage' => $stage,
            'payment_status' => $paymentStatus,
            'source' => Order::SOURCE_DIRECT,
            'package_code' => null,
        ]);

        $shouldSms = array_key_exists('notify_sms', $data) ? (bool) $data['notify_sms'] : true;
        if ($shouldSms) {
            if ($amountPaid > 0) {
                $this->notify->notifyAdvance($order, $vendor, $amountPaid, $accountCreated);
            } else {
                $this->notify->notifyBooking($order, $vendor, $accountCreated);
            }
        }

        return ApiResponse::ok([
            'order' => $order->fresh(['service', 'vendor'])->toApi($request->user()),
            'client_account_created' => $accountCreated,
            'client_user_id' => $client->id,
        ], 201);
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
