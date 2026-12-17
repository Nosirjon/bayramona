<?php

namespace Tests\Feature;

use App\Models\City;
use App\Models\User;
use Database\Seeders\CitySeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CityApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_public_cities_are_active_and_translated(): void
    {
        $this->seed(CitySeeder::class);

        $response = $this->getJson('/api/v1/cities')
            ->assertOk()
            ->assertJsonPath('ok', true);

        $items = $response->json('data.cities');
        $this->assertNotEmpty($items);
        $this->assertSame('tashkent', $items[0]['slug']);
        $this->assertSame('Ташкент', $items[0]['name']['ru']);
        $this->assertSame('Toshkent', $items[0]['name']['uz']);
        $this->assertSame('Tashkent', $items[0]['name']['en']);
        $this->assertNotNull($items[0]['latitude']);
    }

    public function test_hidden_city_is_omitted_from_public_list(): void
    {
        $this->seed(CitySeeder::class);
        City::query()->where('slug', 'namangan')->update(['is_active' => false]);

        $slugs = collect($this->getJson('/api/v1/cities')->json('data.cities'))->pluck('slug');
        $this->assertFalse($slugs->contains('namangan'));
        $this->assertTrue($slugs->contains('tashkent'));
    }

    public function test_admin_can_create_and_rename_city(): void
    {
        $this->seed(CitySeeder::class);
        $admin = User::factory()->create(['role' => User::ROLE_ADMIN]);

        $this->actingAs($admin)
            ->post(route('admin.cities.store'), [
                'name' => ['ru' => 'Хива', 'uz' => 'Xiva', 'en' => 'Khiva'],
                'slug' => 'khiva',
                'latitude' => 41.3783,
                'longitude' => 60.3639,
                'sort_order' => 20,
                'is_active' => '1',
            ])
            ->assertRedirect(route('admin.cities.index'));

        $this->assertDatabaseHas('cities', ['slug' => 'khiva']);
        $this->assertContains('Хива', City::names());
    }
}
