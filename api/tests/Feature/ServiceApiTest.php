<?php

namespace Tests\Feature;

use App\Models\Service;
use App\Models\User;
use Database\Seeders\CatalogSeeder;
use Database\Seeders\CategorySeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ServiceApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_public_services_match_catalog(): void
    {
        $this->seed(CategorySeeder::class);
        $this->seed(CatalogSeeder::class);

        $response = $this->getJson('/api/v1/services')
            ->assertOk()
            ->assertJsonPath('ok', true)
            ->assertJsonPath('data.meta.total', 17)
            ->assertJsonPath('data.meta.page', 1)
            ->assertJsonPath('data.meta.has_more', false);

        $items = collect($response->json('data.services'));
        $this->assertCount(17, $items);
        $this->assertSame(17, (int) $response->json('data.meta.facet_total'));
        $this->assertNotEmpty($response->json('data.meta.category_counts'));

        $service = $items->firstWhere('id', 's1');
        $this->assertNotNull($service);
        $this->assertSame('royal-rose-banquet', $service['slug']);
        $this->assertArrayHasKey('ru', $service['title']);
        $this->assertSame('v1', $service['vendor_id']);
        $this->assertSame('c1', $service['category_id']);
        $this->assertSame('Royal Rose Hall', $service['vendor']['name']);
    }

    public function test_public_services_are_paginated(): void
    {
        $this->seed(CategorySeeder::class);
        $this->seed(CatalogSeeder::class);

        $page1 = $this->getJson('/api/v1/services?per_page=5&page=1')
            ->assertOk()
            ->assertJsonPath('data.meta.per_page', 5)
            ->assertJsonPath('data.meta.page', 1)
            ->assertJsonPath('data.meta.total', 17)
            ->assertJsonPath('data.meta.last_page', 4)
            ->assertJsonPath('data.meta.has_more', true);

        $this->assertCount(5, $page1->json('data.services'));

        $page2 = $this->getJson('/api/v1/services?per_page=5&page=2')
            ->assertOk()
            ->assertJsonPath('data.meta.page', 2)
            ->assertJsonPath('data.meta.has_more', true);

        $this->assertCount(5, $page2->json('data.services'));
        $this->assertEmpty(
            array_intersect(
                collect($page1->json('data.services'))->pluck('id')->all(),
                collect($page2->json('data.services'))->pluck('id')->all(),
            )
        );

        $filtered = $this->getJson('/api/v1/services?category=restorany-i-ploschadki&per_page=2')
            ->assertOk();

        $this->assertLessThanOrEqual(2, count($filtered->json('data.services')));
        $this->assertGreaterThan(0, (int) $filtered->json('data.meta.total'));
        // facet_total ignores category filter, so it must be >= filtered total
        $this->assertGreaterThanOrEqual(
            (int) $filtered->json('data.meta.total'),
            (int) $filtered->json('data.meta.facet_total'),
        );
        $this->assertSame(
            (int) $filtered->json('data.meta.facet_total'),
            (int) array_sum($filtered->json('data.meta.category_counts'))
        );
    }

    public function test_hidden_service_is_omitted_from_public_list(): void
    {
        $this->seed(CategorySeeder::class);
        $this->seed(CatalogSeeder::class);
        Service::query()->where('code', 's1')->update(['is_active' => false]);

        $slugs = collect($this->getJson('/api/v1/services')->json('data.services'))->pluck('slug');
        $this->assertFalse($slugs->contains('royal-rose-banquet'));
        $this->assertCount(16, $slugs);

        $this->getJson('/api/v1/services/royal-rose-banquet')
            ->assertNotFound()
            ->assertJsonPath('ok', false);
    }

    public function test_pending_service_is_hidden_until_approved(): void
    {
        $this->seed(CategorySeeder::class);
        $this->seed(CatalogSeeder::class);
        Service::query()->where('code', 's1')->update([
            'moderation_status' => Service::MODERATION_PENDING,
            'is_active' => false,
        ]);

        $this->getJson('/api/v1/services/royal-rose-banquet')->assertNotFound();

        $admin = User::factory()->create(['role' => User::ROLE_ADMIN]);
        $service = Service::query()->where('code', 's1')->firstOrFail();
        $this->actingAs($admin)
            ->patch(route('admin.services.moderate', $service), ['moderation_status' => Service::MODERATION_APPROVED])
            ->assertRedirect();

        $this->getJson('/api/v1/services/royal-rose-banquet')
            ->assertOk()
            ->assertJsonPath('data.service.slug', 'royal-rose-banquet');
        $this->assertNotEmpty($this->getJson('/api/v1/services/royal-rose-banquet')->json('data.service.images'));
    }

    public function test_service_show_includes_similar(): void
    {
        $this->seed(CategorySeeder::class);
        $this->seed(CatalogSeeder::class);

        $response = $this->getJson('/api/v1/services/royal-rose-banquet')
            ->assertOk()
            ->assertJsonPath('ok', true)
            ->assertJsonPath('data.service.slug', 'royal-rose-banquet');

        $similar = $response->json('data.similar');
        $this->assertNotEmpty($similar);
        $this->assertSame('c1', $similar[0]['category_id']);
        $this->assertNotSame('s1', $similar[0]['id']);
    }

    public function test_opening_a_service_increments_view_count_once_per_ip(): void
    {
        $this->seed(CategorySeeder::class);
        $this->seed(CatalogSeeder::class);

        $service = Service::query()->where('slug', 'royal-transfer')->firstOrFail();
        $before = $service->view_count;

        $this->getJson('/api/v1/services/royal-transfer')
            ->assertOk()
            ->assertJsonPath('data.service.view_count', $before);

        $this->postJson('/api/v1/services/royal-transfer/view')
            ->assertOk()
            ->assertJsonPath('data.view_count', $before + 1);

        $this->postJson('/api/v1/services/royal-transfer/view')
            ->assertOk()
            ->assertJsonPath('data.view_count', $before + 1);

        $this->withServerVariables(['REMOTE_ADDR' => '10.20.30.40'])
            ->postJson('/api/v1/services/royal-transfer/view')
            ->assertOk()
            ->assertJsonPath('data.view_count', $before + 2);

        $this->withHeaders(['User-Agent' => 'Mozilla/5.0 (compatible; Googlebot/2.1)'])
            ->withServerVariables(['REMOTE_ADDR' => '10.20.30.50'])
            ->postJson('/api/v1/services/royal-transfer/view')
            ->assertOk()
            ->assertJsonPath('data.view_count', $before + 2);

        $this->assertSame($before + 2, $service->fresh()->view_count);
    }

    public function test_search_facets_do_not_fail_on_ambiguous_slug(): void
    {
        $this->seed(CategorySeeder::class);
        $this->seed(CatalogSeeder::class);

        $this->getJson('/api/v1/services?q=Liliya&city='.rawurlencode('Ташкент'))
            ->assertOk()
            ->assertJsonPath('ok', true);
    }
}
