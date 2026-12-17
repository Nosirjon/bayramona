<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\CrmProfile;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\View\View;

/**
 * CRM profiles: funnel stages, request fields, calendar mode and wording per line of business.
 * Profiles are seeded from config/crm.php; the admin edits them here and assigns them to categories.
 */
class CrmProfileController extends Controller
{
    public function index(): View
    {
        CrmProfile::syncCatalogue();

        $categories = Category::query()->ordered()->get()->groupBy(fn (Category $c) => $c->crm_profile_code ?: CrmProfile::DEFAULT);

        return view('admin.crm-profiles.index', [
            'profiles' => CrmProfile::query()->ordered()->get(),
            'categories' => $categories,
        ]);
    }

    public function edit(CrmProfile $crm_profile): View
    {
        return view('admin.crm-profiles.form', [
            'profile' => $crm_profile,
            'statuses' => \App\Models\Order::STATUS_LABELS,
            'calendarModes' => config('crm.calendar_modes'),
            'coreFields' => config('crm.core_fields'),
            'fieldTypes' => config('crm.field_types'),
            'categories' => Category::query()->ordered()->get(),
        ]);
    }

    public function update(Request $request, CrmProfile $crm_profile): RedirectResponse
    {
        $data = $this->validated($request);
        $categoryCodes = $data['categories'];
        unset($data['categories']);

        $crm_profile->update($data);

        // Categories tick/untick this profile; unticked ones fall back to the default profile.
        Category::query()->where('crm_profile_code', $crm_profile->code)->whereNotIn('code', $categoryCodes)->update(['crm_profile_code' => null]);
        if ($categoryCodes !== []) {
            Category::query()->whereIn('code', $categoryCodes)->update(['crm_profile_code' => $crm_profile->code]);
        }

        return redirect()->route('admin.crm-profiles.index')->with('status', 'Профиль сохранён.');
    }

