<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\City;
use App\Models\Service;
use App\Models\Vendor;
use App\Support\Media;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Illuminate\View\View;

class ServiceController extends Controller
{
    public function index(Request $request): View|RedirectResponse
    {
        $services = Service::query()
            ->with(['vendor', 'category'])
            ->when($request->string('q')->toString(), function ($query, $q) {
                $query->where(function ($inner) use ($q) {
                    $inner->where('slug', 'like', "%{$q}%")
                        ->orWhere('title', 'like', "%{$q}%")
                        ->orWhere('phone', 'like', "%{$q}%")
                        ->orWhereHas('vendor', fn ($vendor) => $vendor->where('name', 'like', "%{$q}%"));
                });
            })
            ->when($request->string('category')->toString(), fn ($query, $slug) => $query->whereHas(
                'category',
                fn ($category) => $category->where('slug', $slug)->orWhere('code', $slug)
            ))
            ->when($request->filled('vendor_id'), fn ($query) => $query->where('vendor_id', $request->integer('vendor_id')))
            ->when($request->string('status')->toString(), function ($query, $status) {
                if (in_array($status, array_keys(Service::MODERATION), true)) {
                    $query->where('moderation_status', $status);
                } elseif ($status === 'on') {
                    $query->where('moderation_status', Service::MODERATION_APPROVED);
                } elseif ($status === 'off') {
                    $query->where('moderation_status', '!=', Service::MODERATION_APPROVED);
                }
            })
            ->latest()
            ->paginate(10)
            ->withQueryString();

        if ($redirect = $this->redirectEmptyPage($services, 'admin.services.index')) {
            return $redirect;
        }

        return view('admin.services.index', [
            'services' => $services,
            'pending' => Service::query()->with(['vendor', 'category'])->where('moderation_status', Service::MODERATION_PENDING)->latest()->limit(12)->get(),
            'categories' => Category::query()->ordered()->get(),
            'vendors' => Vendor::query()->orderBy('name')->get(),
            'stats' => [
                'total' => Service::query()->count(),
                'pending' => Service::query()->where('moderation_status', Service::MODERATION_PENDING)->count(),
                'approved' => Service::query()->where('moderation_status', Service::MODERATION_APPROVED)->count(),
                'rejected' => Service::query()->where('moderation_status', Service::MODERATION_REJECTED)->count(),
            ],
        ]);
    }

    public function create(): View
    {
        return $this->form(new Service([
            'title' => ['ru' => '', 'uz' => '', 'en' => ''],
            'description' => ['ru' => '', 'uz' => '', 'en' => ''],
            'additional_info' => ['ru' => '', 'uz' => '', 'en' => ''],
            'price' => 0,
            'price_negotiable' => false,
            'min_quantity' => 1,
            'service_type' => 'piece',
            'booking_method' => 'form',
            'requires_date' => true,
            'advance_booking_days' => 1,
            'available_days' => [0, 1, 2, 3, 4, 5, 6],
            'city' => 'Ташкент',
            'images' => [],
            'videos' => [],
            'social_links' => [],
            'seo' => [],
            'is_active' => false,
            'moderation_status' => Service::MODERATION_PENDING,
        ]));
    }

    public function store(Request $request): RedirectResponse
    {
        $service = Service::query()->create($this->payload($request));

        return redirect()->route('admin.services.edit', $service)->with('status', 'Услуга на модерации. Одобрите её, чтобы обложка и фото появились на сайте.');
    }

    public function edit(Service $service): View
    {
        return $this->form($service);
    }

    public function update(Request $request, Service $service): RedirectResponse
    {
        $payload = $this->payload($request, $service);
        $service->update($payload);

        $status = 'Услуга сохранена.';
        if (! empty($payload['is_featured'])) {
            $status = $payload['featured_until']
                ? 'Услуга сохранена и поднята в топ каталога до '.optional(\Illuminate\Support\Carbon::parse($payload['featured_until']))->format('d.m.Y H:i').'.'
                : 'Услуга сохранена и поднята в топ каталога.';
        }

        return redirect()->route('admin.services.edit', $service)->with('status', $status);
    }

    public function destroy(Service $service): RedirectResponse
    {
        foreach ([...($service->images ?? []), ...($service->videos ?? [])] as $path) {
            Media::deleteIfStored($path);
        }

        $service->delete();

        return redirect()->route('admin.services.index')->with('status', 'Услуга удалена.');
    }

    public function toggle(Service $service): RedirectResponse
    {
        $next = $service->isApproved() ? Service::MODERATION_PENDING : Service::MODERATION_APPROVED;
        $service->update([
            'moderation_status' => $next,
            'is_active' => $next === Service::MODERATION_APPROVED,
        ]);

        return back()->with('status', $service->isApproved()
            ? 'Одобрено. Обложка и галерея на сайте.'
            : 'Снято с витрины, снова на модерации.');
    }

