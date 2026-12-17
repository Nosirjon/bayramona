<?php

namespace Tests\Feature;

use App\Models\Subscription;
use App\Models\User;
use App\Models\Vendor;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SubscriptionApiTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
    }

    public function test_vendor_can_subscribe_renew_and_cancel(): void
    {
        $vendorUser = User::query()->where('email', 'vendor@bayramona.uz')->firstOrFail();

        $this->getJson('/api/v1/subscription-plans')
            ->assertOk()
            ->assertJsonPath('ok', true)
            ->assertJsonPath('data.plans.0.slug', 'trial-3')
            ->assertJsonPath('data.plans.1.slug', 'basic');

        $create = $this->actingAs($vendorUser, 'sanctum')
            ->postJson('/api/v1/subscription-plans/basic/subscribe')
            ->assertCreated()
            ->assertJsonPath('data.subscription.status', 'active')
            ->assertJsonPath('data.subscription.plan.slug', 'basic');

        $id = $create->json('data.subscription.id');

        $this->actingAs($vendorUser, 'sanctum')
            ->postJson('/api/v1/subscription-plans/premium/subscribe')
            ->assertStatus(422)
            ->assertJsonPath('error.code', 'subscription_active');

        $this->actingAs($vendorUser, 'sanctum')
            ->getJson('/api/v1/subscriptions')
            ->assertOk()
            ->assertJsonPath('data.current.id', $id)
            ->assertJsonPath('data.current.plan.slug', 'basic');

        $this->actingAs($vendorUser, 'sanctum')
            ->patchJson("/api/v1/subscriptions/{$id}/renew")
            ->assertOk()
            ->assertJsonPath('data.subscription.status', 'active');

        $this->actingAs($vendorUser, 'sanctum')
            ->patchJson("/api/v1/subscriptions/{$id}/cancel")
            ->assertOk()
            ->assertJsonPath('data.subscription.status', 'cancelled');

        $this->assertSame(Subscription::STATUS_CANCELLED, Subscription::query()->find($id)?->status);
        $this->assertNotNull(Vendor::forUser($vendorUser));
        $this->assertSame('osiyo-grand', Vendor::ensureForUser($vendorUser)?->slug);
    }

    public function test_vendor_without_catalog_profile_gets_a_cabinet(): void
    {
        $user = User::factory()->create([
            'role' => User::ROLE_VENDOR,
            'name' => 'Новый зал',
            'email' => 'new-hall@example.com',
        ]);

        $this->assertNull(Vendor::forUser($user));

        $this->actingAs($user, 'sanctum')
            ->getJson('/api/v1/subscriptions')
            ->assertOk()
            ->assertJsonPath('ok', true)
            ->assertJsonPath('data.current', null);

        $cabinet = Vendor::forUser($user->fresh());
        $this->assertNotNull($cabinet);
        $this->assertSame('Новый зал', $cabinet->name);
        $this->assertSame('new-hall@example.com', $cabinet->email);
    }

    public function test_client_cannot_subscribe(): void
    {
        $client = User::query()->where('email', 'client@bayramona.uz')->firstOrFail();

        $this->actingAs($client, 'sanctum')
            ->postJson('/api/v1/subscription-plans/basic/subscribe')
            ->assertForbidden();
    }
}
