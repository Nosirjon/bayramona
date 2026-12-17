<?php

namespace Tests\Feature;

use App\Models\Category;
use Database\Seeders\CategorySeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CategoryApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_public_categories_match_services_catalog(): void
    {
        $this->seed(CategorySeeder::class);

        $response = $this->getJson('/api/v1/categories')
            ->assertOk()
            ->assertJsonPath('ok', true);

        $items = $response->json('data.categories');
        $this->assertGreaterThanOrEqual(16, count($items));
        $this->assertSame('organizatory-meropriyatiy', $items[0]['slug']);
        $this->assertArrayHasKey('ru', $items[0]['name']);
        $this->assertArrayHasKey('uz', $items[0]['name']);
        $this->assertArrayHasKey('en', $items[0]['name']);
    }

    public function test_hidden_category_is_omitted_from_public_list(): void
    {
        $this->seed(CategorySeeder::class);
        Category::query()->where('code', 'c2')->update(['is_active' => false]);

        $slugs = collect($this->getJson('/api/v1/categories')->json('data.categories'))->pluck('slug');
        $this->assertFalse($slugs->contains('fotograf'));
    }
}