    public function moderate(Request $request, Service $service): RedirectResponse
    {
        $status = $request->validate([
            'moderation_status' => ['required', Rule::in(array_keys(Service::MODERATION))],
        ])['moderation_status'];

        $service->update([
            'moderation_status' => $status,
            'is_active' => $status === Service::MODERATION_APPROVED,
        ]);

        return back()->with('status', match ($status) {
            Service::MODERATION_APPROVED => 'Одобрено. Обложка и галерея на сайте.',
            Service::MODERATION_REJECTED => 'Отклонено. На витрине не показывается.',
            default => 'Вернули на модерацию.',
        });
    }

    public function storeImage(Request $request, Service $service): JsonResponse
    {
        return $this->storeMedia($request, $service, 'images', Service::MAX_IMAGES, [
            'image', 'mimes:jpeg,png,jpg,gif,webp', 'max:5120',
        ], 'Не удалось загрузить фото. До 5 МБ, JPEG/PNG/WebP/GIF.');
    }

    public function destroyImage(Request $request, Service $service): JsonResponse
    {
        return $this->destroyMedia($request, $service, 'images');
    }

    public function reorderImages(Request $request, Service $service): JsonResponse
    {
        $paths = $request->validate([
            'paths' => ['required', 'array', 'max:'.Service::MAX_IMAGES],
            'paths.*' => ['required', 'string'],
        ])['paths'];

        $current = array_values($service->images ?? []);
        $ordered = [];
        foreach ($paths as $path) {
            if (in_array($path, $current, true) && ! in_array($path, $ordered, true)) {
                $ordered[] = $path;
            }
        }
        foreach ($current as $path) {
            if (! in_array($path, $ordered, true)) {
                $ordered[] = $path;
            }
        }

        $service->update(['images' => $ordered]);

        return response()->json([
            'paths' => $ordered,
            'count' => count($ordered),
        ]);
    }

    public function storeVideo(Request $request, Service $service): JsonResponse
    {
        return $this->storeMedia($request, $service, 'videos', Service::MAX_VIDEOS, [
            'file', 'mimes:mp4,mov,webm,m4v', 'max:51200',
        ], 'Не удалось загрузить видео. До 50 МБ, MP4/MOV/WebM.');
    }

    public function destroyVideo(Request $request, Service $service): JsonResponse
    {
        return $this->destroyMedia($request, $service, 'videos');
    }

    /**
     * @param  list<string>  $rules
     */
    private function storeMedia(Request $request, Service $service, string $field, int $max, array $rules, string $uploadFail): JsonResponse
    {
        $service->refresh();
        $current = array_values($service->{$field} ?? []);
        if (count($current) >= $max) {
            throw ValidationException::withMessages([
                'file' => "Можно загрузить не больше {$max} файлов.",
            ]);
        }

        $data = $request->validate([
            'file' => ['required', ...$rules],
        ], [
            'file.uploaded' => $uploadFail,
            'file.image' => 'Можно загружать только изображения.',
            'file.mimes' => $uploadFail,
            'file.max' => $uploadFail,
            'file.required' => 'Выберите файл.',
        ]);

        /** @var \Illuminate\Http\UploadedFile $file */
        $file = $data['file'];
        $path = Media::store($file, 'services');
        $current[] = $path;
        $next = array_slice($current, 0, $max);
        $service->update([$field => $next]);

        return response()->json([
            'path' => $path,
            'url' => Media::url($path),
            'count' => count($next),
        ]);
    }

    private function destroyMedia(Request $request, Service $service, string $field): JsonResponse
    {
        $path = $request->validate([
            'path' => ['required', 'string'],
        ])['path'];

        $service->refresh();
        $current = array_values($service->{$field} ?? []);
        if (! in_array($path, $current, true)) {
            // Already gone (double-click / race) — treat as success so UI can drop the card.
            return response()->json([
                'path' => $path,
                'count' => count($current),
            ]);
        }

        Media::deleteIfStored($path);
        $next = array_values(array_filter($current, fn ($item) => $item !== $path));
        $service->update([$field => $next]);

        return response()->json([
            'path' => $path,
            'count' => count($next),
        ]);
    }

