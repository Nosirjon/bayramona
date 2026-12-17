<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\EventType;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\View\View;

class EventTypeController extends Controller
{
    public function index(Request $request): View|RedirectResponse
    {
        $eventTypes = EventType::query()
            ->ordered()
            ->paginate(20)
            ->withQueryString();

        if ($redirect = $this->redirectEmptyPage($eventTypes, 'admin.event-types.index')) {
            return $redirect;
        }

        return view('admin.event-types.index', compact('eventTypes'));
    }

    public function create(): View
    {
        return view('admin.event-types.form', [
            'eventType' => new EventType([
                'name' => ['ru' => '', 'uz' => '', 'en' => ''],
                'description' => ['ru' => '', 'uz' => '', 'en' => ''],
                'icon' => 'Sparkles',
                'sort_order' => (int) EventType::query()->max('sort_order') + 1,
                'is_active' => true,
            ]),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $eventType = new EventType;
        $eventType->fill($this->validated($request));
        $eventType->code = EventType::makeCode();
        $eventType->save();

        return redirect()->route('admin.event-types.index')->with('status', 'Тип торжества создан.');
    }

    public function edit(EventType $event_type): View
    {
        return view('admin.event-types.form', ['eventType' => $event_type]);
    }

    public function update(Request $request, EventType $event_type): RedirectResponse
    {
        $event_type->update($this->validated($request, $event_type));

        return redirect()->route('admin.event-types.index')->with('status', 'Тип торжества сохранён.');
    }

    public function destroy(EventType $event_type): RedirectResponse
    {
        $event_type->delete();

        return redirect()->route('admin.event-types.index')->with('status', 'Тип торжества удалён.');
    }

    public function toggle(EventType $event_type): RedirectResponse
    {
        $event_type->update(['is_active' => ! $event_type->is_active]);

        return back()->with('status', $event_type->is_active ? 'Тип показан на сайте.' : 'Тип скрыт.');
    }

    /**
     * @return array<string, mixed>
     */
    private function validated(Request $request, ?EventType $eventType = null): array
    {
        $data = $request->validate([
            'name.ru' => ['required', 'string', 'max:120'],
            'name.uz' => ['required', 'string', 'max:120'],
            'name.en' => ['required', 'string', 'max:120'],
            'description.ru' => ['nullable', 'string', 'max:500'],
            'description.uz' => ['nullable', 'string', 'max:500'],
            'description.en' => ['nullable', 'string', 'max:500'],
            'slug' => ['nullable', 'string', 'max:160', Rule::unique('event_types', 'slug')->ignore($eventType?->id)],
            'icon' => ['required', 'string', Rule::in(EventType::ICONS)],
            'sort_order' => ['nullable', 'integer', 'min:0', 'max:999'],
        ]);

        $slug = trim((string) ($data['slug'] ?? ''));

        return [
            'name' => [
                'ru' => trim($data['name']['ru']),
                'uz' => trim($data['name']['uz']),
                'en' => trim($data['name']['en']),
            ],
            'description' => [
                'ru' => trim((string) ($data['description']['ru'] ?? '')),
                'uz' => trim((string) ($data['description']['uz'] ?? '')),
                'en' => trim((string) ($data['description']['en'] ?? '')),
            ],
            'slug' => $slug !== '' ? EventType::makeSlug($slug) : EventType::makeSlug($data['name']['ru']),
            'icon' => $data['icon'],
            'sort_order' => (int) ($data['sort_order'] ?? 0),
            'is_active' => $request->boolean('is_active'),
        ];
    }
}
