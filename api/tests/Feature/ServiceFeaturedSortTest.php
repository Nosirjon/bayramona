<?php

namespace Tests\Feature;

use App\Models\Service;
use App\Models\Subscription;
use App\Models\SubscriptionPlan;
use App\Models\User;
use App\Models\Vendor;
use Database\Seeders\CatalogSeeder;
use Database\Seeders\CategorySeeder;
use Database\Seeders\SubscriptionPlanSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ServiceFeaturedSortTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(CategorySeeder::class);
        $this->seed(CatalogSeeder::class);
        $this->seed(SubscriptionPlanSeeder::class);
    }

    public function test_access_and_top_plans_are_separated(): void
    {
        $this->assertDatabaseHas('subscription_plans', [
            'slug' => 'basic',
            'type' => SubscriptionPlan::TYPE_ACCESS,
            'featured_placement' => false,
        ]);
        $this->assertDatabaseHas('subscription_plans', [
            'slug' => 'top-7',
            'type' => SubscriptionPlan::TYPE_FEATURED,
            'featured_placement' => true,
            'duration_days' => 7,
        ]);
        $this->assertDatabaseHas('subscription_plans', [
            'slug' => 'standard',
            'type' => SubscriptionPlan::TYPE_ACCESS,
            'featured_placement' => false,
        ]);
    }

    public function test_manual_featured_service_ranks_above_popular(): void
    {
        $lowViews = Service::query()->where('code', 's13')->firstOrFail();
        $highViews = Service::query()->where('code', 's3')->firstOrFail();

        $this->assertGreaterThan($lowViews->view_count, $highViews->view_count);

        $lowViews->update([
            'is_featured' => true,
            'featured_until' => null,
        ]);

        $ids = collect($this->getJson('/api/v1/services?sort=popular')->json('data.services'))
            ->pluck('id')
            ->all();

        $this->assertSame($lowViews->code, $ids[0]);
    }

    public function test_top_plan_alone_does_not_raise_until_service_marked(): void
    {
        $service = Service::query()->where('code', 's13')->firstOrFail();
        $popularOther = Service::query()->where('code', 's3')->firstOrFail();
        $plan = SubscriptionPlan::query()->where('slug', 'top-7')->firstOrFail();

        Subscription::query()->create([
            'vendor_id' => $service->vendor_id,
            'subscription_plan_id' => $plan->id,
            'status' => Subscription::STATUS_ACTIVE,
            'starts_at' => now()->toDateString(),
            'expires_at' => now()->addDays(7)->toDateString(),
            'amount_paid' => $plan->price,
            'currency' => 'UZS',
        ]);

        $ids = collect($this->getJson('/api/v1/services?sort=popular')->json('data.services'))
            ->pluck('id')
            ->all();

        $this->assertTrue(
            array_search($popularOther->code, $ids, true) < array_search($service->code, $ids, true)
        );
    }

    public function test_vendor_buys_top_plan_then_features_service(): void
    {
        $service = Service::query()->where('code', 's13')->firstOrFail();
        $vendor = Vendor::query()->findOrFail($service->vendor_id);
        $user = User::factory()->create([
            'role' => User::ROLE_VENDOR,
            'email' => 'top-vendor@bayramona.test',
        ]);
        $vendor->update(['email' => $user->email]);

        $this->actingAs($user, 'sanctum')
            ->patchJson('/api/v1/vendor/services/'.$service->slug.'/feature', ['featured' => true])
            ->assertStatus(422)
            ->assertJsonPath('error.code', 'feature_not_available');

        $this->actingAs($user, 'sanctum')
            ->postJson('/api/v1/subscription-plans/top-7/subscribe')
            ->assertCreated()
            ->assertJsonPath('data.subscription.plan.slug', 'top-7');

        $this->actingAs($user, 'sanctum')
            ->getJson('/api/v1/subscriptions')
            ->assertOk()
            ->assertJsonPath('data.can_feature', true)
            ->assertJsonPath('data.current_featured.plan.slug', 'top-7');

        $this->actingAs($user, 'sanctum')
            ->patchJson('/api/v1/vendor/services/'.$service->slug.'/feature', ['featured' => true])
            ->assertOk()
            ->assertJsonPath('data.service.is_featured', true);

        $this->assertSame(
            $service->code,
            $this->getJson('/api/v1/services?sort=popular')->json('data.services.0.id')
        );
    }

    public function test_access_and_top_subscriptions_can_coexist(): void
    {
        $service = Service::query()->where('code', 's13')->firstOrFail();
        $vendor = Vendor::query()->findOrFail($service->vendor_id);
        $user = User::factory()->create([
            'role' => User::ROLE_VENDOR,
            'email' => 'both-vendor@bayramona.test',
        ]);
        $vendor->update(['email' => $user->email]);

        $this->actingAs($user, 'sanctum')
            ->postJson('/api/v1/subscription-plans/basic/subscribe')
            ->assertCreated();

        $this->actingAs($user, 'sanctum')
            ->postJson('/api/v1/subscription-plans/top-3/subscribe')
            ->assertCreated();

        $cabinet = $this->actingAs($user, 'sanctum')->getJson('/api/v1/subscriptions')->assertOk();
        $this->assertSame('basic', $cabinet->json('data.current.plan.slug'));
        $this->assertSame('top-3', $cabinet->json('data.current_featured.plan.slug'));
        $this->assertNotEmpty($cabinet->json('data.plans'));
        $this->assertNotEmpty($cabinet->json('data.featured_plans'));
        $this->assertFalse(collect($cabinet->json('data.plans'))->contains(fn ($p) => ($p['type'] ?? '') === 'featured'));
    }

    public function test_cannot_buy_top_without_services(): void
    {
        $user = User::factory()->create([
            'role' => User::ROLE_VENDOR,
            'email' => 'empty-top@bayramona.test',
        ]);
        Vendor::ensureForUser($user);

        $this->actingAs($user, 'sanctum')
            ->postJson('/api/v1/subscription-plans/top-7/subscribe')
            ->assertStatus(422)
            ->assertJsonPath('error.code', 'feature_needs_service');
    }

    public function test_admin_can_toggle_service_featured(): void
    {
        $admin = User::factory()->create(['role' => User::ROLE_ADMIN]);
        $service = Service::query()->where('code', 's1')->firstOrFail();

        $this->actingAs($admin)
            ->put(route('admin.services.update', $service), [
                'vendor_id' => $service->vendor_id,
                'category_id' => $service->category_id,
                'title' => $service->title,
                'description' => $service->description,
                'price' => $service->price,
                'service_type' => $service->service_type,
                'booking_method' => $service->booking_method,
                'city' => $service->city,
                'slug' => $service->slug,
                'moderation_status' => Service::MODERATION_APPROVED,
                'keep_images' => $service->images,
                'is_featured' => '1',
                'featured_until' => now()->addDays(7)->format('Y-m-d\TH:i'),
            ])
            ->assertRedirect(route('admin.services.edit', $service));

        $service->refresh();
        $this->assertTrue($service->isFeaturedLive());
    }
}
