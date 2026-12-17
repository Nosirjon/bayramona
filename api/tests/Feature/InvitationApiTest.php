<?php

namespace Tests\Feature;

use App\Models\Invitation;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class InvitationApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_active_user_can_create_and_publish_invitation(): void
    {
        $user = User::factory()->create(['role' => User::ROLE_CLIENT]);

        $create = $this->actingAs($user, 'sanctum')
            ->postJson('/api/v1/invitations', [
                'bride_name' => 'Мадина',
                'groom_name' => 'Жахонгир',
                'title' => 'Мадина и Жахонгир',
                'date' => '2026-10-18T16:00:00',
                'location_name' => 'Royal Rose Hall',
                'address' => 'ул. Амира Темура, 12',
                'city' => 'Ташкент',
                'template' => 'silk',
                'message' => 'Ждём вас',
                'dress_code' => 'Evening',
                'schedule' => [
                    ['time' => '16:00', 'title' => 'Сбор гостей', 'description' => 'Фойе'],
                    ['time' => '17:00', 'title' => 'Никах'],
                ],
                'music_url' => '/music/nocturne.m4a',
                'rsvp_enabled' => true,
                'countdown_enabled' => true,
            ])
            ->assertCreated()
            ->assertJsonPath('ok', true)
            ->assertJsonPath('data.invitation.music_url', '/music/nocturne.m4a')
            ->assertJsonPath('data.invitation.countdown_enabled', true);

        $slug = $create->json('data.invitation.slug');
        $this->assertNotEmpty($slug);

        $this->app['auth']->forgetGuards();

        $this->getJson('/api/v1/invitations/'.$slug)
            ->assertOk()
            ->assertJsonPath('data.invitation.bride_name', 'Мадина')
            ->assertJsonPath('data.invitation.template', 'silk')
            ->assertJsonPath('data.is_owner', false);

        $this->postJson('/api/v1/invitations/'.$slug.'/rsvp', [
            'name' => 'Алишер',
            'guests_count' => 2,
            'status' => 'yes',
            'note' => 'Будем',
        ])
            ->assertCreated()
            ->assertJsonPath('data.rsvp.status', 'yes');

        $this->actingAs($user, 'sanctum')
            ->getJson('/api/v1/invitations/'.$slug.'/rsvps')
            ->assertOk()
            ->assertJsonCount(1, 'data.rsvps');
    }

    public function test_owner_can_upload_a_cover_photo_and_old_cover_is_removed_on_replace(): void
    {
        Storage::fake('public');
        $user = User::factory()->create(['role' => User::ROLE_CLIENT]);

        $upload = $this->actingAs($user, 'sanctum')
            ->post('/api/v1/invitations/upload', ['image' => UploadedFile::fake()->image('cover.jpg', 900, 1200)])
            ->assertCreated()
            ->assertJsonPath('ok', true);

        $url = $upload->json('data.url');
        $this->assertStringContainsString('/storage/invitations/', $url);
        $path = substr($url, strpos($url, 'invitations/'));
        Storage::disk('public')->assertExists($path);

        $slug = $this->actingAs($user, 'sanctum')
            ->postJson('/api/v1/invitations', ['bride_name' => 'A', 'groom_name' => 'B', 'cover_image' => $url])
            ->assertCreated()
            ->json('data.invitation.slug');

        $this->actingAs($user, 'sanctum')
            ->putJson("/api/v1/invitations/{$slug}", ['cover_image' => 'https://example.com/other.jpg'])
            ->assertOk();

        Storage::disk('public')->assertMissing($path);
    }

    public function test_owner_can_upload_a_music_track(): void
    {
        Storage::fake('public');
        $user = User::factory()->create(['role' => User::ROLE_CLIENT]);

        $upload = $this->actingAs($user, 'sanctum')
            ->post('/api/v1/invitations/upload-audio', ['audio' => UploadedFile::fake()->create('song.mp3', 1200, 'audio/mpeg')])
            ->assertCreated();

        $url = $upload->json('data.url');
        $this->assertStringContainsString('/storage/invitations/audio/', $url);
        Storage::disk('public')->assertExists(substr($url, strpos($url, 'invitations/')));

        $this->actingAs($user, 'sanctum')
            ->post('/api/v1/invitations/upload-audio', ['audio' => UploadedFile::fake()->create('doc.pdf', 100, 'application/pdf')])
            ->assertStatus(422);
    }

    public function test_single_name_events_need_only_one_name(): void
    {
        $user = User::factory()->create(['role' => User::ROLE_CLIENT]);

        $this->actingAs($user, 'sanctum')
            ->postJson('/api/v1/invitations', ['event_type' => 'birthday', 'bride_name' => 'Азиз', 'title' => '30 лет'])
            ->assertCreated()
            ->assertJsonPath('data.invitation.event_type', 'birthday')
            ->assertJsonPath('data.invitation.groom_name', '')
            ->assertJsonPath('data.invitation.title', '30 лет');

        $this->actingAs($user, 'sanctum')
            ->postJson('/api/v1/invitations', ['event_type' => 'birthday', 'bride_name' => 'Азиз'])
            ->assertCreated()
            ->assertJsonPath('data.invitation.title', 'Азиз');
    }

    public function test_replacing_a_cover_never_deletes_files_outside_the_invitations_folder(): void
    {
        Storage::fake('public');
        Storage::disk('public')->put('services/vendor-photo.jpg', 'x');
        $user = User::factory()->create(['role' => User::ROLE_CLIENT]);
        $foreign = rtrim((string) config('app.url'), '/').'/storage/services/vendor-photo.jpg';

        $slug = $this->actingAs($user, 'sanctum')
            ->postJson('/api/v1/invitations', ['bride_name' => 'A', 'groom_name' => 'B', 'cover_image' => $foreign])
            ->assertCreated()
            ->json('data.invitation.slug');

        $this->actingAs($user, 'sanctum')
            ->putJson("/api/v1/invitations/{$slug}", ['cover_image' => 'https://example.com/other.jpg'])
            ->assertOk();
        $this->actingAs($user, 'sanctum')->deleteJson("/api/v1/invitations/{$slug}")->assertOk();

        Storage::disk('public')->assertExists('services/vendor-photo.jpg');
    }

    public function test_prune_command_removes_only_old_unreferenced_uploads(): void
    {
        Storage::fake('public');
        $disk = Storage::disk('public');
        $disk->put('invitations/kept.jpg', 'x');
        $disk->put('invitations/orphan.jpg', 'x');
        $disk->put('invitations/audio/orphan.m4a', 'x');
        $user = User::factory()->create(['role' => User::ROLE_CLIENT]);
        $this->actingAs($user, 'sanctum')
            ->postJson('/api/v1/invitations', ['bride_name' => 'A', 'groom_name' => 'B', 'cover_image' => rtrim((string) config('app.url'), '/').'/storage/invitations/kept.jpg'])
            ->assertCreated();

        $this->artisan('invitations:prune-uploads', ['--hours' => 0])->assertSuccessful();

        $disk->assertExists('invitations/kept.jpg');
        $disk->assertMissing('invitations/orphan.jpg');
        $disk->assertMissing('invitations/audio/orphan.m4a');
    }

    public function test_guest_cannot_create_invitation(): void
    {
        $this->postJson('/api/v1/invitations', [
            'bride_name' => 'A',
            'groom_name' => 'B',
        ])->assertUnauthorized();
    }

    public function test_unpublished_invitation_is_hidden_from_public(): void
    {
        $user = User::factory()->create(['role' => User::ROLE_CLIENT]);
        $invitation = Invitation::query()->create([
            'user_id' => $user->id,
            'slug' => 'private-invite',
            'title' => 'Private',
            'bride_name' => 'A',
            'groom_name' => 'B',
            'template' => 'night',
            'is_published' => false,
            'rsvp_enabled' => true,
        ]);

        $this->getJson('/api/v1/invitations/'.$invitation->slug)->assertNotFound();

        $this->actingAs($user, 'sanctum')
            ->getJson('/api/v1/invitations/'.$invitation->slug)
            ->assertOk()
            ->assertJsonPath('data.is_owner', true);
    }

    public function test_owner_can_change_theme_music_and_clear_optional_fields(): void
    {
        $user = User::factory()->create(['role' => User::ROLE_CLIENT]);
        $invitation = Invitation::query()->create([
            'user_id' => $user->id,
            'slug' => 'studio-invite',
            'title' => 'A & B',
            'bride_name' => 'A',
            'groom_name' => 'B',
            'template' => 'silk',
            'dress_code' => 'Black tie',
            'music_url' => '/music/nocturne.m4a',
            'rsvp_enabled' => true,
            'countdown_enabled' => true,
            'is_published' => true,
        ]);

        $this->actingAs($user, 'sanctum')
            ->putJson('/api/v1/invitations/'.$invitation->slug, [
                'bride_name' => 'Мадина',
                'groom_name' => 'Жахонгир',
                'template' => 'night',
                'dress_code' => null,
                'music_url' => 'https://example.com/song.mp3',
                'map_url' => 'https://yandex.ru/maps/?text=Tashkent',
                'countdown_enabled' => false,
                'rsvp_enabled' => false,
            ])
            ->assertOk()
            ->assertJsonPath('data.invitation.template', 'night')
            ->assertJsonPath('data.invitation.dress_code', null)
            ->assertJsonPath('data.invitation.music_url', 'https://example.com/song.mp3')
            ->assertJsonPath('data.invitation.countdown_enabled', false)
            ->assertJsonPath('data.invitation.rsvp_enabled', false);
    }

    public function test_update_accepts_an_empty_title_and_reports_errors_in_russian(): void
    {
        $user = User::factory()->create(['role' => User::ROLE_CLIENT]);
        $invitation = Invitation::query()->create([
            'user_id' => $user->id,
            'slug' => 'empty-title',
            'title' => 'A & B',
            'bride_name' => 'A',
            'groom_name' => 'B',
            'template' => 'marble',
            'is_published' => true,
        ]);

        // The studio sends "" for an untouched title; it must not be rejected.
        $this->actingAs($user, 'sanctum')
            ->putJson('/api/v1/invitations/'.$invitation->slug, ['title' => '', 'bride_name' => 'Гузаль', 'groom_name' => 'Бобур'])
            ->assertOk()
            ->assertJsonPath('data.invitation.title', 'Гузаль & Бобур');

        $this->actingAs($user, 'sanctum')
            ->withHeader('Accept-Language', 'ru')
            ->putJson('/api/v1/invitations/'.$invitation->slug, ['bride_name' => ''])
            ->assertStatus(422)
            ->assertJsonPath('error.fields.bride_name.0', 'Поле имя невесты обязательно.');
    }
}
