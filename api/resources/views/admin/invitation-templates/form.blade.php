@extends('admin.layout')

@section('title', $template->nameRu())

@section('actions')
    <a class="btn btn-line" href="{{ route('admin.invitation-templates.index') }}">К списку</a>
@endsection

@section('content')
    <form class="form-card form-wide" method="post" action="{{ route('admin.invitation-templates.update', $template) }}">
        @csrf
        @method('put')

        <p class="muted" style="margin: 0 0 1rem;">Код стиля: <span class="mono">{{ $template->code }}</span>. Дизайн задан в коде сайта, здесь только тексты, события и порядок.</p>

        <p class="form-legend">Название в конструкторе</p>
        <div class="i18n-grid">
            <label>
                Русский
                <input name="name[ru]" value="{{ old('name.ru', $template->name['ru'] ?? '') }}" required>
            </label>
            <label>
                O‘zbekcha
                <input name="name[uz]" value="{{ old('name.uz', $template->name['uz'] ?? '') }}" required>
            </label>
            <label>
                English
                <input name="name[en]" value="{{ old('name.en', $template->name['en'] ?? '') }}" required>
            </label>
        </div>

        <p class="form-legend">Короткое описание</p>
        <div class="i18n-grid">
            <label>
                Русский
                <textarea name="lead[ru]" rows="2">{{ old('lead.ru', $template->lead['ru'] ?? '') }}</textarea>
            </label>
            <label>
                O‘zbekcha
                <textarea name="lead[uz]" rows="2">{{ old('lead.uz', $template->lead['uz'] ?? '') }}</textarea>
            </label>
            <label>
                English
                <textarea name="lead[en]" rows="2">{{ old('lead.en', $template->lead['en'] ?? '') }}</textarea>
            </label>
        </div>

        <p class="form-legend">Для каких событий</p>
        <label class="check">
            <input type="checkbox" name="is_universal" value="1" @checked(old('is_universal', $template->is_universal))>
            Универсальный: показывать для всех событий
        </label>
        <div class="i18n-grid" style="margin-top: 0.5rem;">
            @foreach ($occasions as $code => $names)
                <label class="check">
                    <input type="checkbox" name="events[]" value="{{ $code }}" @checked(in_array($code, old('events', $template->events ?? []), true))>
                    {{ $names['ru'] }}
                </label>
            @endforeach
        </div>
        <p class="muted" style="font-size: 0.78rem; margin: 0.5rem 0 1rem;">Если «Универсальный» выключен, стиль показывается только для отмеченных событий. Без единой отметки он станет универсальным.</p>

        <div class="i18n-grid">
            <label>
                Порядок
                <input type="number" name="sort_order" min="0" value="{{ old('sort_order', $template->sort_order) }}">
            </label>
        </div>

        <label class="check">
            <input type="checkbox" name="is_active" value="1" @checked(old('is_active', $template->is_active))>
            Показывать на сайте
        </label>

        @if ($errors->any())
            <p class="error">{{ $errors->first() }}</p>
        @endif

        <button class="btn btn-full" type="submit">Сохранить</button>
    </form>
@endsection
