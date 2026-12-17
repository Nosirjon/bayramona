<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\PersonalAccessToken;
use Tests\TestCase;

class AdminUserTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_update_user_and_password(): void
    {
        $admin = User::factory()->create(['role' => User::ROLE_ADMIN]);
        $user = User::factory()->create([
            'role' => User::ROLE_CLIENT,
            'password' => 'old-password',
            'locale' => 'ru',
        ]);
        $plain = $user->createToken('web', $user->tokenAbilities())->plainTextToken;
        $this->assertNotNull(PersonalAccessToken::findToken($plain));

        $this->actingAs($admin)
            ->put(route('admin.users.update', $user), [
                'name' => 'Updated Name',
                'email' => $user->email,
                'phone' => $user->phone,
                'role' => User::ROLE_CLIENT,
                'locale' => 'uz',
                'is_active' => '1',
                'password' => 'new-password-123',
                'password_confirmation' => 'new-password-123',
            ])
            ->assertRedirect(route('admin.users.edit', $user));

        $fresh = $user->fresh();
        $this->assertSame('Updated Name', $fresh->name);
        $this->assertSame('uz', $fresh->locale);
        $this->assertTrue(Hash::check('new-password-123', $fresh->password));
        $this->assertNull(PersonalAccessToken::findToken($plain));
    }

    public function test_password_left_blank_keeps_existing_hash(): void
    {
        $admin = User::factory()->create(['role' => User::ROLE_ADMIN]);
        $user = User::factory()->create([
            'role' => User::ROLE_VENDOR,
            'password' => 'keep-me-please',
        ]);

        $this->actingAs($admin)
            ->put(route('admin.users.update', $user), [
                'name' => $user->name,
                'email' => $user->email,
                'phone' => $user->phone,
                'role' => User::ROLE_VENDOR,
                'locale' => 'ru',
                'is_active' => '1',
            ])
            ->assertRedirect(route('admin.users.edit', $user));

        $this->assertTrue(Hash::check('keep-me-please', $user->fresh()->password));
    }
}
