@extends('admin.layout')

@section('title', $category->exists ? $category->nameRu() : 'Новая категория')

@section('actions')
    <a class="btn btn-line" href="{{ route('admin.categories.index') }}">К списку</a>
@endsection

@section('content')
    <form class="form-card form-wide" method="post" action="{{ $category->exists ? route('admin.categories.update', $category) : route('admin.categories.store') }}">
        @csrf
        @if ($category->exists)
            @method('put')
        @endif

        <p class="form-legend">Название на сайте /ru/services</p>
        <div class="i18n-grid">
            <label>
                Русский
                <input name="name[ru]" value="{{ old('name.ru', $category->name['ru'] ?? '') }}" required>
            </label>
            <label>
                O‘zbekcha
                <input name="name[uz]" value="{{ old('name.uz', $category->name['uz'] ?? '') }}" required>
            </label>
            <label>
                English
                <input name="name[en]" value="{{ old('name.en', $category->name['en'] ?? '') }}" required>
            </label>
        </div>

        <p class="form-legend">Описание</p>
        <div class="i18n-grid">
            <label>
                Русский
                <textarea name="description[ru]" rows="3">{{ old('description.ru', $category->description['ru'] ?? '') }}</textarea>
            </label>
            <label>
                O‘zbekcha
                <textarea name="description[uz]" rows="3">{{ old('description.uz', $category->description['uz'] ?? '') }}</textarea>
            </label>
            <label>
                English
                <textarea name="description[en]" rows="3">{{ old('description.en', $category->description['en'] ?? '') }}</textarea>
            </label>
        </div>

        <label>
            Slug в URL
            <input name="slug" value="{{ old('slug', $category->slug) }}" placeholder="fotograf">
        </label>

        <div class="i18n-grid">
            <label>
                Иконка
                <select name="icon">
                    @foreach (\App\Models\Category::ICONS as $icon)
                        <option value="{{ $icon }}" @selected(old('icon', $category->icon) === $icon)>{{ $icon }}</option>
                    @endforeach
                </select>
            </label>
            <label>
                Цвет
                <span class="color-row">
                    <input type="color" name="color" value="{{ old('color', $category->color ?: '#b08a4a') }}">
                    <input class="mono" value="{{ old('color', $category->color ?: '#b08a4a') }}" readonly>
                </span>
            </label>
            <label>
                Порядок
                <input type="number" name="sort_order" min="0" value="{{ old('sort_order', $category->sort_order) }}">
            </label>
        </div>

        @php(\App\Models\CrmProfile::syncCatalogue())
        <label>
            CRM-профиль для поставщиков этой категории
            <select name="crm_profile_code">
                <option value="">Общий (по умолчанию)</option>
                @foreach (\App\Models\CrmProfile::query()->ordered()->get() as $profile)
                    <option value="{{ $profile->code }}" @selected(old('crm_profile_code', $category->crm_profile_code) === $profile->code)>{{ $profile->nameRu() }} · «{{ $profile->noun['ru'] ?? '' }}»</option>
                @endforeach
            </select>
        </label>
        <p class="muted" style="font-size: 0.78rem; margin: 0.25rem 0 1rem;">Профиль задаёт воронку, поля заявки и слова в кабинете поставщика. Настраивается в разделе «CRM-профили».</p>

        <label class="check">
            <input type="checkbox" name="is_active" value="1" @checked(old('is_active', $category->is_active))>
            Показывать на сайте и в приложении
        </label>

        @if ($errors->any())
            <p class="error">{{ $errors->first() }}</p>
        @endif

        <button class="btn btn-full" type="submit">Сохранить</button>
    </form>
    <script>
        const color = document.querySelector('input[type="color"][name="color"]');
        const text = color?.parentElement.querySelector('input.mono');
        color?.addEventListener('input', () => { if (text) text.value = color.value; });
    </script>
@endsection
