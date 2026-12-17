<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;

/**
 * Editable facts about an invitation style: its names, description, the occasions it is
 * offered for, its order and visibility. The design (colours, ornaments, layout) is code
 * in the frontend; rows are seeded from config/invitations.php and edited in the admin.
 */
class InvitationTemplate extends Model
{
    protected $fillable = [
        'code',
        'name',
        'lead',
        'events',
        'is_universal',
        'sort_order',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'name' => 'array',
            'lead' => 'array',
            'events' => 'array',
            'is_universal' => 'boolean',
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

    /** Occasion ids and names the admin can assign; mirrors the frontend's event list. */
    public static function occasions(): array
    {
        return (array) config('invitations.events', []);
    }

    /**
     * Makes sure every style in the code catalogue has a row, keeping admin edits on existing
     * rows. New styles land at the end of the list in catalogue order.
     */
    public static function syncCatalogue(): void
    {
        $catalogue = (array) config('invitations.templates', []);
        $known = static::query()->pluck('code')->all();
        $missing = array_diff(array_keys($catalogue), $known);
        if ($missing === []) {
            return;
        }

        $order = (int) static::query()->max('sort_order');
        foreach (array_keys($catalogue) as $code) {
            if (! in_array($code, $missing, true)) {
                continue;
            }
            $entry = $catalogue[$code];
            static::query()->create([
                'code' => $code,
                'name' => $entry['name'],
                'lead' => $entry['lead'],
                'events' => $entry['events'] === 'all' ? [] : array_values($entry['events']),
                'is_universal' => $entry['events'] === 'all',
                'sort_order' => ++$order,
                'is_active' => true,
            ]);
        }
    }

    /**
     * @return array<string, mixed>
     */
    public function toApi(): array
    {
        return [
            'id' => $this->code,
            'name' => $this->name,
            'lead' => $this->lead,
            'events' => $this->is_universal ? 'all' : array_values($this->events ?? []),
            'sort_order' => $this->sort_order,
        ];
    }
}
