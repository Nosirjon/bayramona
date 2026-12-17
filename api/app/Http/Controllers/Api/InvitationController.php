<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Invitation;
use App\Models\InvitationRsvp;
use App\Support\ApiResponse;
use App\Support\Media;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class InvitationController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $items = Invitation::query()
            ->where('user_id', $request->user()->id)
            ->latest()
            ->get()
            ->map(fn (Invitation $item) => $item->toApi(true))
            ->values();

        return ApiResponse::ok(['invitations' => $items]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $this->validated($request);
        $slugBase = ($data['title'] ?? null) ?: trim(($data['bride_name'] ?? '').' '.($data['groom_name'] ?? ''));

        $invitation = Invitation::query()->create([
            ...$this->payload($data),
            'user_id' => $request->user()->id,
            'slug' => Invitation::makeSlug($slugBase),
        ]);

        return ApiResponse::ok(['invitation' => $invitation->toApi(true)], 201);
    }

    public function show(Request $request, string $slug): JsonResponse
    {
        $invitation = Invitation::query()->where('slug', $slug)->first();

        if (! $invitation) {
            return ApiResponse::fail('not_found', __('api.not_found'), 404);
        }

        $owner = $request->user('sanctum');
        $isOwner = $owner && (int) $owner->id === (int) $invitation->user_id;

        if (! $invitation->is_published && ! $isOwner) {
            return ApiResponse::fail('not_found', __('api.not_found'), 404);
        }

        // ?peek=1 is used for link previews and metadata; it must not count as a guest view.
        if (! $isOwner && ! $request->boolean('peek')) {
            $invitation->increment('view_count');
            $invitation->refresh();
        }

        return ApiResponse::ok([
            'invitation' => $invitation->toApi($isOwner),
            'is_owner' => $isOwner,
        ]);
    }

    public function update(Request $request, string $slug): JsonResponse
    {
        $invitation = $this->owned($request, $slug);
        if (! $invitation) {
            return ApiResponse::fail('not_found', __('api.not_found'), 404);
        }

        $data = $this->validated($request, updating: true);
        $previousCover = $invitation->cover_image;
        $previousMusic = $invitation->music_url;
        $invitation->fill($this->payload($data, partial: true))->save();
        if ($previousCover && $previousCover !== $invitation->cover_image) {
            Media::deleteIfStored(Media::storedPath($previousCover, Invitation::UPLOAD_DIR));
        }
        if ($previousMusic && $previousMusic !== $invitation->music_url) {
            Media::deleteIfStored(Media::storedPath($previousMusic, Invitation::UPLOAD_DIR));
        }

        return ApiResponse::ok(['invitation' => $invitation->fresh()->toApi(true)]);
    }

    public function destroy(Request $request, string $slug): JsonResponse
    {
        $invitation = $this->owned($request, $slug);
        if (! $invitation) {
            return ApiResponse::fail('not_found', __('api.not_found'), 404);
        }

        Media::deleteIfStored(Media::storedPath($invitation->cover_image, Invitation::UPLOAD_DIR));
        Media::deleteIfStored(Media::storedPath($invitation->music_url, Invitation::UPLOAD_DIR));
        $invitation->delete();

        return ApiResponse::ok(['deleted' => true]);
    }

    /** Stores a cover photo (already cropped on the client) and returns its public URL. */
    public function upload(Request $request): JsonResponse
    {
        $request->validate([
            'image' => ['required', 'file', 'image', 'mimes:jpeg,png,webp', 'max:15360'],
        ]);

        $path = Media::store($request->file('image'), Invitation::UPLOAD_DIR);

        return ApiResponse::ok(['url' => Media::url($path)], 201);
    }

    /** Stores the couple's own music track and returns its public URL. */
    public function uploadAudio(Request $request): JsonResponse
    {
        $request->validate([
            'audio' => ['required', 'file', 'mimes:mp3,m4a,aac,ogg,oga,wav,mpga', 'mimetypes:audio/mpeg,audio/mp4,audio/x-m4a,audio/aac,audio/ogg,audio/wav,audio/x-wav,video/mp4', 'max:15360'],
        ]);

        $path = Media::store($request->file('audio'), Invitation::UPLOAD_DIR.'/audio');

        return ApiResponse::ok(['url' => Media::url($path)], 201);
    }

    public function rsvp(Request $request, string $slug): JsonResponse
    {
        $invitation = Invitation::query()
            ->where('slug', $slug)
            ->where('is_published', true)
            ->first();

        if (! $invitation) {
            return ApiResponse::fail('not_found', __('api.not_found'), 404);
        }

        if (! $invitation->rsvp_enabled) {
            return ApiResponse::fail('rsvp_closed', __('api.rsvp_closed'), 422);
        }

        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'phone' => ['nullable', 'string', 'max:40'],
            'guests_count' => ['nullable', 'integer', 'min:1', 'max:20'],
            'status' => ['required', Rule::in(InvitationRsvp::STATUSES)],
            'note' => ['nullable', 'string', 'max:1000'],
        ]);

        $rsvp = $invitation->rsvps()->create([
            'name' => trim($data['name']),
            'phone' => $data['phone'] ?? null,
            'guests_count' => $data['guests_count'] ?? 1,
            'status' => $data['status'],
            'note' => $data['note'] ?? null,
            'ip' => $request->ip(),
        ]);

        return ApiResponse::ok(['rsvp' => $rsvp->toApi()], 201);
    }

    public function rsvps(Request $request, string $slug): JsonResponse
    {
        $invitation = $this->owned($request, $slug);
        if (! $invitation) {
            return ApiResponse::fail('not_found', __('api.not_found'), 404);
        }

        $items = $invitation->rsvps()->latest()->get()->map->toApi()->values();

        return ApiResponse::ok(['rsvps' => $items]);
    }

    private function owned(Request $request, string $slug): ?Invitation
    {
        return Invitation::query()
            ->where('slug', $slug)
            ->where('user_id', $request->user()->id)
            ->first();
    }

    /**
     * @return array<string, mixed>
     */
    private function validated(Request $request, bool $updating = false): array
    {
        return $request->validate([
            'title' => ['sometimes', 'nullable', 'string', 'max:180'],
            'event_type' => ['nullable', 'string', 'max:40'],
            'bride_name' => $updating ? ['sometimes', 'required', 'string', 'max:120'] : ['required', 'string', 'max:120'],
            'groom_name' => ['nullable', 'string', 'max:120'],
            'date' => ['nullable', 'date'],
            'location_name' => ['nullable', 'string', 'max:180'],
            'address' => ['nullable', 'string', 'max:255'],
            'city' => ['nullable', 'string', 'max:120'],
            'map_url' => ['nullable', 'url', 'max:500'],
            'template' => ['nullable', Rule::in(Invitation::TEMPLATES)],
            'message' => ['nullable', 'string', 'max:2000'],
            'dress_code' => ['nullable', 'string', 'max:180'],
            'schedule' => ['nullable', 'array', 'max:12'],
            'schedule.*.time' => ['nullable', 'string', 'max:40'],
            'schedule.*.title' => ['required_with:schedule', 'string', 'max:120'],
            'schedule.*.description' => ['nullable', 'string', 'max:255'],
            'cover_image' => ['nullable', 'url', 'max:500'],
            'music_url' => ['nullable', 'string', 'max:500', 'regex:/^(\/music\/[A-Za-z0-9._-]+|https?:\/\/\S+)$/'],
            'rsvp_enabled' => ['nullable', 'boolean'],
            'countdown_enabled' => ['nullable', 'boolean'],
            'is_published' => ['nullable', 'boolean'],
        ]);
    }

    /**
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    private function payload(array $data, bool $partial = false): array
    {
        $title = trim((string) ($data['title'] ?? ''));
        if ($title === '' && (array_key_exists('bride_name', $data) || array_key_exists('groom_name', $data))) {
            $title = implode(' & ', array_filter([trim((string) ($data['bride_name'] ?? '')), trim((string) ($data['groom_name'] ?? ''))]));
        }

        $columns = [
            'title' => $title !== '' ? $title : null,
            'event_type' => $data['event_type'] ?? null,
            'bride_name' => array_key_exists('bride_name', $data) ? trim((string) $data['bride_name']) : null,
            'groom_name' => array_key_exists('groom_name', $data) ? trim((string) ($data['groom_name'] ?? '')) : null,
            'event_at' => array_key_exists('date', $data) ? ($data['date'] ?: null) : null,
            'location_name' => array_key_exists('location_name', $data) ? ($data['location_name'] ?: null) : null,
            'address' => array_key_exists('address', $data) ? ($data['address'] ?: null) : null,
            'city' => array_key_exists('city', $data) ? ($data['city'] ?: null) : null,
            'map_url' => array_key_exists('map_url', $data) ? ($data['map_url'] ?: null) : null,
            'template' => array_key_exists('template', $data) ? ($data['template'] ?: null) : null,
            'message' => array_key_exists('message', $data) ? ($data['message'] ?: null) : null,
            'dress_code' => array_key_exists('dress_code', $data) ? ($data['dress_code'] ?: null) : null,
            'schedule' => array_key_exists('schedule', $data) ? ($data['schedule'] ?? []) : null,
            'cover_image' => array_key_exists('cover_image', $data) ? ($data['cover_image'] ?: null) : null,
            'music_url' => array_key_exists('music_url', $data) ? ($data['music_url'] ?: null) : null,
            'rsvp_enabled' => array_key_exists('rsvp_enabled', $data) ? (bool) $data['rsvp_enabled'] : null,
            'countdown_enabled' => array_key_exists('countdown_enabled', $data) ? (bool) $data['countdown_enabled'] : null,
            'is_published' => array_key_exists('is_published', $data) ? (bool) $data['is_published'] : null,
        ];

        if (! $partial) {
            return [
                'title' => $columns['title'] ?: 'Invitation',
                'event_type' => $columns['event_type'] ?? 'wedding',
                'bride_name' => $columns['bride_name'] ?? '',
                'groom_name' => $columns['groom_name'] ?? '',
                'event_at' => $columns['event_at'],
                'location_name' => $columns['location_name'],
                'address' => $columns['address'],
                'city' => $columns['city'],
                'map_url' => $columns['map_url'],
                'template' => $columns['template'] ?? 'botanica',
                'message' => $columns['message'],
                'dress_code' => $columns['dress_code'],
                'schedule' => $columns['schedule'] ?? [],
                'cover_image' => $columns['cover_image'],
                'music_url' => $columns['music_url'],
                'rsvp_enabled' => $columns['rsvp_enabled'] ?? true,
                'countdown_enabled' => $columns['countdown_enabled'] ?? true,
                'is_published' => $columns['is_published'] ?? true,
            ];
        }

        $present = [
            'title' => array_key_exists('title', $data) || array_key_exists('bride_name', $data) || array_key_exists('groom_name', $data),
            'event_type' => array_key_exists('event_type', $data),
            'bride_name' => array_key_exists('bride_name', $data),
            'groom_name' => array_key_exists('groom_name', $data),
            'event_at' => array_key_exists('date', $data),
            'location_name' => array_key_exists('location_name', $data),
            'address' => array_key_exists('address', $data),
            'city' => array_key_exists('city', $data),
            'map_url' => array_key_exists('map_url', $data),
            'template' => array_key_exists('template', $data),
            'message' => array_key_exists('message', $data),
            'dress_code' => array_key_exists('dress_code', $data),
            'schedule' => array_key_exists('schedule', $data),
            'cover_image' => array_key_exists('cover_image', $data),
            'music_url' => array_key_exists('music_url', $data),
            'rsvp_enabled' => array_key_exists('rsvp_enabled', $data),
            'countdown_enabled' => array_key_exists('countdown_enabled', $data),
            'is_published' => array_key_exists('is_published', $data),
        ];

        return array_filter(
            $columns,
            fn ($value, $key) => $present[$key] ?? false,
            ARRAY_FILTER_USE_BOTH,
        );
    }
}
