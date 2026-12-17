<?php

namespace Tests\Feature;

use App\Models\Order;
use App\Models\Service;
use App\Models\User;
use App\Models\Vendor;
use Database\Seeders\CatalogSeeder;
use Database\Seeders\CategorySeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class VendorCrmOpsTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(CategorySeeder::class);
        $this->seed(CatalogSeeder::class);
    }

    public function test_vendor_can_update_payment_and_see_finance_clients(): void
    {
        $service = Service::query()->where('slug', 'osiyo-grand-hall')->firstOrFail();
        $vendor = $service->vendor;
        $this->assertInstanceOf(Vendor::class, $vendor);

        $user = User::factory()->create([
            'role' => User::ROLE_VENDOR,
            'email' => 'vendor-ops@example.com',
        ]);
        $vendor->update(['email' => $user->email]);

        $order = Order::query()->create([
            'number' => Order::makeNumber(),
            'service_id' => $service->id,
            'vendor_id' => $vendor->id,
            'client_name' => 'Madina',
            'client_phone' => '+998 90 111 22 33',
            'client_phone_digits' => '998901112233',
            'event_date' => now()->addDays(12)->toDateString(),
            'days' => 1,
            'total_amount' => 10000000,
            'amount_paid' => 0,
            'status' => Order::STATUS_CONFIRMED,
            'payment_status' => Order::PAYMENT_UNPAID,
            'source' => Order::SOURCE_DIRECT,
        ]);

        Sanctum::actingAs($user);

        $this->patchJson('/api/v1/orders/'.$order->id, [
            'payment_status' => Order::PAYMENT_PARTIAL,
            'amount_paid' => 3000000,
        ])
            ->assertOk()
            ->assertJsonPath('data.order.payment_status', Order::PAYMENT_PARTIAL)
            ->assertJsonPath('data.order.amount_paid', 3000000);

        $this->getJson('/api/v1/vendor/crm/finance?month='.now()->addDays(12)->format('Y-m'))
            ->assertOk()
            ->assertJsonPath('data.finance.outstanding', 7000000);

        $this->getJson('/api/v1/vendor/crm/clients')
            ->assertOk()
            ->assertJsonPath('data.clients.0.phone_digits', '998901112233')
            ->assertJsonPath('data.clients.0.total_due', 7000000);
    }

    public function test_hourly_services_can_share_a_day_without_overlap(): void
    {
        $service = Service::query()->where('service_type', 'hourly')->first();
        if (! $service) {
            $service = Service::query()->where('slug', 'osiyo-grand-hall')->firstOrFail();
            $service->update(['service_type' => 'hourly', 'booking_method' => 'both']);
        }

        $vendor = $service->vendor;
        $this->assertInstanceOf(Vendor::class, $vendor);

        $date = now()->addDays(max(5, (int) $service->advance_booking_days + 2))->format('Y-m-d');
        while (! $service->isDateBookable($date)) {
            $date = now()->parse($date)->addDay()->format('Y-m-d');
        }

        Order::query()->create([
            'number' => Order::makeNumber(),
            'service_id' => $service->id,
            'vendor_id' => $vendor->id,
            'client_name' => 'First',
            'client_phone' => '+998 90 222 33 44',
            'client_phone_digits' => '998902223344',
            'event_date' => $date,
            'event_time' => '10:00',
            'hours' => 2,
            'total_amount' => 1000000,
            'amount_paid' => 0,
            'status' => Order::STATUS_CONFIRMED,
            'payment_status' => Order::PAYMENT_UNPAID,
            'source' => Order::SOURCE_DIRECT,
        ]);

        $this->postJson('/api/v1/services/'.$service->slug.'/orders', [
            'name' => 'Second',
            'phone' => '+998 90 333 44 55',
            'date' => $date,
            'time' => '14:00',
            'hours' => 2,
        ])->assertCreated();

        $this->postJson('/api/v1/services/'.$service->slug.'/orders', [
            'name' => 'Overlap',
            'phone' => '+998 90 444 55 66',
            'date' => $date,
            'time' => '11:00',
            'hours' => 2,
        ])->assertStatus(422);
    }

    public function test_vendor_can_create_manual_booking(): void
    {
        $service = Service::query()->where('slug', 'osiyo-grand-hall')->firstOrFail();
        $vendor = $service->vendor;
        $user = User::factory()->create([
            'role' => User::ROLE_VENDOR,
            'email' => 'vendor-manual@example.com',
        ]);
        $vendor->update(['email' => $user->email]);

        Sanctum::actingAs($user);

        $date = now()->addDays(20)->format('Y-m-d');
        while (! $service->isDateBookable($date)) {
            $date = now()->parse($date)->addDay()->format('Y-m-d');
        }

        $this->postJson('/api/v1/vendor/crm/orders', [
            'service_slug' => $service->slug,
            'name' => 'Offline Client',
            'phone' => '+998 90 555 66 77',
            'date' => $date,
            'days' => 1,
            'amount_paid' => 1000000,
            'status' => Order::STATUS_CONFIRMED,
            'notify_sms' => false,
        ])
            ->assertCreated()
            ->assertJsonPath('data.order.client_name', 'Offline Client')
            ->assertJsonPath('data.order.status', Order::STATUS_CONFIRMED)
            ->assertJsonPath('data.client_account_created', true);

        $this->assertDatabaseHas('users', [
            'phone_digits' => '998905556677',
            'role' => User::ROLE_CLIENT,
            'provider' => 'vendor_crm',
        ]);
    }

    public function test_vendor_can_add_staff_expense_and_see_profit(): void
    {
        $service = Service::query()->where('slug', 'osiyo-grand-hall')->firstOrFail();
        $vendor = $service->vendor;
        $user = User::factory()->create([
            'role' => User::ROLE_VENDOR,
            'email' => 'vendor-expense@example.com',
        ]);
        $vendor->update(['email' => $user->email]);

        Order::query()->create([
            'number' => Order::makeNumber(),
            'service_id' => $service->id,
            'vendor_id' => $vendor->id,
            'client_name' => 'Paid Client',
            'client_phone' => '+998 90 777 88 99',
            'client_phone_digits' => '998907778899',
            'event_date' => now()->toDateString(),
            'days' => 1,
            'total_amount' => 5000000,
            'amount_paid' => 5000000,
            'status' => Order::STATUS_COMPLETED,
            'payment_status' => Order::PAYMENT_PAID,
            'source' => Order::SOURCE_DIRECT,
        ]);

        Sanctum::actingAs($user);

        $this->postJson('/api/v1/vendor/crm/expenses', [
            'date' => now()->toDateString(),
            'category' => 'staff',
            'title' => 'Salary team',
            'amount' => 1500000,
        ])->assertCreated();

        $this->getJson('/api/v1/vendor/crm/finance?month='.now()->format('Y-m'))
            ->assertOk()
            ->assertJsonPath('data.finance.collected', 5000000)
            ->assertJsonPath('data.finance.expenses', 1500000)
            ->assertJsonPath('data.finance.profit', 3500000)
            ->assertJsonPath('data.finance.staff_expenses', 1500000);
    }
}
