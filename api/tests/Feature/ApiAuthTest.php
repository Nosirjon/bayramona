<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class ApiAuthTest extends TestCase
{
    use RefreshDatabase;

    public function test_sms_and_register_issue_bearer_token(): void
    {
        $phone = '+998 90 123 45 67';

        $this->postJson('/api/v1/auth/sms/send', ['phone' => $phone])
            ->assertOk()
            ->assertJsonPath('ok', true)
            ->assertJsonPath('data.phone', $phone)
            ->assertJsonPath('data.ttl', 600);

        $this->postJson('/api/v1/auth/sms/verify', [
            'phone' => $phone,
            'code' => '123456',
            'platform' => 'ios',
            'device_name' => 'iPhone',
        ])
            ->assertOk()
            ->assertJsonPath('ok', true)
            ->assertJsonPath('data.need_profile', true)
            ->assertJsonPath('data.token', null);

        $register = $this->postJson('/api/v1/auth/sms/register', [
            'phone' => $phone,
            'code' => '123456',
            'name' => 'Madina',
            'role' => 'client',
            'locale' => 'uz',
            'platform' => 'ios',
            'device_name' => 'iPhone',
        ])->assertCreated()->assertJsonPath('ok', true);

        $token = $register->json('data.token');
        $this->assertNotEmpty($token);
        $this->assertSame('Bearer', $register->json('data.token_type'));
        $this->assertSame('uz', $register->json('data.user.locale'));
        $this->assertSame('client', $register->json('data.user.role'));

        $this->withToken($token)
            ->getJson('/api/v1/auth/me', ['X-Locale' => 'uz'])
            ->assertOk()
            ->assertJsonPath('data.user.name', 'Madina');
    }

    public function test_login_from_android_and_legacy_path(): void
    {
        $user = User::factory()->create([
            'email' => 'client@bayramona.uz',
            'password' => 'password',
        ]);

        $this->postJson('/api/auth/login', [
            'identifier' => $user->email,
            'password' => 'password',
            'platform' => 'android',
            'device_name' => 'Pixel',
        ])
            ->assertOk()
            ->assertJsonPath('ok', true)
            ->assertJsonPath('data.user.email', $user->email)
            ->assertJsonPath('data.token_type', 'Bearer');
    }

    public function test_inactive_user_cannot_use_token(): void
    {
        $user = User::factory()->create([
            'password' => 'password',
            'is_active' => false,
        ]);

        $this->postJson('/api/v1/auth/login', [
            'identifier' => $user->email,
            'password' => 'password',
        ])
            ->assertForbidden()
            ->assertJsonPath('error.code', 'inactive');
    }

    public function test_unauthenticated_api_returns_json_not_admin_redirect(): void
    {
        $this->getJson('/api/v1/auth/me')
            ->assertUnauthorized()
            ->assertJsonPath('ok', false)
            ->assertJsonPath('error.code', 'unauthenticated');
    }

    public function test_error_message_follows_locale_header(): void
    {
        $this->postJson('/api/v1/auth/sms/send', ['phone' => '123'], ['X-Locale' => 'en'])
            ->assertStatus(422)
            ->assertJsonPath('error.code', 'invalid_phone')
            ->assertJsonPath('error.message', 'Check the phone number');
    }

    public function test_logout_all_revokes_other_devices(): void
    {
        $user = User::factory()->create(['password' => 'password']);

        $first = $this->postJson('/api/v1/auth/login', [
            'identifier' => $user->email,
            'password' => 'password',
            'platform' => 'ios',
        ])->json('data.token');

        $second = $this->postJson('/api/v1/auth/login', [
            'identifier' => $user->email,
            'password' => 'password',
            'platform' => 'android',
        ])->json('data.token');

        $this->withToken($first)->postJson('/api/v1/auth/logout-all')->assertOk();
        $this->assertDatabaseCount('personal_access_tokens', 0);

        Auth::forgetGuards();

        $this->withToken($first)->getJson('/api/v1/auth/me')->assertUnauthorized();
        $this->withToken($second)->getJson('/api/v1/auth/me')->assertUnauthorized();
    }

    public function test_login_stores_platform_and_closes_on_logout(): void
    {
        $user = User::factory()->create(['password' => 'password']);

        $token = $this->postJson('/api/v1/auth/login', [
            'identifier' => $user->email,
            'password' => 'password',
            'platform' => 'ios',
            'device_name' => 'iPhone 16',
        ])->assertOk()->json('data.token');

        $this->assertDatabaseHas('login_events', [
            'user_id' => $user->id,
            'platform' => 'ios',
            'device_name' => 'iPhone 16',
            'method' => 'password',
            'logged_out_at' => null,
        ]);

        $this->withToken($token)->postJson('/api/v1/auth/logout')->assertOk();

        $this->assertNotNull($user->loginEvents()->first()?->logged_out_at);
    }

    public function test_eskiz_driver_sends_real_code_not_demo(): void
    {
        config([
            'sms.driver' => 'eskiz',
            'sms.eskiz.login' => 'sms@bayramona.uz',
            'sms.eskiz.password' => 'secret',
            'sms.eskiz.from' => '4546',
            'sms.eskiz.callback_url' => 'https://bayramona.uz/',
            'sms.eskiz.auth_url' => 'https://notify.eskiz.uz/api/auth/login',
            'sms.eskiz.send_url' => 'https://notify.eskiz.uz/api/message/sms/send',
        ]);

        Http::fake([
            'https://notify.eskiz.uz/api/auth/login' => Http::response([
                'data' => ['token' => 'test-token'],
            ], 200),
            'https://notify.eskiz.uz/api/message/sms/send' => Http::response([
                'status' => 'waiting',
            ], 200),
        ]);

        $phone = '+998 90 123 45 67';
        $this->postJson('/api/v1/auth/sms/send', ['phone' => $phone])
            ->assertOk()
            ->assertJsonPath('ok', true);

        $this->assertDatabaseMissing('sms_codes', [
            'phone_digits' => '998901234567',
            'code' => '123456',
        ]);
        $this->assertDatabaseHas('sms_codes', [
            'phone_digits' => '998901234567',
        ]);

        Http::assertSent(function ($request) {
            return $request->url() === 'https://notify.eskiz.uz/api/message/sms/send'
                && $request['mobile_phone'] === '998901234567'
                && str_contains((string) $request['message'], 'Bayramona');
        });
    }

    public function test_eskiz_failure_does_not_keep_code(): void
    {
        config([
            'sms.driver' => 'eskiz',
            'sms.eskiz.login' => 'sms@bayramona.uz',
            'sms.eskiz.password' => 'secret',
            'sms.eskiz.auth_url' => 'https://notify.eskiz.uz/api/auth/login',
            'sms.eskiz.send_url' => 'https://notify.eskiz.uz/api/message/sms/send',
        ]);

        Http::fake([
            'https://notify.eskiz.uz/api/auth/login' => Http::response(['message' => 'fail'], 401),
        ]);

        $this->postJson('/api/v1/auth/sms/send', ['phone' => '+998 90 123 45 67'])
            ->assertStatus(503)
            ->assertJsonPath('error.code', 'sms_failed');

        $this->assertDatabaseCount('sms_codes', 0);
    }
}
