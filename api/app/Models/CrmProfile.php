<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Validation\Rule;

/**
 * How the vendor CRM behaves for one line of business (see config/crm.php for the idea).
 * Resolved per service through its category; "general" is the fallback for everything else.
 */
class CrmProfile extends Model
{
    public const DEFAULT = 'general';

    public const CALENDAR_MODES = ['single', 'multi', 'capacity'];

    public const FIELD_TYPES = ['text', 'textarea', 'number', 'select', 'date', 'bool'];

    protected $fillable = [
        'code',
        'name',
        'noun',
        'calendar_mode',
        'capacity_per_day',
        'core_fields',
        'stages',
        'fields',
        'sort_order',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'name' => 'array',
            'noun' => 'array',
            'capacity_per_day' => 'integer',
            'core_fields' => 'array',
            'stages' => 'array',
            'fields' => 'array',
            'sort_order' => 'integer',
            'is_active' => 'boolean',
        ];
    }

    public function scopeActive(Builder $query): Builder
    {
        return $query->where('is_active', true);
    }

    public function scopeOrdered(Builder $query): Builder
    {
        return $query->orderBy('sort_order')->orderBy('id');
    }

    public function nameRu(): string
    {
        return (string) ($this->name['ru'] ?? $this->name['en'] ?? $this->code);
    }

    /* ---------- resolution ---------- */

    /** Profile for a category: its own, else the default one. Always returns a profile. */
    public static function forCategory(?Category $category): self
    {
        static::syncCatalogue();
        $code = $category?->crm_profile_code ?: self::DEFAULT;

        return static::query()->where('code', $code)->where('is_active', true)->first()
            ?? static::query()->where('code', self::DEFAULT)->firstOrFail();
    }

    public static function forService(?Service $service): self
    {
        static::syncCatalogue();
        $code = static::codeForService($service);

        return static::query()->where('code', $code)->where('is_active', true)->first()
            ?? static::query()->where('code', self::DEFAULT)->firstOrFail();
    }

    /**
     * Code of the profile a service works by: its category decides. A vendor with services of
     * several categories works by several profiles at once; vendors no longer choose types by hand.
     */
    public static function codeForService(?Service $service): string
    {
        $service?->loadMissing('category');

        return $service?->category?->crm_profile_code ?: self::DEFAULT;
    }

    /**
     * Seeds rows for profiles that exist in config but not in the table, and gives categories
     * without a profile the one config assigns them. Admin edits on existing rows are kept.
     */
    public static function syncCatalogue(): void
    {
        $catalogue = (array) config('crm.profiles', []);
        $known = static::query()->pluck('code')->all();
        $missing = array_diff(array_keys($catalogue), $known);

        if ($missing !== []) {
            $order = (int) static::query()->max('sort_order');
            foreach (array_keys($catalogue) as $code) {
                if (! in_array($code, $missing, true)) {
                    continue;
                }
                $entry = $catalogue[$code];
                static::query()->create([
                    'code' => $code,
                    'name' => $entry['name'],
                    'noun' => $entry['noun'],
                    'calendar_mode' => $entry['calendar_mode'],
                    'capacity_per_day' => $entry['capacity_per_day'],
                    'core_fields' => array_values($entry['core_fields']),
                    'stages' => array_values($entry['stages']),
                    'fields' => array_values($entry['fields']),
                    'sort_order' => ++$order,
                    'is_active' => true,
                ]);
                foreach ((array) ($entry['categories'] ?? []) as $categoryCode) {
                    Category::query()->where('code', $categoryCode)->whereNull('crm_profile_code')->update(['crm_profile_code' => $code]);
                }
            }
        }
    }

    /* ---------- stages ---------- */

    /** @return list<array{code: string, status: string, name: array}> */
    public function stageList(): array
    {
        return array_values(array_filter((array) $this->stages, fn ($s) => is_array($s) && isset($s['code'], $s['status'])));
    }

    public function stage(?string $code): ?array
    {
        foreach ($this->stageList() as $stage) {
            if ($stage['code'] === $code) {
                return $stage;
            }
        }

        return null;
    }

    /** The first stage that maps onto a core status: where an order lands when only the status is known. */
    public function defaultStageFor(string $status): ?string
    {
        foreach ($this->stageList() as $stage) {
            if ($stage['status'] === $status) {
                return $stage['code'];
            }
        }

        return null;
    }

    public function statusForStage(?string $code): ?string
    {
        return $this->stage($code)['status'] ?? null;
    }

    /* ---------- extra fields ---------- */

    /** @return list<array> */
    public function fieldList(): array
    {
        return array_values(array_filter((array) $this->fields, fn ($f) => is_array($f) && isset($f['key'], $f['type'])));
    }

    /**
     * Laravel rules for `details.*` as the profile defines them.
     *
     * @return array<string, array>
     */
    public function detailRules(string $prefix = 'details'): array
    {
        $rules = [];
        foreach ($this->fieldList() as $field) {
            $required = ! empty($field['required']) ? 'required' : 'nullable';
            $rules["{$prefix}.{$field['key']}"] = match ($field['type']) {
                'number' => [$required, 'numeric', 'min:0', 'max:1000000000000'],
                'select' => [$required, 'string', Rule::in(array_column((array) ($field['options'] ?? []), 'value'))],
                'date' => [$required, 'date_format:Y-m-d'],
                'bool' => [$required, 'boolean'],
                'textarea' => [$required, 'string', 'max:2000'],
                default => [$required, 'string', 'max:255'],
            };
        }

        return $rules;
    }

    /**
     * Keeps only the profile's fields, typed; unknown keys are dropped.
     *
     * @return array<string, mixed>
     */
    public function cleanDetails(?array $input): array
    {
        $clean = [];
        foreach ($this->fieldList() as $field) {
            $value = $input[$field['key']] ?? null;
            if ($value === null || $value === '') {
                continue;
            }
            $clean[$field['key']] = match ($field['type']) {
                'number' => (float) $value == (int) $value ? (int) $value : (float) $value,
                'bool' => (bool) $value,
                default => is_string($value) ? trim($value) : $value,
            };
        }

        return $clean;
    }

    /**
     * @return array<string, mixed>
     */
    public function toApi(): array
    {
        return [
            'id' => $this->code,
            'name' => $this->name,
            'noun' => $this->noun,
            'calendar_mode' => $this->calendar_mode,
            'capacity_per_day' => $this->capacity_per_day,
            'core_fields' => array_values((array) $this->core_fields),
            'stages' => $this->stageList(),
            'fields' => $this->fieldList(),
        ];
    }
}
