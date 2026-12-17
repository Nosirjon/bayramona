<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\City;
use App\Models\Service;
use App\Models\Vendor;
use App\Support\Media;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\View\View;

class VendorController extends Controller
{
    public function index(Request $request): View|RedirectResponse
    {
        $vendors = Vendor::query()
            ->withCount('services')
            ->when($request->string('q')->toString(), function ($query, $q) {
                $query->where(function ($inner) use ($q) {
                    $inner->where('name', 'like', "%{$q}%")
                        ->orWhere('phone', 'like', "%{$q}%")
                        ->orWhere('email', 'like', "%{$q}%")
                        ->orWhere('city', 'like', "%{$q}%");
                });
            })
            ->when($request->string('status')->toString() === 'on', fn ($query) => $query->where('is_active', true))
            ->when($request->string('status')->toString() === 'off', fn ($query) => $query->where('is_active', false))
            ->orderBy('name')
            ->paginate(20)
            ->withQueryString();

        if ($redirect = $this->redirectEmptyPage($vendors, 'admin.vendors.index')) {
            return $redirect;
        }

        return view('admin.vendors.index', compact('vendors'));
    }

    public function create(): View
    {
        return view('admin.vendors.form', [
            'vendor' => new Vendor([
                'description' => ['ru' => '', 'uz' => '', 'en' => ''],
                'city' => 'Ташкент',
                'is_active' => true,
            ]),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $vendor = Vendor::query()->create($this->payload($request));

        return redirect()->route('admin.vendors.edit', $vendor)->with('status', 'Поставщик создан.');
    }

    public function edit(Vendor $vendor): View
    {
        $vendor->loadCount('services');

        return view('admin.vendors.form', compact('vendor'));
    }

    public function update(Request $request, Vendor $vendor): RedirectResponse
    {
        $vendor->update($this->payload($request, $vendor));

        return redirect()->route('admin.vendors.edit', $vendor)->with('status', 'Поставщик сохранён.');
    }

    public function destroy(Vendor $vendor): RedirectResponse
    {
        if ($vendor->services()->exists()) {
            return back()->with('error', 'Сначала уберите или перенесите услуги этого поставщика.');
        }

        Media::deleteIfStored($vendor->cover_image);
        $vendor->delete();

        return redirect()->route('admin.vendors.index')->with('status', 'Поставщик удалён.');
    }

    public function toggle(Vendor $vendor): RedirectResponse
    {
        $vendor->update(['is_active' => ! $vendor->is_active]);

        return back()->with('status', $vendor->is_active ? 'Поставщик на сайте.' : 'Поставщик скрыт.');
    }

    /**
     * @return array<string, mixed>
     */
    private function payload(Request $request, ?Vendor $vendor = null): array
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:160'],
            'description.ru' => ['nullable', 'string', 'max:2000'],
            'description.uz' => ['nullable', 'string', 'max:2000'],
            'description.en' => ['nullable', 'string', 'max:2000'],
            'slug' => ['nullable', 'string', 'max:180', Rule::unique('vendors', 'slug')->ignore($vendor?->id)],
            'phone' => ['nullable', 'string', 'max:32'],
            'email' => ['nullable', 'email', 'max:160'],
            'instagram' => ['nullable', 'string', 'max:80'],
            'telegram' => ['nullable', 'string', 'max:80'],
            'city' => ['required', City::rule()],
            'cover' => ['nullable', 'image', 'mimes:jpeg,png,jpg,gif,webp', 'max:5120'],
            'cover_focus_x' => ['nullable', 'numeric', 'min:0', 'max:100'],
            'cover_focus_y' => ['nullable', 'numeric', 'min:0', 'max:100'],
        ]);

        $slug = trim((string) ($data['slug'] ?? ''));
        $cover = $vendor?->cover_image;
        $focusX = Service::clampFocus($request->input('cover_focus_x', $vendor?->cover_focus_x ?? 50));
        $focusY = Service::clampFocus($request->input('cover_focus_y', $vendor?->cover_focus_y ?? 50));

        if ($request->boolean('remove_cover') && $cover) {
            Media::deleteIfStored($cover);
            $cover = null;
            $focusX = 50.0;
            $focusY = 50.0;
        }

        if ($request->hasFile('cover')) {
            Media::deleteIfStored($cover);
            $cover = Media::store($request->file('cover'), 'vendors');
        }

        if (! $cover) {
            $focusX = 50.0;
            $focusY = 50.0;
        }

        return [
            'name' => trim($data['name']),
            'description' => [
                'ru' => trim((string) ($data['description']['ru'] ?? '')),
                'uz' => trim((string) ($data['description']['uz'] ?? '')),
                'en' => trim((string) ($data['description']['en'] ?? '')),
            ],
            'slug' => $slug !== ''
                ? Vendor::makeSlug($slug, $vendor?->id)
                : ($vendor?->slug ?: Vendor::makeSlug($data['name'])),
            'phone' => trim((string) ($data['phone'] ?? '')) ?: null,
            'email' => trim((string) ($data['email'] ?? '')) ?: null,
            'instagram' => trim((string) ($data['instagram'] ?? '')) ?: null,
            'telegram' => trim((string) ($data['telegram'] ?? '')) ?: null,
            'city' => $data['city'],
            'cover_image' => $cover,
            'cover_focus_x' => $focusX,
            'cover_focus_y' => $focusY,
            'is_active' => $request->boolean('is_active'),
            'code' => $vendor?->code ?? Vendor::makeCode(),
        ];
    }
}
