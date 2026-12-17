@extends('admin.layout')

@php
    $langs = ['ru' => 'Русский', 'uz' => 'O‘zbekcha', 'en' => 'English'];
    $focus = $vendor->exists ? $vendor->coverFocus() : ['x' => 50.0, 'y' => 50.0];
    $focusX = old('cover_focus_x', $focus['x']);
    $focusY = old('cover_focus_y', $focus['y']);
    $coverUrl = $vendor->cover_image ? \App\Support\Media::url($vendor->cover_image) : null;
@endphp

@section('title', $vendor->exists ? $vendor->name : 'Новый поставщик')

@section('actions')
    <a class="btn btn-line" href="{{ route('admin.vendors.index') }}">К списку</a>
@endsection

@section('content')
    @if ($errors->any())
        <ul class="flash flash-error" style="list-style: disc; padding-left: 1.4rem;">
            @foreach ($errors->all() as $error)
                <li>{{ $error }}</li>
            @endforeach
        </ul>
    @endif

    <form class="editor" method="post" enctype="multipart/form-data" action="{{ $vendor->exists ? route('admin.vendors.update', $vendor) : route('admin.vendors.store') }}">
        @csrf
        @if ($vendor->exists)
            @method('put')
        @endif

        <div class="editor-main">
            <section class="editor-card">
                <div class="editor-head"><h2>Карточка</h2></div>
                <label>Название<input name="name" value="{{ old('name', $vendor->name) }}" required></label>
                <div class="i18n-grid">
                    <label>Город
                        <select name="city">
                            @foreach (\App\Models\City::names() as $city)
                                <option value="{{ $city }}" @selected(old('city', $vendor->city) === $city)>{{ $city }}</option>
                            @endforeach
                        </select>
                    </label>
                    <label>Slug<input name="slug" value="{{ old('slug', $vendor->slug) }}"></label>
                    <label>Телефон<input name="phone" value="{{ old('phone', $vendor->phone) }}" placeholder="+998 90 123 45 67"></label>
                </div>
                <div class="i18n-grid">
                    <label>Email<input type="email" name="email" value="{{ old('email', $vendor->email) }}"></label>
                    <label>Instagram<input name="instagram" value="{{ old('instagram', $vendor->instagram) }}" placeholder="studio.uz"></label>
                    <label>Telegram<input name="telegram" value="{{ old('telegram', $vendor->telegram) }}" placeholder="studio_uz"></label>
                </div>
            </section>

            <section class="editor-card">
                <div class="editor-head">
                    <h2>Описание</h2>
                    <div class="lang-tabs" data-tabs="vendor">
                        @foreach ($langs as $code => $label)
                            <button type="button" data-lang="{{ $code }}" class="{{ $code === 'ru' ? 'on' : '' }}">{{ $label }}</button>
                        @endforeach
                    </div>
                </div>
                @foreach ($langs as $code => $label)
                    <div data-pane="vendor" data-lang="{{ $code }}" @if ($code !== 'ru') hidden @endif>
                        <label>{{ $label }}
                            <textarea name="description[{{ $code }}]" rows="5">{{ old("description.$code", $vendor->description[$code] ?? '') }}</textarea>
                        </label>
                    </div>
                @endforeach
            </section>

            <section class="editor-card">
                <div class="editor-head">
                    <h2>Обложка</h2>
                    <span class="muted">Кликните по превью — так кадр обрежется на странице поставщика.</span>
                </div>

                <div class="cover-focus" data-cover-focus @if (! $coverUrl) hidden @endif>
                    <div class="cover-focus-grid">
                        <button type="button" class="cover-focus-stage is-wide" data-focus-stage aria-label="Выбрать точку фокуса">
                            <img
                                data-focus-image
                                src="{{ $coverUrl ?? '' }}"
                                alt=""
                                style="object-position: {{ $focusX }}% {{ $focusY }}%;"
                            >
                            <span class="cover-focus-pin" data-focus-pin style="left: {{ $focusX }}%; top: {{ $focusY }}%;"></span>
                        </button>
                        <div class="cover-focus-meta">
                            <p class="muted">Превью как на странице поставщика. Важная часть кадра — лицо, зал, бренд — должна попасть под точку.</p>
                            <input type="hidden" name="cover_focus_x" data-focus-x value="{{ $focusX }}">
                            <input type="hidden" name="cover_focus_y" data-focus-y value="{{ $focusY }}">
                            <button type="button" class="btn btn-line" data-focus-reset style="margin-top: 0.75rem;">Сбросить в центр</button>
                            @if ($vendor->cover_image)
                                <label class="check" style="margin-top: 0.9rem;">
                                    <input type="checkbox" name="remove_cover" value="1" data-remove-cover>
                                    Убрать обложку
                                </label>
                            @endif
                        </div>
                    </div>
                </div>

                <label class="dropzone" style="margin-top: 0.9rem;">
                    <input type="file" name="cover" accept="image/jpeg,image/png,image/webp,image/gif" data-cover-input>
                    <span>{{ $vendor->cover_image ? 'Заменить фото' : 'Загрузить фото' }}</span>
                    <small>JPG, PNG, WebP · до 5 МБ</small>
                </label>
            </section>
        </div>

        <aside class="editor-side">
            <section class="editor-card sticky-card">
                <label class="check" style="margin-top: 0;">
                    <input type="checkbox" name="is_active" value="1" @checked(old('is_active', $vendor->is_active))>
                    Показывать на сайте и в приложении
                </label>
                <button class="btn btn-full" type="submit">Сохранить</button>
                @if ($vendor->exists)
                    <div class="side-meta">
                        <div><span class="muted">Код</span><b>{{ $vendor->code }}</b></div>
                        <div><span class="muted">Услуги</span><b>{{ $vendor->services_count ?? $vendor->services()->count() }}</b></div>
                    </div>
                    <a class="btn btn-line btn-full" href="{{ route('admin.services.index', ['vendor_id' => $vendor->id]) }}">Услуги поставщика</a>
                    <button class="btn btn-line btn-full" type="submit" form="delete-vendor" onclick="return confirm('Удалить «{{ $vendor->name }}»?')">Удалить</button>
                @endif
            </section>
        </aside>
    </form>

    @if ($vendor->exists)
        <form id="delete-vendor" method="post" action="{{ route('admin.vendors.destroy', $vendor) }}">
            @csrf
            @method('delete')
        </form>
    @endif

    <script>
        document.querySelectorAll('[data-tabs]').forEach((tabs) => {
            const group = tabs.dataset.tabs;
            tabs.querySelectorAll('button').forEach((btn) => {
                btn.addEventListener('click', () => {
                    tabs.querySelectorAll('button').forEach((item) => item.classList.toggle('on', item === btn));
                    document.querySelectorAll(`[data-pane="${group}"]`).forEach((pane) => {
                        pane.hidden = pane.dataset.lang !== btn.dataset.lang;
                    });
                });
            });
        });

        const focusRoot = document.querySelector('[data-cover-focus]');
        const focusStage = focusRoot?.querySelector('[data-focus-stage]');
        const focusImage = focusRoot?.querySelector('[data-focus-image]');
        const focusPin = focusRoot?.querySelector('[data-focus-pin]');
        const focusX = focusRoot?.querySelector('[data-focus-x]');
        const focusY = focusRoot?.querySelector('[data-focus-y]');
        const coverInput = document.querySelector('[data-cover-input]');
        const removeCover = document.querySelector('[data-remove-cover]');
        const originalCover = focusImage?.getAttribute('src') || '';
        let previewUrl = '';

        function applyFocus(x, y) {
            if (!focusImage || !focusPin || !focusX || !focusY) return;
            const nx = Math.min(100, Math.max(0, Number(x)));
            const ny = Math.min(100, Math.max(0, Number(y)));
            focusX.value = nx.toFixed(2);
            focusY.value = ny.toFixed(2);
            focusImage.style.objectPosition = `${nx}% ${ny}%`;
            focusPin.style.left = `${nx}%`;
            focusPin.style.top = `${ny}%`;
        }

        function showCover(src, resetFocus) {
            if (!focusRoot || !focusImage) return;
            if (!src) {
                focusRoot.hidden = true;
                focusImage.removeAttribute('src');
                return;
            }
            focusRoot.hidden = false;
            focusImage.setAttribute('src', src);
            if (resetFocus) applyFocus(50, 50);
            else applyFocus(focusX?.value || 50, focusY?.value || 50);
        }

        focusStage?.addEventListener('click', (event) => {
            const rect = focusStage.getBoundingClientRect();
            if (!rect.width || !rect.height) return;
            const x = ((event.clientX - rect.left) / rect.width) * 100;
            const y = ((event.clientY - rect.top) / rect.height) * 100;
            applyFocus(x, y);
        });

        focusRoot?.querySelector('[data-focus-reset]')?.addEventListener('click', () => applyFocus(50, 50));

        coverInput?.addEventListener('change', () => {
            if (previewUrl) URL.revokeObjectURL(previewUrl);
            previewUrl = '';
            const file = coverInput.files?.[0];
            if (!file) {
                showCover(originalCover, false);
                return;
            }
            if (removeCover) removeCover.checked = false;
            previewUrl = URL.createObjectURL(file);
            showCover(previewUrl, true);
        });

        removeCover?.addEventListener('change', () => {
            if (removeCover.checked) {
                if (previewUrl) URL.revokeObjectURL(previewUrl);
                previewUrl = '';
                if (coverInput) coverInput.value = '';
                showCover('', false);
                applyFocus(50, 50);
            } else {
                showCover(originalCover, false);
            }
        });
    </script>
@endsection
