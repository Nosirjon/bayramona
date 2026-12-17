<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\Vendor;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\View\View;

class OrderController extends Controller
{
    public function index(Request $request): View|RedirectResponse
    {
        $status = $request->string('status')->toString();
        $vendorId = $request->integer('vendor_id');
        $source = $request->string('source')->toString();

        $orders = Order::query()
            ->with(['service', 'vendor', 'user'])
            ->when($request->string('q')->toString(), function ($query, $q) {
                $query->where(function ($inner) use ($q) {
                    $inner->where('number', 'like', "%{$q}%")
                        ->orWhere('package_code', 'like', "%{$q}%")
                        ->orWhere('client_name', 'like', "%{$q}%")
                        ->orWhere('client_phone', 'like', "%{$q}%")
                        ->orWhere('client_email', 'like', "%{$q}%")
                        ->orWhereHas('service', fn ($service) => $service->where('title', 'like', "%{$q}%")->orWhere('slug', 'like', "%{$q}%"))
                        ->orWhereHas('vendor', fn ($vendor) => $vendor->where('name', 'like', "%{$q}%"));
                });
            })
            ->when(
                in_array($status, Order::STATUSES, true),
                fn ($query) => $query->where('status', $status)
            )
            ->when(
                in_array($source, Order::SOURCES, true),
                fn ($query) => $query->where('source', $source)
            )
            ->when($vendorId > 0, fn ($query) => $query->where('vendor_id', $vendorId))
            ->latest()
            ->paginate(20)
            ->withQueryString();

        if ($redirect = $this->redirectEmptyPage($orders, 'admin.orders.index')) {
            return $redirect;
        }

        return view('admin.orders.index', [
            'orders' => $orders,
            'pending' => Order::query()->where('status', Order::STATUS_PENDING)->with(['service', 'vendor'])->latest()->limit(12)->get(),
            'vendors' => Vendor::query()->orderBy('name')->get(['id', 'name']),
            'stats' => [
                'total' => Order::query()->count(),
                'pending' => Order::query()->where('status', Order::STATUS_PENDING)->count(),
                'confirmed' => Order::query()->where('status', Order::STATUS_CONFIRMED)->count(),
                'in_progress' => Order::query()->where('status', Order::STATUS_IN_PROGRESS)->count(),
                'completed' => Order::query()->where('status', Order::STATUS_COMPLETED)->count(),
                'cancelled' => Order::query()->where('status', Order::STATUS_CANCELLED)->count(),
            ],
        ]);
    }

    public function show(Order $order): View
    {
        $order->load(['service', 'vendor', 'user', 'comments.user']);

        return view('admin.orders.show', compact('order'));
    }

    public function update(Request $request, Order $order): RedirectResponse
    {
        $data = $request->validate([
            'status' => ['sometimes', Rule::in(Order::STATUSES)],
            'payment_status' => ['sometimes', Rule::in(Order::PAYMENT_STATUSES)],
        ]);

        $next = array_filter(
            [
                'status' => $data['status'] ?? null,
                'payment_status' => $data['payment_status'] ?? null,
            ],
            fn ($value) => $value !== null,
        );

        if ($next === []) {
            return back()->with('error', 'Нечего сохранять');
        }

        $oldStatus = $order->status;
        $oldPayment = $order->payment_status;
        $order->update($next);
        $order->logStatusAndPayment($request->user(), $oldStatus, $oldPayment);

        $parts = [];
        if (isset($next['status']) && $next['status'] !== $oldStatus) {
            $parts[] = 'Статус: '.Order::STATUS_LABELS[$next['status']];
        }
        if (isset($next['payment_status']) && $next['payment_status'] !== $oldPayment) {
            $parts[] = 'Оплата: '.Order::PAYMENT_LABELS[$next['payment_status']];
        }

        return back()->with('status', $parts === [] ? 'Ничего не изменилось' : implode(' · ', $parts));
    }

    public function comment(Request $request, Order $order): RedirectResponse
    {
        $data = $request->validate([
            'body' => ['required', 'string', 'min:2', 'max:2000'],
        ]);

        $order->comments()->create([
            'user_id' => $request->user()?->id,
            'kind' => \App\Models\OrderComment::KIND_NOTE,
            'body' => trim($data['body']),
        ]);

        return back()->with('status', 'Комментарий добавлен');
    }
}
