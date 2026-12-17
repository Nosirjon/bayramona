<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\CrmProfile;
use App\Models\Order;
use App\Models\Service;
use App\Models\User;
use Database\Seeders\CatalogSeeder;
use Database\Seeders\CategorySeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class CrmProfileTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(CategorySeeder::class);
        $this->seed(CatalogSeeder::class);
        CrmProfile::syncCatalogue();
    }

    /** @return array{0: User, 1: Service} */
    private function vendorWithService(string $slug = 'osiyo-grand-hall'): array
    {
        $service = Service::query()->where('slug', $slug)->firstOrFail();
        $user = User::factory()->create(['role' => User::ROLE_VENDOR, 'email' => 'crm-'.$slug.'@example.com']);
        $service->vendor->update(['email' => $user->email]);

        return [$user, $service];
    }

    public function test_catalogue_seeds_profiles_and_assigns_categories(): void
    {
        $this->assertSame(count(config('crm.profiles')), CrmProfile::query()->count());
        $this->assertSame('venue', Category::query()->where('code', 'c1')->value('crm_profile_code'));
        $this->assertSame('photo', Category::query()->where('code', 'c2')->value('crm_profile_code'));

        $venue = CrmProfile::query()->where('code', 'venue')->firstOrFail();
        $this->assertSame('inquiry', $venue->defaultStageFor(Order::STATUS_PENDING));
        $this->assertSame(Order::STATUS_CONFIRMED, $venue->statusForStage('contract'));
    }

    public function test_vendor_gets_profiles_and_services_carry_their_profile(): void
    {
        [$user, $service] = $this->vendorWithService();
        Sanctum::actingAs($user);

        $profiles = collect($this->getJson('/api/v1/vendor/crm/profiles')->assertOk()->json('data.profiles'));
        $this->assertTrue($profiles->pluck('id')->contains('venue'));
        $this->assertSame('Банкет', $profiles->firstWhere('id', 'venue')['noun']['ru']);

        $this->getJson('/api/v1/vendor/services')
            ->assertOk()
            ->assertJsonPath('data.services.0.crm_profile', $service->category->crm_profile_code);
    }

    public function test_manual_booking_takes_a_stage_and_profile_fields(): void
    {
        [$user, $service] = $this->vendorWithService();
        Sanctum::actingAs($user);

        $this->postJson('/api/v1/vendor/crm/orders', [
            'service_slug' => $service->slug,
            'name' => 'Nilufar',
            'phone' => '+998 90 555 66 77',
            'date' => now()->addDays(20)->toDateString(),
            'guests' => 120,
            'stage' => 'tasting',
            'details' => ['hall' => 'Большой зал', 'menu' => 'Плов, салаты', 'tasting_at' => now()->addDays(5)->toDateString(), 'unknown' => 'x'],
            'notify_sms' => false,
        ])
            ->assertCreated()
            ->assertJsonPath('data.order.stage', 'tasting')
            ->assertJsonPath('data.order.status', Order::STATUS_PENDING)
            ->assertJsonPath('data.order.crm_profile', 'venue')
            ->assertJsonPath('data.order.details.hall', 'Большой зал')
            ->assertJsonMissingPath('data.order.details.unknown');

        $this->postJson('/api/v1/vendor/crm/orders', [
            'service_slug' => $service->slug,
            'name' => 'Nilufar',
            'phone' => '+998 90 555 66 78',
            'date' => now()->addDays(21)->toDateString(),
            'stage' => 'no-such-stage',
            'notify_sms' => false,
        ])->assertStatus(422);
    }

    public function test_vendor_moves_an_order_along_the_funnel(): void
    {
        [$user, $service] = $this->vendorWithService();
        $order = Order::query()->create([
            'number' => Order::makeNumber(),
            'service_id' => $service->id,
            'vendor_id' => $service->vendor_id,
            'client_name' => 'Madina',
            'client_phone' => '+998 90 111 22 33',
            'client_phone_digits' => '998901112233',
            'event_date' => now()->addDays(12)->toDateString(),
            'total_amount' => 10000000,
            'status' => Order::STATUS_PENDING,
            'stage' => 'inquiry',
            'payment_status' => Order::PAYMENT_UNPAID,
            'source' => Order::SOURCE_DIRECT,
        ]);
        Sanctum::actingAs($user);

        // Same core status, next stage: allowed.
        $this->patchJson('/api/v1/orders/'.$order->id, ['stage' => 'tasting'])
            ->assertOk()
            ->assertJsonPath('data.order.stage', 'tasting')
            ->assertJsonPath('data.order.status', Order::STATUS_PENDING);

        // Skipping straight to "event" (in_progress) from pending is not an allowed transition.
        $this->patchJson('/api/v1/orders/'.$order->id, ['stage' => 'event'])->assertStatus(403);

        // Contract = confirmed, which pending may move to.
        $this->patchJson('/api/v1/orders/'.$order->id, ['stage' => 'contract', 'details' => ['hall' => 'Малый зал']])
            ->assertOk()
            ->assertJsonPath('data.order.stage', 'contract')
            ->assertJsonPath('data.order.status', Order::STATUS_CONFIRMED)
            ->assertJsonPath('data.order.details.hall', 'Малый зал');

        // The detail endpoint returns the order with its timeline.
        $this->patchJson('/api/v1/orders/'.$order->id, ['vendor_note' => 'Звонил, подтвердил меню'])->assertOk();
        $detail = $this->getJson('/api/v1/orders/'.$order->id)->assertOk();
        $this->assertSame('contract', $detail->json('data.order.stage'));
        $this->assertTrue(collect($detail->json('data.comments'))->contains(fn ($c) => $c['kind'] === 'note' && str_contains($c['body'], 'меню')));
        $this->assertTrue(collect($detail->json('data.comments'))->contains(fn ($c) => $c['kind'] === 'change'));

        // A plain status change lands on the profile's first stage for that status.
        $this->patchJson('/api/v1/orders/'.$order->id, ['status' => Order::STATUS_COMPLETED])
            ->assertOk()
            ->assertJsonPath('data.order.stage', 'done');
    }

    public function test_admin_edits_a_profile_and_its_categories(): void
    {
        $admin = User::factory()->create(['role' => User::ROLE_ADMIN]);
        $photo = CrmProfile::query()->where('code', 'photo')->firstOrFail();

        $this->actingAs($admin)->put(route('admin.crm-profiles.update', $photo), [
            'name' => $photo->name,
            'noun' => ['ru' => 'Фотосессия', 'uz' => 'Fotosessiya', 'en' => 'Session'],
            'calendar_mode' => 'single',
            'core_fields' => ['time', 'hours'],
            'stages' => [
                ['code' => 'inquiry', 'status' => 'pending', 'name' => ['ru' => 'Заявка']],
                ['code' => 'deposit', 'status' => 'confirmed', 'name' => ['ru' => 'Аванс']],
                ['code' => 'shoot', 'status' => 'in_progress', 'name' => ['ru' => 'Съёмка']],
                ['code' => 'done', 'status' => 'completed', 'name' => ['ru' => 'Отдано']],
                ['code' => 'lost', 'status' => 'cancelled', 'name' => ['ru' => 'Отказ']],
                ['code' => '', 'status' => ''],
            ],
            'fields' => [
                ['key' => 'shoot_type', 'type' => 'select', 'label' => ['ru' => 'Вид'], 'options' => "wedding | Свадьба\nstudio | Студия | Studiya | Studio"],
                ['key' => '', 'type' => ''],
            ],
            'categories' => ['c2'],
            'sort_order' => 3,
            'is_active' => '1',
        ])->assertRedirect(route('admin.crm-profiles.index'));

        $photo->refresh();
        $this->assertSame('Фотосессия', $photo->noun['ru']);
        $this->assertCount(5, $photo->stageList());
        $this->assertSame('Аванс', $photo->stage('deposit')['name']['ru']);
        $this->assertSame('Studio', $photo->fieldList()[0]['options'][1]['label']['en']);
        $this->assertSame('photo', Category::query()->where('code', 'c2')->value('crm_profile_code'));
        $this->assertNull(Category::query()->where('code', 'c7')->value('crm_profile_code'));

        // A funnel without a stage for every status is rejected.
        $this->actingAs($admin)->from(route('admin.crm-profiles.edit', $photo))->put(route('admin.crm-profiles.update', $photo), [
            'name' => $photo->name,
            'noun' => $photo->noun,
            'calendar_mode' => 'single',
            'stages' => [['code' => 'inquiry', 'status' => 'pending', 'name' => ['ru' => 'Заявка']]],
            'is_active' => '1',
        ])->assertSessionHasErrors('stages');
    }
}
