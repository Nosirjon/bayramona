@extends('admin.layout')

@section('title', $eventType->exists ? $eventType->nameRu() : 'Новый тип торжества')

@section('actions')
    <a class="btn btn-line" href="{{ route('admin.event-types.index') }}">К списку</a>
@endsection

@section('content')
    <form class="form-card form-wide" method="post" action="{{ $eventType->exists ? route('admin.event-types.update', $eventType) : route('admin.event-types.store') }}">
        @csrf
        @if ($eventType->exists)
            @method('put')
        @endif

        <p class="form-legend">Название в конструкторе</p>
        <div class="i18n-grid">
            <label>
                Русский
                <input name="name[ru]" value="{{ old('name.ru', $eventType->name['ru'] ?? '') }}" required>
            </label>
            <label>
                O‘zbekcha
                <input name="name[uz]" value="{{ old('name.uz', $eventType->name['uz'] ?? '') }}" required>
            </label>
            <label>
                English
                <input name="name[en]" value="{{ old('name.en', $eventType->name['en'] ?? '') }}" required>
            </label>
        </div>

        <p class="form-legend">Короткое описание</p>
        <div class="i18n-grid">
            <label>
                Русский
                <textarea name="description[ru]" rows="2">{{ old('description.ru', $eventType->description['ru'] ?? '') }}</textarea>
            </label>
            <label>
                O‘zbekcha
                <textarea name="description[uz]" rows="2">{{ old('description.uz', $eventType->description['uz'] ?? '') }}</textarea>
            </label>
            <label>
                English
                <textarea name="description[en]" rows="2">{{ old('description.en', $eventType->description['en'] ?? '') }}</textarea>
            </label>
        </div>

        <div class="i18n-grid">
            <label>
                Slug
                <input name="slug" value="{{ old('slug', $eventType->slug) }}" placeholder="wedding">
            </label>
            <label>
                Иконка
                <select name="icon" required>
                    @foreach (\App\Models\EventType::ICONS as $icon)
                        <option value="{{ $icon }}" @selected(old('icon', $eventType->icon ?: 'Sparkles') === $icon)>{{ $icon }}</option>
                    @endforeach
                </select>
            </label>
            <label>
                Порядок
                <input type="number" name="sort_order" min="0" value="{{ old('sort_order', $eventType->sort_order) }}">
            </label>
        </div>

        <label class="check">
            <input type="checkbox" name="is_active" value="1" @checked(old('is_active', $eventType->is_active))>
            Показывать на сайте
        </label>

        @if ($errors->any())
            <p class="error">{{ $errors->first() }}</p>
        @endif

        <button class="btn btn-full" type="submit">Сохранить</button>
    </form>
@endsection
