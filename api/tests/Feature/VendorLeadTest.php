<?php

namespace Tests\Feature;

use App\Models\CrmProfile;
use App\Models\Order;
use App\Models\Service;
use App\Models\User;
use Database\Seeders\CatalogSeeder;
use Database\Seeders\CategorySeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class VendorLeadTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(CategorySeeder::class);
        $this->seed(CatalogSeeder::class);
        CrmProfile::syncCatalogue();
    }

    public function test_public_lead_form_describes_vendor_services_and_profiles(): void
    {
        $service = Service::query()->where('slug', 'osiyo-grand-hall')->firstOrFail();
        $vendor = $service->vendor;

        $response = $this->getJson('/api/v1/leads/'.$vendor->slug)->assertOk();
        $this->assertSame($vendor->name, $response->json('data.vendor.name'));
        $this->assertTrue(collect($response->json('data.services'))->pluck('slug')->contains($service->slug));
        $this->assertTrue(collect($response->json('data.profiles'))->pluck('id')->contains('venue'));

        $this->getJson('/api/v1/leads/no-such-vendor')->assertStatus(404);
    }

    public function test_client_leaves_a_lead_that_lands_on_the_board_as_a_new_inquiry(): void
    {
        $service = Service::query()->where('slug', 'osiyo-grand-hall')->firstOrFail();
        $vendor = $service->vendor;
        $date = now()->addDays(30)->toDateString();

        $this->postJson('/api/v1/leads/'.$vendor->slug, [
            'service_slug' => $service->slug,
            'name' => 'Шахноза',
            'phone' => '+998 90 222 33 44',
            'date' => $date,
            'time' => '18:00',
            'guests' => 150,
            'details' => ['hall' => 'Большой зал', 'menu' => 'Плов'],
            'notes' => 'Нашла вас в Instagram',
        ])->assertCreated()->assertJsonStructure(['data' => ['number', 'event_date']]);

        $order = Order::query()->where('client_phone_digits', '998902223344')->firstOrFail();
        $this->assertSame(Order::SOURCE_LEAD, $order->source);
        $this->assertSame(Order::STATUS_PENDING, $order->status);
        $this->assertSame('inquiry', $order->stage);
        $this->assertSame('Большой зал', $order->details['hall']);

        // The vendor sees it in the cabinet among pending orders.
        $user = User::factory()->create(['role' => User::ROLE_VENDOR, 'email' => 'lead-vendor@example.com']);
        $vendor->update(['email' => $user->email]);
        Sanctum::actingAs($user);
        $this->getJson('/api/v1/orders')->assertOk()->assertJsonPath('data.orders.0.source', Order::SOURCE_LEAD);

        // Yesterday is not a valid date for a lead.
        $this->postJson('/api/v1/leads/'.$vendor->slug, [
            'service_slug' => $service->slug,
            'name' => 'X',
            'phone' => '+998 90 222 33 45',
            'date' => now()->subDay()->toDateString(),
        ])->assertStatus(422);
    }

    public function test_calendar_mode_comes_from_the_profile(): void
    {
        // A venue (capacity 2 a day): the third banquet on one day is refused, the second is fine.
        $venue = Service::query()->where('slug', 'osiyo-grand-hall')->firstOrFail();
        $date = now()->addDays(40)->toDateString();
        $lead = fn (string $phone) => $this->postJson('/api/v1/leads/'.$venue->vendor->slug, [
            'service_slug' => $venue->slug,
            'name' => 'Гость',
            'phone' => $phone,
            'date' => $date,
            'time' => '19:00',
        ]);
        $lead('+998 90 300 00 01')->assertCreated();
        $lead('+998 90 300 00 02')->assertCreated();
        $lead('+998 90 300 00 03')->assertStatus(422);

        // A photographer (single a day): the second shoot on one day is refused even at another time.
        $photo = Service::query()->whereHas('category', fn ($q) => $q->where('code', 'c2'))->firstOrFail();
        $shoot = fn (string $phone, string $time) => $this->postJson('/api/v1/leads/'.$photo->vendor->slug, [
            'service_slug' => $photo->slug,
            'name' => 'Пара',
            'phone' => $phone,
            'date' => $date,
            'time' => $time,
            'hours' => 2,
        ]);
        $shoot('+998 90 300 00 04', '10:00')->assertCreated();
        $shoot('+998 90 300 00 05', '16:00')->assertStatus(422);
    }
}
