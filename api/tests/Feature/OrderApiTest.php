<?php

namespace Tests\Feature;

use App\Models\Order;
use App\Models\Service;
use App\Models\User;
use Database\Seeders\CatalogSeeder;
use Database\Seeders\CategorySeeder;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class OrderApiTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(CategorySeeder::class);
        $this->seed(CatalogSeeder::class);
    }

    public function test_guest_can_create_a_booking(): void
    {
        $date = now()->addDays(14)->toDateString();

        $this->postJson('/api/v1/services/osiyo-grand-hall/orders', [
            'name' => 'Мадина Каримова',
            'phone' => '+998 90 111 22 33',
            'email' => 'madina@example.com',
            'date' => $date,
            'time' => '16:00',
            'days' => 1,
            'notes' => 'Нужен президиум на 12 человек.',
        ])
            ->assertCreated()
            ->assertJsonPath('ok', true)
            ->assertJsonPath('data.order.status', Order::STATUS_PENDING)
            ->assertJsonPath('data.order.client_name', 'Мадина Каримова');

        $this->assertDatabaseCount('orders', 1);
    }

    public function test_client_sees_own_orders_and_vendor_can_confirm(): void
    {
        $this->seedUsers();
        $date = now()->addDays(10)->toDateString();
        $client = User::query()->where('email', 'client@bayramona.uz')->firstOrFail();
        $vendor = User::query()->where('email', 'vendor@bayramona.uz')->firstOrFail();

        $create = $this->actingAs($client, 'sanctum')
            ->postJson('/api/v1/services/osiyo-grand-hall/orders', [
                'name' => $client->name,
                'phone' => $client->phone,
                'date' => $date,
                'days' => 1,
            ])
            ->assertCreated();

        $orderId = $create->json('data.order.id');

        $this->actingAs($client, 'sanctum')
            ->getJson('/api/v1/orders')
            ->assertOk()
            ->assertJsonPath('data.orders.0.id', $orderId)
            ->assertJsonPath('data.orders.0.status', 'pending');

        $this->actingAs($vendor, 'sanctum')
            ->patchJson("/api/v1/orders/{$orderId}", ['status' => Order::STATUS_CONFIRMED])
            ->assertOk()
            ->assertJsonPath('data.order.status', Order::STATUS_CONFIRMED);

        $this->actingAs($client, 'sanctum')
            ->getJson('/api/v1/orders')
            ->assertJsonPath('data.orders.0.status', 'confirmed');
    }

    public function test_other_vendor_cannot_change_order(): void
    {
        $this->seedUsers();
        $client = User::query()->where('email', 'client@bayramona.uz')->firstOrFail();
        $stranger = User::factory()->create([
            'role' => User::ROLE_VENDOR,
            'email' => 'other@vendor.uz',
        ]);

        $orderId = $this->actingAs($client, 'sanctum')
            ->postJson('/api/v1/services/osiyo-grand-hall/orders', [
                'name' => $client->name,
                'phone' => $client->phone,
                'date' => now()->addDays(10)->toDateString(),
                'days' => 1,
            ])
            ->json('data.order.id');

        $this->actingAs($stranger, 'sanctum')
            ->patchJson("/api/v1/orders/{$orderId}", ['status' => Order::STATUS_CONFIRMED])
            ->assertForbidden();
    }

    public function test_phone_only_service_rejects_online_booking(): void
    {
        $this->postJson('/api/v1/services/laylo-gown/orders', [
            'name' => 'Нигора',
            'phone' => '+998 90 111 22 33',
            'date' => now()->addDays(10)->toDateString(),
            'quantity' => 1,
        ])
            ->assertStatus(422)
            ->assertJsonPath('error.code', 'booking_closed');
    }

    public function test_unavailable_weekday_is_rejected(): void
    {
        Service::query()->where('slug', 'osiyo-grand-hall')->update([
            'available_days' => [4, 5, 6],
            'advance_booking_days' => 1,
        ]);

        $monday = now()->next('Monday')->addWeek()->toDateString();

        $this->postJson('/api/v1/services/osiyo-grand-hall/orders', [
            'name' => 'Мадина',
            'phone' => '+998 90 111 22 33',
            'date' => $monday,
            'days' => 1,
        ])
            ->assertStatus(422)
            ->assertJsonPath('error.fields.date.0', __('api.date_unavailable'));
    }

    public function test_vendor_cannot_book_own_service(): void
    {
        $this->seedUsers();
        $vendor = User::query()->where('email', 'vendor@bayramona.uz')->firstOrFail();

        $this->actingAs($vendor, 'sanctum')
            ->postJson('/api/v1/services/osiyo-grand-hall/orders', [
                'name' => $vendor->name,
                'phone' => $vendor->phone,
                'date' => now()->addDays(10)->toDateString(),
                'days' => 1,
            ])
            ->assertForbidden()
            ->assertJsonPath('error.code', 'own_booking');
    }

    public function test_constructor_package_orders_store_code_and_source(): void
    {
        $date = now()->addDays(14)->toDateString();

        $this->postJson('/api/v1/services/osiyo-grand-hall/orders', [
            'name' => 'Мадина Каримова',
            'phone' => '+998 90 111 22 33',
            'date' => $date,
            'days' => 1,
            'source' => Order::SOURCE_CONSTRUCTOR,
            'package_code' => 'pk-abc123',
            'notes' => "Свадьба\nТашкент",
        ])
            ->assertCreated()
            ->assertJsonPath('data.order.source', Order::SOURCE_CONSTRUCTOR)
            ->assertJsonPath('data.order.package_code', 'PK-ABC123');

        $this->assertDatabaseHas('orders', [
            'source' => Order::SOURCE_CONSTRUCTOR,
            'package_code' => 'PK-ABC123',
        ]);
    }

    public function test_help_source_requires_package_code(): void
    {
        $this->postJson('/api/v1/services/podbor-paketa/orders', [
            'name' => 'Мадина',
            'phone' => '+998 90 111 22 33',
            'date' => now()->addDays(14)->toDateString(),
            'source' => Order::SOURCE_HELP,
        ])
            ->assertStatus(422);
    }

    public function test_order_creation_notifies_telegram_channel(): void
    {
        config([
            'telegram.notifications.enabled' => true,
            'telegram.bot_token' => 'test-token',
            'telegram.notifications.order_channel' => '-100123',
        ]);

        Http::fake([
            'api.telegram.org/*' => Http::response(['ok' => true, 'result' => ['message_id' => 1]]),
        ]);

        $this->postJson('/api/v1/services/osiyo-grand-hall/orders', [
            'name' => 'Мадина Каримова',
            'phone' => '+998 90 111 22 33',
            'date' => now()->addDays(14)->toDateString(),
            'days' => 1,
            'source' => Order::SOURCE_CONSTRUCTOR,
            'package_code' => 'PK-TEST01',
        ])->assertCreated();

        Http::assertSent(function ($request) {
            return str_contains($request->url(), 'api.telegram.org/bottest-token/sendMessage')
                && $request['chat_id'] === '-100123'
                && str_contains((string) $request['text'], 'Новая заявка')
                && str_contains((string) $request['text'], 'PK-TEST01');
        });
    }

    public function test_telegram_failure_does_not_block_order(): void
    {
        config([
            'telegram.notifications.enabled' => true,
            'telegram.bot_token' => 'test-token',
            'telegram.notifications.order_channel' => '-100123',
        ]);

        Http::fake([
            'api.telegram.org/*' => Http::response(['ok' => false, 'description' => 'fail'], 500),
        ]);

        $this->postJson('/api/v1/services/osiyo-grand-hall/orders', [
            'name' => 'Мадина',
            'phone' => '+998 90 111 22 33',
            'date' => now()->addDays(14)->toDateString(),
            'days' => 1,
        ])
            ->assertCreated()
            ->assertJsonPath('ok', true);

        $this->assertDatabaseCount('orders', 1);
    }

    private function seedUsers(): void
    {
        $this->seed(DatabaseSeeder::class);
    }
}
