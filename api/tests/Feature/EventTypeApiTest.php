<?php

namespace Tests\Feature;

use App\Models\EventType;
use Database\Seeders\EventTypeSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class EventTypeApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_public_event_types_are_ordered_and_translated(): void
    {
        $this->seed(EventTypeSeeder::class);

        $response = $this->getJson('/api/v1/event-types')
            ->assertOk()
            ->assertJsonPath('ok', true);

        $items = $response->json('data.event_types');
        $this->assertCount(4, $items);
        $this->assertSame('wedding', $items[0]['id']);
        $this->assertSame('wedding', $items[0]['slug']);
        $this->assertArrayHasKey('ru', $items[0]['name']);
        $this->assertArrayHasKey('uz', $items[0]['name']);
        $this->assertArrayHasKey('en', $items[0]['name']);
        $this->assertSame('Свадьба', $items[0]['name']['ru']);
        $this->assertSame('Heart', $items[0]['icon']);
    }

    public function test_hidden_event_type_is_omitted_from_public_list(): void
    {
        $this->seed(EventTypeSeeder::class);
        EventType::query()->where('code', 'birthday')->update(['is_active' => false]);

        $ids = collect($this->getJson('/api/v1/event-types')->json('data.event_types'))->pluck('id');
        $this->assertFalse($ids->contains('birthday'));
        $this->assertTrue($ids->contains('wedding'));
    }
}
