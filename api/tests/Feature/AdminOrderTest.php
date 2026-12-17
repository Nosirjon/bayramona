<?php

namespace Tests\Feature;

use App\Models\Order;
use App\Models\Service;
use App\Models\User;
use Database\Seeders\CatalogSeeder;
use Database\Seeders\CategorySeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminOrderTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(CategorySeeder::class);
        $this->seed(CatalogSeeder::class);
    }

    public function test_admin_sees_all_orders_and_can_change_status(): void
    {
        $admin = User::factory()->create(['role' => User::ROLE_ADMIN]);
        $order = $this->makeOrder();

        $this->actingAs($admin)
            ->get(route('admin.orders.index'))
            ->assertOk()
            ->assertSee($order->number)
            ->assertSee($order->client_name);

        $this->actingAs($admin)
            ->patch(route('admin.orders.update', $order), ['status' => Order::STATUS_CONFIRMED])
            ->assertRedirect();

        $this->assertSame(Order::STATUS_CONFIRMED, $order->fresh()->status);
        $this->assertDatabaseHas('order_comments', [
            'order_id' => $order->id,
            'kind' => 'change',
            'body' => 'Статус: Ожидает → Подтверждён',
        ]);

        $this->actingAs($admin)
            ->patch(route('admin.orders.update', $order), ['payment_status' => Order::PAYMENT_PAID])
            ->assertRedirect();

        $this->assertSame(Order::PAYMENT_PAID, $order->fresh()->payment_status);
        $this->assertDatabaseHas('order_comments', [
            'order_id' => $order->id,
            'kind' => 'change',
            'body' => 'Оплата: Не оплачен → Оплачен',
        ]);

        $this->actingAs($admin)
            ->post(route('admin.orders.comment', $order), ['body' => 'Предоплата пришла на карту.'])
            ->assertRedirect();

        $this->assertDatabaseHas('order_comments', [
            'order_id' => $order->id,
            'body' => 'Предоплата пришла на карту.',
        ]);

        $this->actingAs($admin)
            ->get(route('admin.orders.show', $order))
            ->assertOk()
            ->assertSee($order->number)
            ->assertSee('Мадина Каримова')
            ->assertSee('+998 90 111 22 33')
            ->assertSee('Нужен президиум')
            ->assertSee('16:00')
            ->assertSee('Предоплата пришла на карту.')
            ->assertSee('Оплачен');
    }

    public function test_client_cannot_open_admin_orders(): void
    {
        $client = User::factory()->create(['role' => User::ROLE_CLIENT]);
        $this->makeOrder();

        $this->actingAs($client)
            ->get(route('admin.orders.index'))
            ->assertForbidden();
    }

    private function makeOrder(): Order
    {
        $service = Service::query()->where('slug', 'osiyo-grand-hall')->firstOrFail();

        return Order::query()->create([
            'number' => Order::makeNumber(),
            'service_id' => $service->id,
            'vendor_id' => $service->vendor_id,
            'client_name' => 'Мадина Каримова',
            'client_phone' => '+998 90 111 22 33',
            'client_phone_digits' => '998901112233',
            'event_date' => now()->addDays(14)->toDateString(),
            'event_time' => '16:00',
            'days' => 1,
            'notes' => 'Нужен президиум на 12 человек.',
            'total_amount' => $service->price,
            'status' => Order::STATUS_PENDING,
            'payment_status' => Order::PAYMENT_UNPAID,
        ]);
    }
}
