<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Category;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\View\View;

class CategoryController extends Controller
{
    public function index(Request $request): View|RedirectResponse
    {
        $categories = Category::query()
            ->ordered()
            ->withCount('services')
            ->paginate(20)
            ->withQueryString();

        if ($redirect = $this->redirectEmptyPage($categories, 'admin.categories.index')) {
            return $redirect;
        }

        return view('admin.categories.index', compact('categories'));
    }

    public function create(): View
    {
        return view('admin.categories.form', [
            'category' => new Category([
                'name' => ['ru' => '', 'uz' => '', 'en' => ''],
                'description' => ['ru' => '', 'uz' => '', 'en' => ''],
                'icon' => 'Tag',
                'color' => '#b08a4a',
                'sort_order' => (int) Category::query()->max('sort_order') + 1,
                'is_active' => true,
            ]),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $category = new Category;
        $category->fill($this->validated($request));
        $category->code = Category::makeCode();
        $category->save();

        return redirect()->route('admin.categories.index')->with('status', 'Категория создана.');
    }

    public function edit(Category $category): View
    {
        return view('admin.categories.form', compact('category'));
    }

    public function update(Request $request, Category $category): RedirectResponse
    {
        $category->update($this->validated($request, $category));

        return redirect()->route('admin.categories.index')->with('status', 'Категория сохранена.');
    }

    public function destroy(Category $category): RedirectResponse
    {
        if ($category->services()->exists()) {
            return back()->with('error', 'Сначала уберите услуги из этой категории.');
        }

        $category->delete();

        return redirect()->route('admin.categories.index')->with('status', 'Категория удалена.');
    }

    public function toggle(Category $category): RedirectResponse
    {
        $category->update(['is_active' => ! $category->is_active]);

        return back()->with('status', $category->is_active ? 'Категория включена.' : 'Категория скрыта.');
    }

    /**
     * @return array<string, mixed>
     */
    private function validated(Request $request, ?Category $category = null): array
    {
        $data = $request->validate([
            'name.ru' => ['required', 'string', 'max:120'],
            'name.uz' => ['required', 'string', 'max:120'],
            'name.en' => ['required', 'string', 'max:120'],
            'description.ru' => ['nullable', 'string', 'max:500'],
            'description.uz' => ['nullable', 'string', 'max:500'],
            'description.en' => ['nullable', 'string', 'max:500'],
            'slug' => ['nullable', 'string', 'max:160', Rule::unique('categories', 'slug')->ignore($category?->id)],
            'icon' => ['required', 'string', Rule::in(Category::ICONS)],
            'color' => ['required', 'string', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'crm_profile_code' => ['nullable', 'string', Rule::exists('crm_profiles', 'code')],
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
            'slug' => $slug !== '' ? Category::makeSlug($slug) : Category::makeSlug($data['name']['ru']),
            'icon' => $data['icon'],
            'color' => $data['color'],
            'crm_profile_code' => $data['crm_profile_code'] ?: null,
            'sort_order' => (int) ($data['sort_order'] ?? 0),
            'is_active' => $request->boolean('is_active'),
        ];
    }
}
