<?php

namespace Tests\Feature;

use App\Models\Service;
use App\Models\User;
use App\Models\Vendor;
use App\Models\VendorBlockedDate;
use Database\Seeders\CatalogSeeder;
use Database\Seeders\CategorySeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class VendorCrmCalendarTest extends TestCase
{
    use RefreshDatabase;

    public function test_vendor_can_block_date_and_public_booking_is_rejected(): void
    {
        $this->seed(CategorySeeder::class);
        $this->seed(CatalogSeeder::class);

        $service = Service::query()->where('code', 's1')->firstOrFail();
        $vendor = $service->vendor;
        $this->assertInstanceOf(Vendor::class, $vendor);

        $user = User::factory()->create([
            'role' => User::ROLE_VENDOR,
            'email' => $vendor->email ?: 'vendor-crm@example.com',
            'phone' => $vendor->phone,
        ]);
        $vendor->update(['email' => $user->email]);

        Sanctum::actingAs($user);

        $date = now()->addDays(max(3, (int) $service->advance_booking_days + 2))->format('Y-m-d');
        while (! $service->isDateBookable($date)) {
            $date = now()->parse($date)->addDay()->format('Y-m-d');
        }

        $this->postJson('/api/v1/vendor/crm/calendar/block', ['date' => $date])
            ->assertOk()
            ->assertJsonPath('data.blocked.date', $date);

        $this->assertTrue(
            VendorBlockedDate::query()->where('vendor_id', $vendor->id)->whereDate('date', $date)->exists()
        );

        $this->getJson('/api/v1/vendor/crm/calendar?month='.substr($date, 0, 7))
            ->assertOk()
            ->assertJsonFragment(['date' => $date, 'status' => 'blocked']);

        Sanctum::actingAs(User::factory()->create(['role' => User::ROLE_CLIENT]));

        $this->postJson('/api/v1/services/'.$service->slug.'/orders', [
            'name' => 'Test Client',
            'phone' => '+998901112233',
            'date' => $date,
        ])->assertStatus(422);
    }
}
