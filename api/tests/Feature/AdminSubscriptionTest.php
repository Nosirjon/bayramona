<?php

namespace Tests\Feature;

use App\Models\Subscription;
use App\Models\SubscriptionPlan;
use App\Models\User;
use App\Models\Vendor;
use Database\Seeders\CatalogSeeder;
use Database\Seeders\CategorySeeder;
use Database\Seeders\SubscriptionPlanSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminSubscriptionTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(CategorySeeder::class);
        $this->seed(CatalogSeeder::class);
        $this->seed(SubscriptionPlanSeeder::class);
    }

    public function test_admin_can_create_and_cancel_a_subscription(): void
    {
        $admin = User::factory()->create(['role' => User::ROLE_ADMIN]);
        $vendor = Vendor::query()->firstOrFail();
        $plan = SubscriptionPlan::query()->where('slug', 'basic')->firstOrFail();

        $this->actingAs($admin)
            ->get(route('admin.subscriptions.index'))
            ->assertOk()
            ->assertSee('Подписки');

        $this->actingAs($admin)
            ->post(route('admin.subscriptions.store'), [
                'vendor_id' => $vendor->id,
                'subscription_plan_id' => $plan->id,
                'starts_at' => now()->toDateString(),
                'expires_at' => now()->addDays(30)->toDateString(),
                'amount_paid' => $plan->price,
                'payment_method' => 'cash',
                'notes' => 'Оплатили в офисе',
            ])
            ->assertRedirect();

        $subscription = Subscription::query()->firstOrFail();
        $this->assertSame(Subscription::STATUS_ACTIVE, $subscription->status);
        $this->assertTrue($subscription->isLive());

        $this->actingAs($admin)
            ->get(route('admin.subscriptions.show', $subscription))
            ->assertOk()
            ->assertSee($vendor->name)
            ->assertSee('Базовый')
            ->assertSee('Оплатили в офисе');

        $this->actingAs($admin)
            ->patch(route('admin.subscriptions.cancel', $subscription))
            ->assertRedirect();

        $this->assertSame(Subscription::STATUS_CANCELLED, $subscription->fresh()->status);
    }

    public function test_cannot_delete_plan_with_active_subscription(): void
    {
        $admin = User::factory()->create(['role' => User::ROLE_ADMIN]);
        $plan = SubscriptionPlan::query()->where('slug', 'standard')->firstOrFail();

        Subscription::query()->create([
            'vendor_id' => Vendor::query()->value('id'),
            'subscription_plan_id' => $plan->id,
            'status' => Subscription::STATUS_ACTIVE,
            'starts_at' => now()->toDateString(),
            'expires_at' => now()->addMonth()->toDateString(),
            'amount_paid' => $plan->price,
            'currency' => 'UZS',
        ]);

        $this->actingAs($admin)
            ->delete(route('admin.subscription-plans.destroy', $plan))
            ->assertRedirect();

        $this->assertDatabaseHas('subscription_plans', ['id' => $plan->id]);
    }
}
