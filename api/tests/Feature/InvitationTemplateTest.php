<?php

namespace Tests\Feature;

use App\Models\Invitation;
use App\Models\InvitationTemplate;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class InvitationTemplateTest extends TestCase
{
    use RefreshDatabase;

    public function test_public_list_is_seeded_from_the_catalogue_on_first_request(): void
    {
        $items = $this->getJson('/api/v1/invitation-templates')->assertOk()->json('data.templates');

        $this->assertCount(count(config('invitations.templates')), $items);
        $this->assertSame('botanica', $items[0]['id']);
        $this->assertSame('all', $items[0]['events']);
        $frost = collect($items)->firstWhere('id', 'frost');
        $this->assertContains('newyear', $frost['events']);
        $this->assertSame('Зимняя сказка', $frost['name']['ru']);
    }

    public function test_every_catalogue_style_is_accepted_by_the_invitation_api(): void
    {
        foreach (array_keys(config('invitations.templates')) as $code) {
            $this->assertContains($code, Invitation::TEMPLATES, "Style {$code} is missing from Invitation::TEMPLATES");
        }
    }

    public function test_admin_edits_change_the_public_list_and_hidden_styles_are_omitted(): void
    {
        InvitationTemplate::syncCatalogue();
        $admin = User::factory()->create(['role' => User::ROLE_ADMIN]);
        $noir = InvitationTemplate::query()->where('code', 'noir')->firstOrFail();

        $this->actingAs($admin)
            ->put(route('admin.invitation-templates.update', $noir), [
                'name' => ['ru' => 'Чёрное золото', 'uz' => 'Qora oltin', 'en' => 'Black Gold'],
                'lead' => ['ru' => '', 'uz' => '', 'en' => ''],
                'events' => ['newyear', 'corporate'],
                'sort_order' => 0,
                'is_active' => '1',
            ])
            ->assertRedirect(route('admin.invitation-templates.index'));

        $this->actingAs($admin)
            ->patch(route('admin.invitation-templates.toggle', InvitationTemplate::query()->where('code', 'marble')->firstOrFail()))
            ->assertRedirect();

        $items = collect($this->getJson('/api/v1/invitation-templates')->json('data.templates'));
        $this->assertSame('noir', $items[0]['id']);
        $this->assertSame('Чёрное золото', $items[0]['name']['ru']);
        $this->assertSame(['newyear', 'corporate'], $items[0]['events']);
        $this->assertFalse($items->pluck('id')->contains('marble'));
    }

    public function test_style_with_no_occasion_becomes_universal(): void
    {
        InvitationTemplate::syncCatalogue();
        $admin = User::factory()->create(['role' => User::ROLE_ADMIN]);
        $frost = InvitationTemplate::query()->where('code', 'frost')->firstOrFail();

        $this->actingAs($admin)->put(route('admin.invitation-templates.update', $frost), [
            'name' => $frost->name,
            'lead' => $frost->lead,
            'events' => [],
            'sort_order' => 5,
            'is_active' => '1',
        ])->assertRedirect();

        $this->assertTrue($frost->fresh()->is_universal);
    }
}
