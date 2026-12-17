<?php

namespace Tests\Feature;

use App\Models\Service;
use App\Models\User;
use Database\Seeders\CatalogSeeder;
use Database\Seeders\CategorySeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class AdminServiceTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_edit_service_with_upload_and_details(): void
    {
        Storage::fake('public');
        $this->seed(CategorySeeder::class);
        $this->seed(CatalogSeeder::class);

        $admin = User::factory()->create(['role' => User::ROLE_ADMIN]);
        $service = Service::query()->where('code', 's1')->firstOrFail();
        $kept = $service->images;
        $upload = UploadedFile::fake()->image('hall.jpg', 800, 600);

        $this->actingAs($admin)
            ->put(route('admin.services.update', $service), [
                'vendor_id' => $service->vendor_id,
                'category_id' => $service->category_id,
                'title' => ['ru' => 'Банкет Royal Rose', 'uz' => 'Royal Rose banketi', 'en' => 'Royal Rose banquet'],
                'description' => ['ru' => 'Зал с кухней', 'uz' => 'Oshxonali zal', 'en' => 'Hall with kitchen'],
                'additional_info' => ['ru' => 'Плов и чайный стол входят', 'uz' => 'Palov kiradi', 'en' => 'Palov included'],
                'price' => 180000000,
                'service_type' => 'per_guest',
                'booking_method' => 'both',
                'city' => 'Ташкент',
                'slug' => 'royal-rose-banquet',
                'phone' => '+998 71 200 11 11',
                'moderation_status' => Service::MODERATION_APPROVED,
                'requires_date' => '1',
                'advance_booking_days' => 7,
                'available_days' => [4, 5, 6],
                'keep_images' => $kept,
                'images' => [$upload],
            ])
            ->assertRedirect(route('admin.services.edit', $service));

        $service->refresh();
        $this->assertSame('Плов и чайный стол входят', $service->additional_info['ru']);
        $this->assertTrue($service->requires_date);
        $this->assertSame([4, 5, 6], $service->available_days);
        $images = $service->images;
        $this->assertCount(count($kept) + 1, $images);
        Storage::disk('public')->assertExists(end($images));

        $this->getJson('/api/v1/services/royal-rose-banquet')
            ->assertOk()
            ->assertJsonPath('data.service.additional_info.ru', 'Плов и чайный стол входят')
            ->assertJsonPath('data.service.phone', '+998 71 200 11 11');
    }

    public function test_admin_can_save_service_seo_fields(): void
    {
        $this->seed(CategorySeeder::class);
        $this->seed(CatalogSeeder::class);

        $admin = User::factory()->create(['role' => User::ROLE_ADMIN]);
        $service = Service::query()->where('code', 's1')->firstOrFail();

        $this->actingAs($admin)
            ->put(route('admin.services.update', $service), [
                'vendor_id' => $service->vendor_id,
                'category_id' => $service->category_id,
                'title' => $service->title,
                'description' => $service->description,
                'price' => $service->price,
                'service_type' => $service->service_type,
                'booking_method' => $service->booking_method,
                'city' => $service->city,
                'slug' => 'royal-rose-banquet',
                'moderation_status' => Service::MODERATION_APPROVED,
                'keep_images' => $service->images,
                'seo' => [
                    'ru' => [
                        'title' => 'Банкетный зал Royal Rose в Ташкенте',
                        'description' => 'Зал на 150–300 гостей с президиумом и кухней. Свадьбы и юбилеи.',
                        'keywords' => 'банкетный зал, свадьба Ташкент, Royal Rose',
                    ],
                    'uz' => [
                        'title' => 'Royal Rose banket zali',
                        'description' => '150–300 mehmonlik zal.',
                        'keywords' => 'banket zali, to‘y Toshkent',
                    ],
                    'en' => [
                        'title' => 'Royal Rose banquet hall Tashkent',
                        'description' => 'Hall for 150–300 guests with kitchen.',
                        'keywords' => 'banquet hall, wedding Tashkent',
                    ],
                ],
            ])
            ->assertRedirect(route('admin.services.edit', $service));

        $service->refresh();
        $this->assertSame('Банкетный зал Royal Rose в Ташкенте', $service->seo['ru']['title']);

        $this->actingAs($admin)
            ->get(route('admin.services.edit', $service))
            ->assertOk()
            ->assertSee('SEO')
            ->assertSee('Банкетный зал Royal Rose в Ташкенте')
            ->assertSee('Адрес страницы (slug)');

        $this->getJson('/api/v1/services/royal-rose-banquet')
            ->assertOk()
            ->assertJsonPath('data.service.seo.title.ru', 'Банкетный зал Royal Rose в Ташкенте')
            ->assertJsonPath('data.service.seo.keywords.ru', 'банкетный зал, свадьба Ташкент, Royal Rose');
    }

    public function test_admin_can_remove_gallery_image(): void
    {
        Storage::fake('public');
        $this->seed(CategorySeeder::class);
        $this->seed(CatalogSeeder::class);

        $admin = User::factory()->create(['role' => User::ROLE_ADMIN]);
        $service = Service::query()->where('code', 's1')->firstOrFail();
        $first = $service->images[0];

        $this->actingAs($admin)
            ->put(route('admin.services.update', $service), [
                'vendor_id' => $service->vendor_id,
                'category_id' => $service->category_id,
                'title' => $service->title,
                'description' => $service->description,
                'price' => $service->price,
                'service_type' => $service->service_type,
                'booking_method' => $service->booking_method,
                'city' => $service->city,
                'moderation_status' => Service::MODERATION_APPROVED,
                'keep_images' => array_slice($service->images, 1),
                'keep_videos' => $service->videos ?? [],
            ])
            ->assertRedirect();

        $service->refresh();
        $this->assertFalse(in_array($first, $service->images, true));
    }

    public function test_admin_services_list_is_paginated(): void
    {
        $this->seed(CategorySeeder::class);
        $this->seed(CatalogSeeder::class);

        $admin = User::factory()->create(['role' => User::ROLE_ADMIN]);

        $this->actingAs($admin)
            ->get(route('admin.services.index'))
            ->assertOk()
            ->assertSee('1–10 из 17')
            ->assertSee('Дальше');

        $this->actingAs($admin)
            ->get(route('admin.services.index', ['page' => 2]))
            ->assertOk()
            ->assertSee('11–17 из 17')
            ->assertSee('Назад');
    }

    public function test_admin_can_upload_and_delete_service_image_immediately(): void
    {
        Storage::fake('public');
        $this->seed(CategorySeeder::class);
        $this->seed(CatalogSeeder::class);

        $admin = User::factory()->create(['role' => User::ROLE_ADMIN]);
        $service = Service::query()->where('code', 's1')->firstOrFail();
        $before = count($service->images ?? []);

        $upload = $this->actingAs($admin)
            ->postJson(route('admin.services.images.store', $service), [
                'file' => UploadedFile::fake()->image('instant.jpg', 640, 480),
            ])
            ->assertOk()
            ->json();

        $this->assertNotEmpty($upload['path']);
        Storage::disk('public')->assertExists($upload['path']);
        $service->refresh();
        $this->assertCount($before + 1, $service->images);
        $this->assertContains($upload['path'], $service->images);

        $reordered = array_values(array_unique(array_merge([$upload['path']], $service->images)));
        $this->actingAs($admin)
            ->putJson(route('admin.services.images.reorder', $service), [
                'paths' => $reordered,
            ])
            ->assertOk()
            ->assertJsonPath('paths.0', $upload['path']);

        $service->refresh();
        $this->assertSame($upload['path'], $service->images[0]);

        $this->actingAs($admin)
            ->deleteJson(route('admin.services.images.destroy', $service), [
                'path' => $upload['path'],
            ])
            ->assertOk();

        Storage::disk('public')->assertMissing($upload['path']);
        $service->refresh();
        $this->assertFalse(in_array($upload['path'], $service->images, true));
        $this->assertCount($before, $service->images);
    }
}