    public function toggle(CrmProfile $crm_profile): RedirectResponse
    {
        if ($crm_profile->code === CrmProfile::DEFAULT) {
            return back()->with('status', 'Общий профиль выключить нельзя: он запасной для всех.');
        }
        $crm_profile->update(['is_active' => ! $crm_profile->is_active]);

        return back()->with('status', $crm_profile->is_active ? 'Профиль включён.' : 'Профиль выключен: его категории работают по общему.');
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
            'noun.ru' => ['required', 'string', 'max:40'],
            'noun.uz' => ['required', 'string', 'max:40'],
            'noun.en' => ['required', 'string', 'max:40'],
            'calendar_mode' => ['required', Rule::in(CrmProfile::CALENDAR_MODES)],
            'capacity_per_day' => ['nullable', 'integer', 'min:1', 'max:200'],
            'core_fields' => ['nullable', 'array'],
            'core_fields.*' => ['string', Rule::in(array_keys(config('crm.core_fields')))],
            'stages' => ['required', 'array', 'max:12'],
            'stages.*.code' => ['nullable', 'string', 'max:40', 'regex:/^[a-z][a-z0-9_]*$/'],
            'stages.*.status' => ['nullable', Rule::in(\App\Models\Order::STATUSES)],
            'stages.*.name.ru' => ['nullable', 'string', 'max:60'],
            'stages.*.name.uz' => ['nullable', 'string', 'max:60'],
            'stages.*.name.en' => ['nullable', 'string', 'max:60'],
            'fields' => ['nullable', 'array', 'max:12'],
            'fields.*.key' => ['nullable', 'string', 'max:40', 'regex:/^[a-z][a-z0-9_]*$/'],
            'fields.*.type' => ['nullable', Rule::in(CrmProfile::FIELD_TYPES)],
            'fields.*.label.ru' => ['nullable', 'string', 'max:80'],
            'fields.*.label.uz' => ['nullable', 'string', 'max:80'],
            'fields.*.label.en' => ['nullable', 'string', 'max:80'],
            'fields.*.required' => ['nullable', 'boolean'],
            'fields.*.options' => ['nullable', 'string', 'max:1000'],
            'categories' => ['nullable', 'array'],
            'categories.*' => ['string', Rule::exists('categories', 'code')],
            'sort_order' => ['nullable', 'integer', 'min:0', 'max:999'],
        ]);

        $stages = [];
        foreach ($data['stages'] as $row) {
            $code = trim((string) ($row['code'] ?? ''));
            if ($code === '' || empty($row['status'])) {
                continue; // an empty row in the form
            }
            $stages[] = [
                'code' => $code,
                'status' => $row['status'],
                'name' => [
                    'ru' => trim((string) ($row['name']['ru'] ?? '')) ?: $code,
                    'uz' => trim((string) ($row['name']['uz'] ?? '')) ?: trim((string) ($row['name']['ru'] ?? '')) ?: $code,
                    'en' => trim((string) ($row['name']['en'] ?? '')) ?: $code,
                ],
            ];
        }
        $this->ensureEveryStatusHasAStage($stages);

        $fields = [];
        foreach ($data['fields'] ?? [] as $row) {
            $key = trim((string) ($row['key'] ?? ''));
            if ($key === '' || empty($row['type'])) {
                continue;
            }
            $field = [
                'key' => $key,
                'type' => $row['type'],
                'label' => [
                    'ru' => trim((string) ($row['label']['ru'] ?? '')) ?: $key,
                    'uz' => trim((string) ($row['label']['uz'] ?? '')) ?: trim((string) ($row['label']['ru'] ?? '')) ?: $key,
                    'en' => trim((string) ($row['label']['en'] ?? '')) ?: $key,
                ],
                'required' => (bool) ($row['required'] ?? false),
            ];
            if ($row['type'] === 'select') {
                // One option per line: "value | ru | uz | en"; missing translations fall back to ru.
                $field['options'] = collect(preg_split('/\r?\n/', (string) ($row['options'] ?? '')))
                    ->map(fn ($line) => array_map('trim', explode('|', $line)))
                    ->filter(fn ($parts) => ($parts[0] ?? '') !== '')
                    ->map(fn ($parts) => [
                        'value' => $parts[0],
                        'label' => ['ru' => $parts[1] ?? $parts[0], 'uz' => $parts[2] ?? ($parts[1] ?? $parts[0]), 'en' => $parts[3] ?? ($parts[1] ?? $parts[0])],
                    ])
                    ->values()
                    ->all();
            }
            $fields[] = $field;
        }

        return [
            'name' => ['ru' => trim($data['name']['ru']), 'uz' => trim($data['name']['uz']), 'en' => trim($data['name']['en'])],
            'noun' => ['ru' => trim($data['noun']['ru']), 'uz' => trim($data['noun']['uz']), 'en' => trim($data['noun']['en'])],
            'calendar_mode' => $data['calendar_mode'],
            'capacity_per_day' => $data['calendar_mode'] === 'capacity' ? (int) ($data['capacity_per_day'] ?? 1) : null,
            'core_fields' => array_values(array_unique($data['core_fields'] ?? [])),
            'stages' => $stages,
            'fields' => $fields,
            'categories' => array_values(array_unique($data['categories'] ?? [])),
            'sort_order' => (int) ($data['sort_order'] ?? 0),
            'is_active' => $request->boolean('is_active'),
        ];
    }

    /**
     * Every core status needs a stage, or orders arriving in that status would have nowhere to land.
     *
     * @param  list<array>  $stages
     */
    private function ensureEveryStatusHasAStage(array $stages): void
    {
        $covered = array_unique(array_column($stages, 'status'));
        $missing = array_diff(\App\Models\Order::STATUSES, $covered);
        if ($missing !== []) {
            $labels = array_map(fn ($s) => \App\Models\Order::STATUS_LABELS[$s] ?? $s, $missing);
            throw \Illuminate\Validation\ValidationException::withMessages([
                'stages' => 'Нужен хотя бы один этап для каждого статуса. Не хватает: '.implode(', ', $labels).'.',
            ]);
        }
    }
}
