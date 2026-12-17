<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Str;

class Invitation extends Model
{
    /** Folder on the public disk that holds guests' cover photos and music. */
    public const UPLOAD_DIR = 'invitations';

    public const TEMPLATES = ['botanica', 'noir', 'marble', 'blush', 'emerald', 'terracotta', 'navy', 'lavender', 'pearl', 'vellum', 'deco', 'ikat', 'stars', 'velvet', 'sky', 'sunset', 'graphite', 'frost', 'garland', 'snowglobe', 'fireworks', 'pine', 'bloom', 'navruz', 'nikoh', 'silk', 'garden', 'night', 'linen', 'ember', 'ticket', 'folio', 'seal'];

    protected $fillable = [
        'user_id',
        'slug',
        'title',
        'event_type',
        'bride_name',
        'groom_name',
        'event_at',
        'location_name',
        'address',
        'city',
        'map_url',
        'template',
        'message',
        'dress_code',
        'schedule',
        'cover_image',
        'music_url',
        'rsvp_enabled',
        'countdown_enabled',
        'is_published',
        'view_count',
    ];

    protected function casts(): array
    {
        return [
            'event_at' => 'datetime',
            'schedule' => 'array',
            'rsvp_enabled' => 'boolean',
            'countdown_enabled' => 'boolean',
            'is_published' => 'boolean',
            'view_count' => 'integer',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function rsvps(): HasMany
    {
        return $this->hasMany(InvitationRsvp::class);
    }

    public function toApi(bool $owner = false): array
    {
        $payload = [
            'id' => $this->id,
            'slug' => $this->slug,
            'title' => $this->title,
            'event_type' => $this->event_type,
            'bride_name' => $this->bride_name,
            'groom_name' => $this->groom_name,
            'date' => optional($this->event_at)?->toIso8601String(),
            'location_name' => $this->location_name,
            'address' => $this->address,
            'city' => $this->city,
            'map_url' => $this->map_url,
            'template' => $this->template,
            'message' => $this->message,
            'dress_code' => $this->dress_code,
            'schedule' => $this->schedule ?? [],
            'cover_image' => $this->cover_image,
            'music_url' => $this->music_url,
            'rsvp_enabled' => (bool) $this->rsvp_enabled,
            'countdown_enabled' => (bool) $this->countdown_enabled,
            'is_published' => (bool) $this->is_published,
            'view_count' => (int) $this->view_count,
        ];

        if ($owner) {
            $payload['rsvp_stats'] = [
                'yes' => $this->rsvps()->where('status', InvitationRsvp::STATUS_YES)->count(),
                'no' => $this->rsvps()->where('status', InvitationRsvp::STATUS_NO)->count(),
                'maybe' => $this->rsvps()->where('status', InvitationRsvp::STATUS_MAYBE)->count(),
                'guests' => (int) $this->rsvps()->where('status', InvitationRsvp::STATUS_YES)->sum('guests_count'),
            ];
        }

        return $payload;
    }

    public static function makeSlug(string $base): string
    {
        $slug = Str::slug($base);
        if ($slug === '') {
            $slug = 'invite-'.Str::lower(Str::random(6));
        }

        $candidate = $slug;
        $i = 2;
        while (static::query()->where('slug', $candidate)->exists()) {
            $candidate = $slug.'-'.$i;
            $i++;
        }

        return $candidate;
    }
}
