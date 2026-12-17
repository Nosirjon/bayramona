<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminLocaleRouteTest extends TestCase
{
    use RefreshDatabase;

    public function test_guest_is_sent_from_locale_home_to_login(): void
    {
        $this->get('/ru')->assertRedirect(route('admin.login'));
        $this->get('/admin/login')->assertRedirect('/ru/login');
    }

    public function test_admin_dashboard_is_at_locale_root(): void
    {
        $admin = User::factory()->create(['role' => User::ROLE_ADMIN]);

        $this->actingAs($admin)
            ->get('/ru')
            ->assertOk();
    }
}
