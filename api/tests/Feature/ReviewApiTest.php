<?php

namespace Tests\Feature;

use App\Models\Review;
use App\Models\Service;
use App\Models\User;
use Database\Seeders\CatalogSeeder;
use Database\Seeders\CategorySeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ReviewApiTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(CategorySeeder::class);
        $this->seed(CatalogSeeder::class);
    }

    public function test_guest_sees_empty_reviews_and_cannot_post(): void
    {
        $this->getJson('/api/v1/services/royal-rose-banquet/reviews')
            ->assertOk()
            ->assertJsonPath('ok', true)
            ->assertJsonPath('data.reviews', [])
            ->assertJsonPath('data.my_review', null);

        $this->postJson('/api/v1/services/royal-rose-banquet/reviews', [
            'rating' => 5,
            'comment' => 'Зал красивый, кухня справилась.',
        ])->assertUnauthorized();
    }

    public function test_registered_user_can_submit_review_pending_until_approved(): void
    {
        $client = User::factory()->create(['role' => User::ROLE_CLIENT]);
        $token = $client->createToken('web')->plainTextToken;

        $create = $this->withToken($token)
            ->postJson('/api/v1/services/royal-rose-banquet/reviews', [
                'rating' => 5,
                'comment' => 'Зал красивый, кухня справилась с гостями.',
            ])
            ->assertCreated()
            ->assertJsonPath('ok', true)
            ->assertJsonPath('data.my_review.status', Review::MODERATION_PENDING)
            ->assertJsonPath('data.reviews', []);

        $this->assertSame(0, $create->json('data.reviews_count'));

        $this->getJson('/api/v1/services/royal-rose-banquet/reviews')
            ->assertOk()
            ->assertJsonPath('data.reviews', []);

        $admin = User::factory()->create(['role' => User::ROLE_ADMIN]);
        $review = Review::query()->firstOrFail();

        $this->actingAs($admin)
            ->patch(route('admin.reviews.moderate', $review), [
                'moderation_status' => Review::MODERATION_APPROVED,
            ])
            ->assertRedirect();

        $public = $this->getJson('/api/v1/services/royal-rose-banquet/reviews')
            ->assertOk()
            ->assertJsonPath('data.reviews_count', 1)
            ->assertJsonPath('data.rating', 5)
            ->assertJsonPath('data.reviews.0.author', $client->name);

        $this->assertCount(1, $public->json('data.reviews'));

        $this->getJson('/api/v1/services/royal-rose-banquet')
            ->assertOk()
            ->assertJsonPath('data.service.reviews_count', 1)
            ->assertJsonPath('data.reviews.0.comment', 'Зал красивый, кухня справилась с гостями.')
            ->assertJsonPath('data.breakdown.5', 1);
    }

    public function test_user_can_update_own_review_and_it_returns_to_moderation(): void
    {
        $client = User::factory()->create(['role' => User::ROLE_CLIENT]);
        $token = $client->createToken('web')->plainTextToken;
        $service = Service::query()->where('code', 's1')->firstOrFail();

        Review::query()->create([
            'user_id' => $client->id,
            'service_id' => $service->id,
            'rating' => 4,
            'comment' => 'Было хорошо, но шумно вечером.',
            'moderation_status' => Review::MODERATION_APPROVED,
        ]);

        $this->withToken($token)
            ->postJson('/api/v1/services/royal-rose-banquet/reviews', [
                'rating' => 5,
                'comment' => 'После уточнения — отличный зал и кухня.',
            ])
            ->assertOk()
            ->assertJsonPath('data.my_review.status', Review::MODERATION_PENDING)
            ->assertJsonPath('data.reviews', []);

        $this->assertSame(1, Review::query()->count());
        $this->assertSame(Review::MODERATION_PENDING, Review::query()->first()->moderation_status);
    }

    public function test_vendor_cannot_review_own_service(): void
    {
        $service = Service::query()->where('code', 's1')->firstOrFail();
        $vendorUser = User::factory()->create([
            'role' => User::ROLE_VENDOR,
            'email' => $service->vendor->email,
        ]);
        $token = $vendorUser->createToken('web')->plainTextToken;

        $this->withToken($token)
            ->postJson('/api/v1/services/royal-rose-banquet/reviews', [
                'rating' => 5,
                'comment' => 'Сами себе хвалим зал и кухню.',
            ])
            ->assertForbidden()
            ->assertJsonPath('error.code', 'own_service');
    }

    public function test_admin_reviews_page_renders(): void
    {
        $admin = User::factory()->create(['role' => User::ROLE_ADMIN]);

        $this->actingAs($admin)
            ->get(route('admin.reviews.index'))
            ->assertOk()
            ->assertSee('Отзывы');
    }

    public function test_admin_reviews_pagination_keeps_filters(): void
    {
        $this->seed(CategorySeeder::class);
        $this->seed(CatalogSeeder::class);
        $this->seed(\Database\Seeders\ReviewSeeder::class);

        $admin = User::factory()->create(['role' => User::ROLE_ADMIN]);

        $this->actingAs($admin)
            ->get(route('admin.reviews.index', ['status' => 'approved', 'page' => 2]))
            ->assertOk()
            ->assertSee('из')
            ->assertSee('Назад');
    }

    public function test_admin_can_bulk_approve_selected_and_all_pending(): void
    {
        $this->seed(CategorySeeder::class);
        $this->seed(CatalogSeeder::class);

        $service = Service::query()->where('code', 's1')->firstOrFail();
        $users = User::factory()->count(3)->create(['role' => User::ROLE_CLIENT]);
        $reviews = $users->map(function (User $user) use ($service) {
            return Review::query()->create([
                'user_id' => $user->id,
                'service_id' => $service->id,
                'rating' => 5,
                'comment' => 'Зал собрали спокойно, кухня не подвела гостей.',
                'moderation_status' => Review::MODERATION_PENDING,
            ]);
        });

        $admin = User::factory()->create(['role' => User::ROLE_ADMIN]);
        $selected = $reviews->take(2)->pluck('id')->all();

        $this->actingAs($admin)
            ->patch(route('admin.reviews.bulk'), [
                'ids' => $selected,
                'moderation_status' => Review::MODERATION_APPROVED,
            ])
            ->assertRedirect();

        $this->assertSame(2, Review::query()->approved()->count());
        $this->assertSame(1, Review::query()->pending()->count());

        $this->actingAs($admin)
            ->post(route('admin.reviews.approve-pending'))
            ->assertRedirect();

        $this->assertSame(3, Review::query()->approved()->count());
        $this->assertSame(0, Review::query()->pending()->count());
    }
}
