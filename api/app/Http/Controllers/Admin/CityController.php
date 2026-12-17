<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\City;
use App\Models\Service;
use App\Models\Vendor;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\View\View;

class CityController extends Controller
{
    public function index(Request $request): View|RedirectResponse
    {
        $cities = City::query()
            ->ordered()
            ->paginate(30)
            ->withQueryString();

        if ($redirect = $this->redirectEmptyPage($cities, 'admin.cities.index')) {
            return $redirect;
        }

        $names = $cities->getCollection()->map->nameRu()->filter()->all();
        $serviceCounts = $names
            ? Service::query()->whereIn('city', $names)->selectRaw('city, count(*) as aggregate')->groupBy('city')->pluck('aggregate', 'city')
            : collect();
        $vendorCounts = $names
            ? Vendor::query()->whereIn('city', $names)->selectRaw('city, count(*) as aggregate')->groupBy('city')->pluck('aggregate', 'city')
            : collect();

        return view('admin.cities.index', compact('cities', 'serviceCounts', 'vendorCounts'));
    }

    public function create(): View
    {
        return view('admin.cities.form', [
            'city' => new City([
                'name' => ['ru' => '', 'uz' => '', 'en' => ''],
                'sort_order' => (int) City::query()->max('sort_order') + 1,
                'is_active' => true,
            ]),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $city = new City;
        $city->fill($this->validated($request));
        $city->save();

        return redirect()->route('admin.cities.index')->with('status', 'Город добавлен.');
    }

    public function edit(City $city): View
    {
        return view('admin.cities.form', compact('city'));
    }

    public function update(Request $request, City $city): RedirectResponse
    {
        $previous = $city->nameRu();
        $city->update($this->validated($request, $city));
        $city->renameUsages($previous, $city->nameRu());

        return redirect()->route('admin.cities.index')->with('status', 'Город сохранён.');
    }

    public function destroy(City $city): RedirectResponse
    {
        if ($city->usageCount() > 0) {
            return back()->with('error', 'Сначала смените город у услуг и поставщиков, которые его используют.');
        }

        $city->delete();

        return redirect()->route('admin.cities.index')->with('status', 'Город удалён.');
    }

    public function toggle(City $city): RedirectResponse
    {
        $city->update(['is_active' => ! $city->is_active]);

        return back()->with('status', $city->is_active ? 'Город показан на сайте.' : 'Город скрыт.');
    }

    /**
     * @return array<string, mixed>
     */
    private function validated(Request $request, ?City $city = null): array
    {
        $data = $request->validate([
            'name.ru' => ['required', 'string', 'max:80'],
            'name.uz' => ['required', 'string', 'max:80'],
            'name.en' => ['required', 'string', 'max:80'],
            'slug' => ['nullable', 'string', 'max:80', Rule::unique('cities', 'slug')->ignore($city?->id)],
            'latitude' => ['nullable', 'numeric', 'between:-90,90'],
            'longitude' => ['nullable', 'numeric', 'between:-180,180'],
            'sort_order' => ['nullable', 'integer', 'min:0', 'max:999'],
        ]);

        $slug = trim((string) ($data['slug'] ?? ''));

        return [
            'name' => [
                'ru' => trim($data['name']['ru']),
                'uz' => trim($data['name']['uz']),
                'en' => trim($data['name']['en']),
            ],
            'slug' => $slug !== '' ? City::makeSlug($slug) : City::makeSlug($data['name']['ru']),
            'latitude' => $data['latitude'] ?? null,
            'longitude' => $data['longitude'] ?? null,
            'sort_order' => (int) ($data['sort_order'] ?? 0),
            'is_active' => $request->boolean('is_active'),
        ];
    }
}
