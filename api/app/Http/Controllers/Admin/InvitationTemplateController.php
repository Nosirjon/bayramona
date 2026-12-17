<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\InvitationTemplate;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\View\View;

/** Styles cannot be created or deleted here: each one is a design in the frontend code. */
class InvitationTemplateController extends Controller
{
    public function index(): View
    {
        InvitationTemplate::syncCatalogue();

        return view('admin.invitation-templates.index', [
            'templates' => InvitationTemplate::query()->ordered()->get(),
            'occasions' => InvitationTemplate::occasions(),
        ]);
    }

    public function edit(InvitationTemplate $invitation_template): View
    {
        return view('admin.invitation-templates.form', [
            'template' => $invitation_template,
            'occasions' => InvitationTemplate::occasions(),
        ]);
    }

    public function update(Request $request, InvitationTemplate $invitation_template): RedirectResponse
    {
        $invitation_template->update($this->validated($request));

        return redirect()->route('admin.invitation-templates.index')->with('status', 'Стиль сохранён.');
    }

    public function toggle(InvitationTemplate $invitation_template): RedirectResponse
    {
        $invitation_template->update(['is_active' => ! $invitation_template->is_active]);

        return back()->with('status', $invitation_template->is_active ? 'Стиль показан на сайте.' : 'Стиль скрыт.');
    }

    /**
     * @return array<string, mixed>
     */
    private function validated(Request $request): array
    {
        $data = $request->validate([
            'name.ru' => ['required', 'string', 'max:80'],
            'name.uz' => ['required', 'string', 'max:80'],
            'name.en' => ['required', 'string', 'max:80'],
            'lead.ru' => ['nullable', 'string', 'max:300'],
            'lead.uz' => ['nullable', 'string', 'max:300'],
            'lead.en' => ['nullable', 'string', 'max:300'],
            'events' => ['nullable', 'array'],
            'events.*' => ['string', Rule::in(array_keys(InvitationTemplate::occasions()))],
            'sort_order' => ['nullable', 'integer', 'min:0', 'max:999'],
        ]);

        $universal = $request->boolean('is_universal');
        $events = array_values(array_unique($data['events'] ?? []));
        if (! $universal && $events === []) {
            // A style with no occasion would never be offered; treat it as universal instead.
            $universal = true;
        }

        return [
            'name' => [
                'ru' => trim($data['name']['ru']),
                'uz' => trim($data['name']['uz']),
                'en' => trim($data['name']['en']),
            ],
            'lead' => [
                'ru' => trim((string) ($data['lead']['ru'] ?? '')),
                'uz' => trim((string) ($data['lead']['uz'] ?? '')),
                'en' => trim((string) ($data['lead']['en'] ?? '')),
            ],
            'events' => $universal ? [] : $events,
            'is_universal' => $universal,
            'sort_order' => (int) ($data['sort_order'] ?? 0),
            'is_active' => $request->boolean('is_active'),
        ];
    }
}
