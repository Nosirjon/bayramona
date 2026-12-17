<?php

namespace Tests\Feature;

use Database\Seeders\CategorySeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class RestrictApiSubdomainTest extends TestCase
{
    use RefreshDatabase;

    public function test_api_host_does_not_serve_admin_pages(): void
    {
        $this->get('http://api.bayramona.uz/ru/login')
            ->assertNotFound()
            ->assertJsonPath('ok', false)
            ->assertJsonPath('error.code', 'not_found');

        $this->get('http://api.bayramona.uz/ru')
            ->assertNotFound()
            ->assertJsonPath('ok', false);
    }

    public function test_api_host_still_serves_json_api(): void
    {
        $this->seed(CategorySeeder::class);

        $this->getJson('http://api.bayramona.uz/api/v1/categories')
            ->assertOk()
            ->assertJsonPath('ok', true);
    }
}