    private function form(Service $service): View
    {
        return view('admin.services.form', [
            'service' => $service,
            'vendors' => Vendor::query()->orderBy('name')->get(),
            'categories' => Category::query()->ordered()->get(),
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function payload(Request $request, ?Service $service = null): array
    {
        $data = $request->validate([
            'vendor_id' => ['nullable', 'exists:vendors,id'],
            'vendor_name' => ['required_without:vendor_id', 'nullable', 'string', 'max:160'],
            'vendor_phone' => ['nullable', 'string', 'max:32'],
            'vendor_email' => ['nullable', 'email', 'max:160'],
            'vendor_city' => ['nullable', City::rule()],
            'category_id' => ['required', 'exists:categories,id'],
            'title.ru' => ['required', 'string', 'max:160'],
            'title.uz' => ['required', 'string', 'max:160'],
            'title.en' => ['required', 'string', 'max:160'],
            'description.ru' => ['nullable', 'string', 'max:4000'],
            'description.uz' => ['nullable', 'string', 'max:4000'],
            'description.en' => ['nullable', 'string', 'max:4000'],
            'additional_info.ru' => ['nullable', 'string', 'max:4000'],
            'additional_info.uz' => ['nullable', 'string', 'max:4000'],
            'additional_info.en' => ['nullable', 'string', 'max:4000'],
            'seo.ru.title' => ['nullable', 'string', 'max:80'],
            'seo.uz.title' => ['nullable', 'string', 'max:80'],
            'seo.en.title' => ['nullable', 'string', 'max:80'],
            'seo.ru.description' => ['nullable', 'string', 'max:180'],
            'seo.uz.description' => ['nullable', 'string', 'max:180'],
            'seo.en.description' => ['nullable', 'string', 'max:180'],
            'seo.ru.keywords' => ['nullable', 'string', 'max:255'],
            'seo.uz.keywords' => ['nullable', 'string', 'max:255'],
            'seo.en.keywords' => ['nullable', 'string', 'max:255'],
            'slug' => ['nullable', 'string', 'max:180', Rule::unique('services', 'slug')->ignore($service?->id)],
            'price' => ['nullable', 'integer', 'min:0'],
            'min_quantity' => ['nullable', 'integer', 'min:1'],
            'max_quantity' => ['nullable', 'integer', 'min:1'],
            'service_type' => ['required', Rule::in(array_keys(Service::TYPES))],
            'booking_method' => ['required', Rule::in(array_keys(Service::BOOKING))],
            'city' => ['required', City::rule()],
            'phone' => ['nullable', 'string', 'max:32'],
            'advance_booking_days' => ['nullable', 'integer', 'min:0', 'max:365'],
            'available_days' => ['nullable', 'array'],
            'available_days.*' => ['integer', 'min:0', 'max:6'],
            'available_from' => ['nullable', 'date_format:H:i'],
            'available_to' => ['nullable', 'date_format:H:i'],
            'latitude' => ['nullable', 'numeric', 'between:-90,90'],
            'longitude' => ['nullable', 'numeric', 'between:-180,180'],
            'social_links.instagram' => ['nullable', 'string', 'max:180'],
            'social_links.telegram' => ['nullable', 'string', 'max:80'],
            'social_links.whatsapp' => ['nullable', 'string', 'max:32'],
            'keep_images' => ['nullable', 'array'],
            'keep_images.*' => ['nullable', 'string'],
            'keep_videos' => ['nullable', 'array'],
            'keep_videos.*' => ['nullable', 'string'],
            'images' => ['nullable', 'array', 'max:'.Service::MAX_IMAGES],
            'images.*' => ['image', 'mimes:jpeg,png,jpg,gif,webp', 'max:5120'],
            'cover_focus_x' => ['nullable', 'numeric', 'min:0', 'max:100'],
            'cover_focus_y' => ['nullable', 'numeric', 'min:0', 'max:100'],
            'videos' => ['nullable', 'array', 'max:'.Service::MAX_VIDEOS],
            'videos.*' => ['file', 'mimes:mp4,mov,webm,m4v', 'max:51200'],
            'moderation_status' => ['required', Rule::in(array_keys(Service::MODERATION))],
            'is_featured' => ['sometimes', 'boolean'],
            'featured_until' => ['nullable', 'date'],
        ], [
            'images.max' => 'Можно загрузить не больше '.Service::MAX_IMAGES.' фото.',
            'images.*.uploaded' => 'Не удалось загрузить фото. Максимум 5 МБ на файл; при нескольких фото общий объём тоже не должен быть слишком большим.',
            'images.*.image' => 'Можно загружать только изображения.',
            'images.*.mimes' => 'Фото: JPEG, PNG, WebP или GIF.',
            'images.*.max' => 'Каждое фото — не больше 5 МБ.',
            'videos.max' => 'Можно загрузить не больше '.Service::MAX_VIDEOS.' видео.',
            'videos.*.uploaded' => 'Не удалось загрузить видео. Максимум 50 МБ на файл.',
            'videos.*.mimes' => 'Видео: MP4, MOV или WebM.',
            'videos.*.max' => 'Каждое видео — не больше 50 МБ.',
        ]);

        if (! $request->filled('vendor_id') && ! $request->filled('vendor_name')) {
            throw ValidationException::withMessages([
                'vendor_id' => 'Выберите поставщика или создайте нового.',
            ]);
        }

        $slug = trim((string) ($data['slug'] ?? ''));
        if ($service) {
            $service->refresh();
        }
        $images = Media::sync(
            $service?->images ?? [],
            $request->input('keep_images', []),
            $request->file('images'),
            Service::MAX_IMAGES,
            'services',
        );
        $videos = Media::sync(
            $service?->videos ?? [],
            $request->input('keep_videos', []),
            $request->file('videos'),
            Service::MAX_VIDEOS,
            'services',
        );

        return [
            'vendor_id' => $this->resolveVendorId($request),
            'category_id' => $data['category_id'],
            'title' => [
                'ru' => trim($data['title']['ru']),
                'uz' => trim($data['title']['uz']),
                'en' => trim($data['title']['en']),
            ],
            'description' => [
                'ru' => trim((string) ($data['description']['ru'] ?? '')),
                'uz' => trim((string) ($data['description']['uz'] ?? '')),
                'en' => trim((string) ($data['description']['en'] ?? '')),
            ],
            'additional_info' => [
                'ru' => trim((string) ($data['additional_info']['ru'] ?? '')),
                'uz' => trim((string) ($data['additional_info']['uz'] ?? '')),
                'en' => trim((string) ($data['additional_info']['en'] ?? '')),
            ],
            'seo' => $this->seoPayload($data['seo'] ?? []),
            'slug' => $slug !== ''
                ? Service::makeSlug($slug, $service?->id)
                : ($service?->slug ?: Service::makeSlug($data['title']['ru'])),
            'price' => (int) ($data['price'] ?? 0),
            'price_negotiable' => $request->boolean('price_negotiable'),
            'min_quantity' => (int) ($data['min_quantity'] ?? 1),
            'max_quantity' => isset($data['max_quantity']) ? (int) $data['max_quantity'] : null,
            'service_type' => $data['service_type'],
            'booking_method' => $data['booking_method'],
            'requires_date' => $request->boolean('requires_date'),
            'advance_booking_days' => (int) ($data['advance_booking_days'] ?? 1),
            'available_days' => array_values(array_map('intval', $data['available_days'] ?? [])),
            'available_from' => $data['available_from'] ?? null,
            'available_to' => $data['available_to'] ?? null,
            'city' => $data['city'],
            'phone' => trim((string) ($data['phone'] ?? '')) ?: null,
            'latitude' => $data['latitude'] ?? null,
            'longitude' => $data['longitude'] ?? null,
            'social_links' => [
                'instagram' => trim((string) ($data['social_links']['instagram'] ?? '')) ?: null,
                'telegram' => trim((string) ($data['social_links']['telegram'] ?? '')) ?: null,
                'whatsapp' => trim((string) ($data['social_links']['whatsapp'] ?? '')) ?: null,
            ],
            'images' => $images,
            'cover_focus_x' => Service::clampFocus($request->input('cover_focus_x', $service?->cover_focus_x ?? 50)),
            'cover_focus_y' => Service::clampFocus($request->input('cover_focus_y', $service?->cover_focus_y ?? 50)),
            'videos' => $videos,
            'moderation_status' => $data['moderation_status'],
            'is_active' => $data['moderation_status'] === Service::MODERATION_APPROVED,
            'is_featured' => $request->boolean('is_featured'),
            'featured_until' => $request->boolean('is_featured') && ! empty($data['featured_until'])
                ? $data['featured_until']
                : null,
        ];
    }

    /**
     * @param  array<string, mixed>  $input
     * @return array<string, array{title: string, description: string, keywords: string}>
     */
    private function seoPayload(array $input): array
    {
        $seo = [];
        foreach (['ru', 'uz', 'en'] as $locale) {
            $seo[$locale] = [
                'title' => trim((string) data_get($input, "{$locale}.title", '')),
                'description' => trim((string) data_get($input, "{$locale}.description", '')),
                'keywords' => trim((string) data_get($input, "{$locale}.keywords", '')),
            ];
        }

        return $seo;
    }

    private function resolveVendorId(Request $request): int
    {
        if ($request->filled('vendor_id')) {
            return (int) $request->input('vendor_id');
        }

        $name = trim((string) $request->input('vendor_name'));
        $vendor = Vendor::query()->create([
            'code' => Vendor::makeCode(),
            'slug' => Vendor::makeSlug($name),
            'name' => $name,
            'description' => ['ru' => '', 'uz' => '', 'en' => ''],
            'phone' => trim((string) $request->input('vendor_phone')) ?: null,
            'email' => trim((string) $request->input('vendor_email')) ?: null,
            'city' => $request->input('vendor_city') ?: $request->input('city'),
            'cover_image' => null,
            'rating' => 0,
            'reviews_count' => 0,
            'is_active' => true,
        ]);

        return $vendor->id;
    }
}
