<?php

namespace Tests\Feature;

use App\Models\Service;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class VendorServiceApiTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
    }

    public function test_vendor_can_create_update_and_delete_a_service(): void
    {
        $vendor = User::query()->where('email', 'vendor@bayramona.uz')->firstOrFail();

        $create = $this->actingAs($vendor, 'sanctum')
            ->postJson('/api/v1/vendor/services', [
                'title' => 'Кейтеринг на 50 гостей',
                'description' => 'Плов, салаты и чайный стол.',
                'category' => 'keytering',
                'city' => 'Ташкент',
                'price' => 12000000,
                'price_negotiable' => true,
                'service_type' => 'per_guest',
                'booking_method' => 'form',
                'min_quantity' => 10,
                'max_quantity' => 80,
                'requires_date' => true,
                'advance_booking_days' => 3,
                'available_days' => [4, 5, 6],
                'available_from' => '10:00',
                'available_to' => '22:00',
            ])
            ->assertCreated()
            ->assertJsonPath('data.service.title.ru', 'Кейтеринг на 50 гостей')
            ->assertJsonPath('data.service.moderation_status', 'pending')
            ->assertJsonPath('data.service.is_active', false)
            ->assertJsonPath('data.service.service_type', 'per_guest')
            ->assertJsonPath('data.service.min_quantity', 10)
            ->assertJsonPath('data.service.requires_date', true)
            ->assertJsonPath('data.service.advance_booking_days', 3);

        $slug = $create->json('data.service.slug');
        $this->assertNotEmpty($slug);

        $this->getJson('/api/v1/services/'.$slug)->assertNotFound();

        $this->actingAs($vendor, 'sanctum')
            ->getJson('/api/v1/vendor/services')
            ->assertOk()
            ->assertJsonPath('data.can_create', true);

        $this->actingAs($vendor, 'sanctum')
            ->putJson('/api/v1/vendor/services/'.$slug, [
                'title' => 'Кейтеринг на 80 гостей',
                'description' => 'Плов, салаты и чайный стол.',
                'category' => 'keytering',
                'city' => 'Самарканд',
                'price' => 15000000,
                'price_negotiable' => false,
                'service_type' => 'per_guest',
                'booking_method' => 'both',
            ])
            ->assertOk()
            ->assertJsonPath('data.service.title.ru', 'Кейтеринг на 80 гостей')
            ->assertJsonPath('data.service.city', 'Самарканд');

        $this->actingAs($vendor, 'sanctum')
            ->deleteJson('/api/v1/vendor/services/'.$slug)
            ->assertOk();

        $this->assertNull(Service::query()->where('slug', $slug)->first());
    }

    public function test_client_cannot_create_a_service(): void
    {
        $client = User::query()->where('email', 'client@bayramona.uz')->firstOrFail();

        $this->actingAs($client, 'sanctum')
            ->postJson('/api/v1/vendor/services', [
                'title' => 'Тест',
                'description' => 'Описание услуги для проверки.',
                'category' => 'keytering',
                'city' => 'Ташкент',
                'price' => 1000,
                'service_type' => 'piece',
                'booking_method' => 'form',
            ])
            ->assertForbidden();
    }

    public function test_plan_limit_blocks_extra_services(): void
    {
        $vendor = User::query()->where('email', 'vendor@bayramona.uz')->firstOrFail();

        $this->actingAs($vendor, 'sanctum')
            ->postJson('/api/v1/subscription-plans/basic/subscribe')
            ->assertCreated();

        $payload = [
            'title' => 'Новый зал',
            'description' => 'Ещё одна площадка для торжеств.',
            'category' => 'restorany-i-ploschadki',
            'city' => 'Ташкент',
            'price' => 5000000,
            'service_type' => 'daily',
            'booking_method' => 'form',
        ];

        $this->actingAs($vendor, 'sanctum')
            ->postJson('/api/v1/vendor/services', $payload)
            ->assertCreated();

        $this->actingAs($vendor, 'sanctum')
            ->postJson('/api/v1/vendor/services', $payload)
            ->assertStatus(422)
            ->assertJsonPath('error.code', 'service_limit');
    }
}
