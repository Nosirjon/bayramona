<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Subscription;
use App\Models\SubscriptionPlan;
use App\Models\Vendor;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\View\View;

class SubscriptionController extends Controller
{
    public function index(Request $request): View|RedirectResponse
    {
        $status = $request->string('status')->toString();
        $planId = $request->integer('plan');

        $subscriptions = Subscription::query()
            ->with(['vendor', 'plan'])
            ->when($request->string('q')->toString(), function ($query, $q) {
                $query->whereHas('vendor', function ($vendor) use ($q) {
                    $vendor->where('name', 'like', "%{$q}%")
                        ->orWhere('email', 'like', "%{$q}%")
                        ->orWhere('phone', 'like', "%{$q}%");
                });
            })
            ->when(in_array($status, Subscription::STATUSES, true), fn ($query) => $query->where('status', $status))
            ->when($planId > 0, fn ($query) => $query->where('subscription_plan_id', $planId))
            ->latest()
            ->paginate(20)
            ->withQueryString();

        if ($redirect = $this->redirectEmptyPage($subscriptions, 'admin.subscriptions.index')) {
            return $redirect;
        }

        return view('admin.subscriptions.index', [
            'subscriptions' => $subscriptions,
            'plans' => SubscriptionPlan::query()->ordered()->get(),
            'stats' => [
                'total' => Subscription::query()->count(),
                'active' => Subscription::query()->active()->count(),
                'pending' => Subscription::query()->where('status', Subscription::STATUS_PENDING)->count(),
                'cancelled' => Subscription::query()->where('status', Subscription::STATUS_CANCELLED)->count(),
                'expired' => Subscription::query()->where('status', Subscription::STATUS_EXPIRED)->count(),
                'revenue' => (int) Subscription::query()->sum('amount_paid'),
            ],
        ]);
    }

    public function create(): View
    {
        return view('admin.subscriptions.form', [
            'subscription' => new Subscription([
                'status' => Subscription::STATUS_ACTIVE,
                'starts_at' => now()->toDateString(),
                'currency' => 'UZS',
            ]),
            'vendors' => Vendor::query()->withCount('services')->orderBy('name')->get(['id', 'name', 'email', 'phone']),
            'plans' => SubscriptionPlan::query()->active()->ordered()->get(),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $subscription = Subscription::query()->create($this->validated($request) + [
            'status' => Subscription::STATUS_ACTIVE,
            'currency' => 'UZS',
        ]);

        return redirect()->route('admin.subscriptions.show', $subscription)->with('status', 'Подписка создана');
    }

    public function show(Subscription $subscription): View
    {
        $subscription->load(['vendor', 'plan']);

        return view('admin.subscriptions.show', compact('subscription'));
    }

    public function edit(Subscription $subscription): View
    {
        return view('admin.subscriptions.form', [
            'subscription' => $subscription,
            'vendors' => Vendor::query()->withCount('services')->orderBy('name')->get(['id', 'name', 'email', 'phone']),
            'plans' => SubscriptionPlan::query()->ordered()->get(),
        ]);
    }

    public function update(Request $request, Subscription $subscription): RedirectResponse
    {
        $data = $this->validated($request, true);
        if (($data['status'] ?? '') === Subscription::STATUS_CANCELLED && ! $subscription->cancelled_at) {
            $data['cancelled_at'] = now();
        }
        if (($data['status'] ?? '') !== Subscription::STATUS_CANCELLED) {
            $data['cancelled_at'] = null;
        }
        $subscription->update($data);

        return redirect()->route('admin.subscriptions.show', $subscription)->with('status', 'Подписка сохранена');
    }

    public function destroy(Subscription $subscription): RedirectResponse
    {
        $subscription->delete();

        return redirect()->route('admin.subscriptions.index')->with('status', 'Подписка удалена');
    }

    public function activate(Subscription $subscription): RedirectResponse
    {
        $subscription->activate();

        return back()->with('status', 'Подписка активирована');
    }

    public function cancel(Subscription $subscription): RedirectResponse
    {
        $subscription->cancel();

        return back()->with('status', 'Подписка отменена');
    }

    public function expire(Subscription $subscription): RedirectResponse
    {
        $subscription->expire();

        return back()->with('status', 'Подписка отмечена как истёкшая');
    }

    /**
     * @return array<string, mixed>
     */
    private function validated(Request $request, bool $withStatus = false): array
    {
        $rules = [
            'vendor_id' => ['required', 'exists:vendors,id'],
            'subscription_plan_id' => ['required', 'exists:subscription_plans,id'],
            'starts_at' => ['required', 'date'],
            'expires_at' => ['required', 'date', 'after:starts_at'],
            'amount_paid' => ['required', 'integer', 'min:0'],
            'payment_method' => ['nullable', Rule::in(array_keys(Subscription::PAYMENT_METHODS))],
            'payment_reference' => ['nullable', 'string', 'max:190'],
            'notes' => ['nullable', 'string', 'max:2000'],
        ];
        if ($withStatus) {
            $rules['status'] = ['required', Rule::in(Subscription::STATUSES)];
        }

        return $request->validate($rules);
    }
}
