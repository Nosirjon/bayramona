<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\SubscriptionPlan;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\View\View;

class SubscriptionPlanController extends Controller
{
    public function index(Request $request): View|RedirectResponse
    {
        $plans = SubscriptionPlan::query()
            ->ordered()
            ->withCount(['subscriptions', 'activeSubscriptions'])
            ->paginate(20)
            ->withQueryString();

        if ($redirect = $this->redirectEmptyPage($plans, 'admin.subscription-plans.index')) {
            return $redirect;
        }

        return view('admin.subscription-plans.index', compact('plans'));
    }

    public function create(): View
    {
        return view('admin.subscription-plans.form', [
            'plan' => new SubscriptionPlan([
                'currency' => 'UZS',
                'type' => SubscriptionPlan::TYPE_ACCESS,
                'duration_days' => 30,
                'is_active' => true,
            ]),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        SubscriptionPlan::query()->create($this->validated($request));

        return redirect()->route('admin.subscription-plans.index')->with('status', 'План создан');
    }

    public function edit(SubscriptionPlan $subscription_plan): View
    {
        return view('admin.subscription-plans.form', ['plan' => $subscription_plan]);
    }

    public function update(Request $request, SubscriptionPlan $subscription_plan): RedirectResponse
    {
        $subscription_plan->update($this->validated($request, $subscription_plan->id));

        return redirect()->route('admin.subscription-plans.index')->with('status', 'План сохранён');
    }

    public function destroy(SubscriptionPlan $subscription_plan): RedirectResponse
    {
        if ($subscription_plan->activeSubscriptions()->exists()) {
            return back()->with('error', 'Нельзя удалить план с активными подписками');
        }

        $subscription_plan->delete();

        return redirect()->route('admin.subscription-plans.index')->with('status', 'План удалён');
    }

    public function toggle(SubscriptionPlan $subscription_plan): RedirectResponse
    {
        $subscription_plan->update(['is_active' => ! $subscription_plan->is_active]);

        return back()->with('status', $subscription_plan->is_active ? 'План включён' : 'План скрыт');
    }

    /**
     * @return array<string, mixed>
     */
    private function validated(Request $request, ?int $ignoreId = null): array
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:160'],
            'slug' => ['nullable', 'string', 'max:160'],
            'type' => ['required', Rule::in(array_keys(SubscriptionPlan::TYPES))],
            'description' => ['nullable', 'string', 'max:2000'],
            'price' => ['required', 'integer', 'min:0'],
            'duration_days' => ['required', 'integer', 'min:1', 'max:3650'],
            'max_services' => ['nullable', 'integer', 'min:0'],
            'max_orders_per_month' => ['nullable', 'integer', 'min:0'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
        ]);

        $data['slug'] = SubscriptionPlan::makeSlug($data['slug'] ?: $data['name'], $ignoreId);
        $data['currency'] = 'UZS';
        $data['max_services'] = (int) ($data['max_services'] ?? 0);
        $data['max_orders_per_month'] = (int) ($data['max_orders_per_month'] ?? 0);
        $data['sort_order'] = (int) ($data['sort_order'] ?? 0);
        $data['featured_placement'] = $data['type'] === SubscriptionPlan::TYPE_FEATURED;
        $data['priority_support'] = $request->boolean('priority_support');
        $data['analytics_access'] = $request->boolean('analytics_access');
        $data['is_active'] = $request->boolean('is_active');

        return $data;
    }
}
