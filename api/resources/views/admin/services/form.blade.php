@extends('admin.layout')

@php
    $langs = ['ru' => 'Русский', 'uz' => 'O‘zbekcha', 'en' => 'English'];
    $images = old('keep_images', $service->images ?? []);
    $videos = old('keep_videos', $service->videos ?? []);
    $days = old('available_days', $service->available_days ?? []);
    $selectedVendorId = old('vendor_id', $service->vendor_id ?? $vendors->first()?->id);
    $tabs = [
        'copy' => 'Текст',
        'media' => 'Медиа',
        'catalog' => 'Каталог',
        'booking' => 'Бронь',
        'contacts' => 'Контакты',
        'seo' => 'SEO',
    ];
    $errorTab = '';
    foreach ($errors->keys() as $key) {
        $errorTab = match (true) {
            str_starts_with($key, 'images') || str_starts_with($key, 'videos') || str_starts_with($key, 'keep_') => 'media',
            str_starts_with($key, 'category') || str_starts_with($key, 'vendor') || $key === 'city' => 'catalog',
            in_array($key, ['price', 'service_type', 'booking_method', 'min_quantity', 'max_quantity', 'price_negotiable', 'requires_date', 'advance_booking_days', 'available_from', 'available_to'], true) || str_starts_with($key, 'available_days') => 'booking',
            $key === 'phone' || str_starts_with($key, 'social_links') || in_array($key, ['latitude', 'longitude'], true) => 'contacts',
            $key === 'slug' || str_starts_with($key, 'seo') => 'seo',
            default => 'copy',
        };
        break;
    }
    $seo = old('seo', $service->seo ?? []);
@endphp

@section('title', $service->exists ? $service->titleRu() : 'Новая услуга')

@section('actions')
    @if ($service->exists && $service->isApproved())
        <a class="btn btn-line" href="{{ $service->siteUrl() }}" target="_blank" rel="noopener">
            <x-icon name="eye" />
            На сайте
        </a>
    @endif
    <a class="btn btn-line" href="{{ route('admin.services.index') }}">К списку</a>
@endsection

@section('content')
    @if ($errors->any())
        <ul class="flash flash-error" style="list-style: disc; padding-left: 1.4rem;">
            @foreach ($errors->all() as $error)
                <li>{{ $error }}</li>
            @endforeach
        </ul>
    @endif

    <form class="editor-wrap" method="post" enctype="multipart/form-data" action="{{ $service->exists ? route('admin.services.update', $service) : route('admin.services.store') }}" data-error-tab="{{ $errorTab }}">
        @csrf
        @if ($service->exists)
            @method('put')
        @endif

        <nav class="editor-tabs" data-editor-tabs>
            @foreach ($tabs as $id => $label)
                <button type="button" data-tab="{{ $id }}">{{ $label }}</button>
            @endforeach
        </nav>

        <div class="editor">
            <div class="editor-main">
                <section class="editor-card" data-editor-pane="copy" hidden>
                    <div class="editor-head">
                        <h2>Название и описание</h2>
                        <div class="lang-tabs" data-tabs="copy">
                            @foreach ($langs as $code => $label)
                                <button type="button" data-lang="{{ $code }}" class="{{ $code === 'ru' ? 'on' : '' }}">{{ $label }}</button>
                            @endforeach
                        </div>
                    </div>
                    @foreach ($langs as $code => $label)
                        <div data-pane="copy" data-lang="{{ $code }}" @if ($code !== 'ru') hidden @endif>
                            <label>Название
                                <input name="title[{{ $code }}]" value="{{ old("title.$code", $service->title[$code] ?? '') }}" required>
                            </label>
                            <label>Описание
                                <textarea name="description[{{ $code }}]" rows="5">{{ old("description.$code", $service->description[$code] ?? '') }}</textarea>
                            </label>
                            <label>Что входит / детали
                                <textarea name="additional_info[{{ $code }}]" rows="4" placeholder="Состав пакета, что включено, условия">{{ old("additional_info.$code", data_get($service->additional_info, $code, '')) }}</textarea>
                            </label>
                        </div>
                    @endforeach
                </section>

                <section class="editor-card" data-editor-pane="media" hidden>
                    <div class="editor-head">
                        <h2>Галерея</h2>
                        <span class="muted">Первое фото — обложка на /ru/services. До {{ \App\Models\Service::MAX_IMAGES }} фото и {{ \App\Models\Service::MAX_VIDEOS }} видео. Файлы сохраняются сразу при выборе.</span>
                    </div>
                    @if (! $service->exists)
                        <p class="muted" style="margin: 0 0 0.8rem;">Сначала сохраните услугу — после этого фото и видео можно будет загружать сразу на сервер.</p>
                    @endif
                    <div
                        class="gallery"
                        data-gallery
                        data-gallery-images
                        data-kind="images"
                        data-max="{{ \App\Models\Service::MAX_IMAGES }}"
                        @if ($service->exists)
                            data-upload-url="{{ route('admin.services.images.store', $service) }}"
                            data-delete-url="{{ route('admin.services.images.destroy', $service) }}"
                            data-reorder-url="{{ route('admin.services.images.reorder', $service) }}"
                        @endif
                    >
                        <div class="gallery-grid" data-existing="images">
                            @foreach ($images as $path)
                                <figure class="gallery-item" data-item>
                                    <img src="{{ \App\Support\Media::url($path) }}" alt="">
                                    <input type="hidden" name="keep_images[]" value="{{ $path }}">
                                    <div class="gallery-actions">
                                        <button type="button" data-cover>Обложка</button>
                                        <button type="button" class="danger" data-remove>Убрать</button>
                                    </div>
                                </figure>
                            @endforeach
                        </div>
                        <div class="gallery-grid" data-pending></div>
                        <label class="dropzone {{ $service->exists ? '' : 'is-disabled' }}">
                            <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" multiple {{ $service->exists ? '' : 'disabled' }}>
                            <span>Загрузить фото</span>
                            <small>JPG, PNG, WebP · до 5 МБ · сразу на сервер</small>
                        </label>
                    </div>

                    @php
                        $focus = $service->exists ? $service->coverFocus() : ['x' => 50.0, 'y' => 50.0];
                        $focusX = old('cover_focus_x', $focus['x']);
                        $focusY = old('cover_focus_y', $focus['y']);
                        $coverUrl = $images[0] ?? null;
                    @endphp
                    <div class="cover-focus" data-cover-focus @if (! $coverUrl && ! old('keep_images')) hidden @endif>
                        <div class="editor-head" style="margin-top: 1.1rem;">
                            <h2>Кадр обложки</h2>
                            <span class="muted">Кликните по фото — так оно обрежется на карточке в каталоге.</span>
                        </div>
                        <div class="cover-focus-grid">
                            <button type="button" class="cover-focus-stage" data-focus-stage aria-label="Выбрать точку фокуса">
                                <img
                                    data-focus-image
                                    src="{{ $coverUrl ? \App\Support\Media::url($coverUrl) : '' }}"
                                    alt=""
                                    style="object-position: {{ $focusX }}% {{ $focusY }}%;"
                                >
                                <span class="cover-focus-pin" data-focus-pin style="left: {{ $focusX }}%; top: {{ $focusY }}%;"></span>
                            </button>
                            <div class="cover-focus-meta">
                                <p class="muted">Превью как на <code>/ru/services</code> (4∶3). Важная часть кадра — лицо, зал, букет — должна попасть под точку.</p>
                                <input type="hidden" name="cover_focus_x" data-focus-x value="{{ $focusX }}">
                                <input type="hidden" name="cover_focus_y" data-focus-y value="{{ $focusY }}">
                                <button type="button" class="btn btn-line" data-focus-reset style="margin-top: 0.75rem;">Сбросить в центр</button>
                            </div>
                        </div>
                    </div>

                    <div
                        class="gallery"
                        data-gallery
                        data-kind="videos"
                        data-max="{{ \App\Models\Service::MAX_VIDEOS }}"
                        style="margin-top: 1rem;"
                        @if ($service->exists)
                            data-upload-url="{{ route('admin.services.videos.store', $service) }}"
                            data-delete-url="{{ route('admin.services.videos.destroy', $service) }}"
                        @endif
                    >
                        <div class="gallery-grid" data-existing="videos">
                            @foreach ($videos as $path)
                                <figure class="gallery-item" data-item>
                                    <video src="{{ \App\Support\Media::url($path) }}" muted></video>
                                    <input type="hidden" name="keep_videos[]" value="{{ $path }}">
                                    <div class="gallery-actions">
                                        <button type="button" class="danger" data-remove>Убрать</button>
                                    </div>
                                </figure>
                            @endforeach
                        </div>
                        <div class="gallery-grid" data-pending></div>
                        <label class="dropzone {{ $service->exists ? '' : 'is-disabled' }}">
                            <input type="file" accept="video/mp4,video/quicktime,video/webm" multiple {{ $service->exists ? '' : 'disabled' }}>
                            <span>Загрузить видео</span>
                            <small>MP4, MOV, WebM · до 50 МБ · сразу на сервер</small>
                        </label>
                    </div>
                </section>

                <section class="editor-card" data-editor-pane="catalog" hidden>
                    <div class="editor-head"><h2>Каталог</h2></div>
                    <div class="i18n-grid">
                        <label>
                            Категория
                            <select name="category_id" required>
                                @foreach ($categories as $category)
                                    <option value="{{ $category->id }}" @selected(old('category_id', $service->category_id) == $category->id)>{{ $category->nameRu() }}</option>
                                @endforeach
                            </select>
                        </label>
                        <label>
                            Город
                            <select name="city">
                                @foreach (\App\Models\City::names() as $city)
                                    <option value="{{ $city }}" @selected(old('city', $service->city) === $city)>{{ $city }}</option>
                                @endforeach
                            </select>
                        </label>
                    </div>
                    <label>
                        Поставщик
                        <select name="vendor_id" id="vendor_id" data-search-select data-search-placeholder="Найти поставщика">
                            <option value="">+ Новый поставщик</option>
                            @foreach ($vendors as $vendor)
                                <option value="{{ $vendor->id }}" @selected((string) $selectedVendorId === (string) $vendor->id)>{{ $vendor->name }} · {{ $vendor->city }}</option>
                            @endforeach
                        </select>
                    </label>
                    <div id="new-vendor" class="new-vendor" hidden>
                        <p class="muted" style="margin: 0 0 0.4rem;">Карточка студии появится в разделе «Поставщики».</p>
                        <div class="i18n-grid">
                            <label>Название<input name="vendor_name" value="{{ old('vendor_name') }}"></label>
                            <label>Телефон<input name="vendor_phone" value="{{ old('vendor_phone') }}" placeholder="+998 90 123 45 67"></label>
                            <label>Email<input name="vendor_email" type="email" value="{{ old('vendor_email') }}"></label>
                        </div>
                        <label>
                            Город поставщика
                            <select name="vendor_city">
                                @foreach (\App\Models\City::names() as $city)
                                    <option value="{{ $city }}" @selected(old('vendor_city', $service->city) === $city)>{{ $city }}</option>
                                @endforeach
                            </select>
                        </label>
                    </div>
                </section>

                <section class="editor-card" data-editor-pane="booking" hidden>
                    <div class="editor-head"><h2>Цена</h2></div>
                    <div class="i18n-grid">
                        <label>
                            Тип цены
                            <select name="service_type" id="service_type">
                                @foreach (\App\Models\Service::TYPES as $value => $label)
                                    <option value="{{ $value }}" @selected(old('service_type', $service->service_type) === $value)>{{ $label }}</option>
                                @endforeach
                            </select>
                        </label>
                        <label>
                            <span id="price-label">Цена, сум</span>
                            <input type="number" name="price" id="price" min="0" value="{{ old('price', $service->price) }}">
                        </label>
                        <label>
                            Способ брони
                            <select name="booking_method">
                                @foreach (\App\Models\Service::BOOKING as $value => $label)
                                    <option value="{{ $value }}" @selected(old('booking_method', $service->booking_method) === $value)>{{ $label }}</option>
                                @endforeach
                            </select>
                        </label>
                    </div>
                    <div class="i18n-grid">
                        <label>Минимум<input type="number" name="min_quantity" min="1" value="{{ old('min_quantity', $service->min_quantity ?? 1) }}"></label>
                        <label>Максимум<input type="number" name="max_quantity" min="1" value="{{ old('max_quantity', $service->max_quantity) }}"></label>
                    </div>
                    <label class="check">
                        <input type="checkbox" name="price_negotiable" id="price_negotiable" value="1" @checked(old('price_negotiable', $service->price_negotiable))>
                        Цена договорная
                    </label>

                    <div class="editor-head" style="margin-top: 1.2rem;">
                        <h2>Календарь</h2>
                    </div>
                    <label class="check">
                        <input type="checkbox" name="requires_date" id="requires_date" value="1" @checked(old('requires_date', $service->requires_date))>
                        Нужна дата события
                    </label>
                    <div id="calendar-fields" @if (! old('requires_date', $service->requires_date)) hidden @endif>
                        <div class="i18n-grid">
                            <label>Бронь заранее, дней<input type="number" name="advance_booking_days" min="0" value="{{ old('advance_booking_days', $service->advance_booking_days ?? 1) }}"></label>
                            <label>С<input type="time" name="available_from" value="{{ old('available_from', $service->available_from) }}"></label>
                            <label>До<input type="time" name="available_to" value="{{ old('available_to', $service->available_to) }}"></label>
                        </div>
                        <p class="form-legend">Дни недели</p>
                        <div class="day-picks">
                            @foreach (\App\Models\Service::DAYS as $index => $day)
                                <label class="day-pick">
                                    <input type="checkbox" name="available_days[]" value="{{ $index }}" @checked(in_array($index, array_map('intval', (array) $days), true))>
                                    {{ $day }}
                                </label>
                            @endforeach
                        </div>
                    </div>
                </section>

                <section class="editor-card" data-editor-pane="contacts" hidden>
                    <div class="editor-head"><h2>Контакты и карта</h2></div>
                    <div class="i18n-grid">
                        <label>Телефон объявления<input name="phone" value="{{ old('phone', $service->phone) }}" placeholder="+998 90 123 45 67"></label>
                        <label>Instagram<input name="social_links[instagram]" value="{{ old('social_links.instagram', data_get($service->social_links, 'instagram', '')) }}" placeholder="@studio или ссылка"></label>
                        <label>Telegram<input name="social_links[telegram]" value="{{ old('social_links.telegram', data_get($service->social_links, 'telegram', '')) }}" placeholder="@username"></label>
                    </div>
                    <div class="i18n-grid">
                        <label>WhatsApp<input name="social_links[whatsapp]" value="{{ old('social_links.whatsapp', data_get($service->social_links, 'whatsapp', '')) }}" placeholder="+998 90 123 45 67"></label>
                        <label>Широта<input name="latitude" value="{{ old('latitude', $service->latitude) }}" placeholder="41.3111"></label>
                        <label>Долгота<input name="longitude" value="{{ old('longitude', $service->longitude) }}" placeholder="69.2797"></label>
                    </div>
                    <p class="muted" style="margin: 0.6rem 0 0; font-size: 0.75rem;">Координаты необязательны — пригодятся для карты залов.</p>
                </section>

                <section class="editor-card" data-editor-pane="seo" hidden>
                    <div class="editor-head">
                        <h2>Поиск и сниппет</h2>
                        <span class="muted">Пустые поля подставляют название и описание карточки. Title до 60 символов, description до 160.</span>
                    </div>
                    <label>
                        Адрес страницы (slug)
                        <input name="slug" id="seo-slug" value="{{ old('slug', $service->slug) }}" placeholder="royal-rose-banquet" autocomplete="off">
                    </label>
                    @if ($service->exists && $service->slug)
                        <div class="seo-urls">
                            @foreach (['ru' => 'Русский', 'uz' => 'O‘zbekcha', 'en' => 'English'] as $code => $label)
                                <a href="{{ $service->siteUrl($code) }}" target="_blank" rel="noopener">{{ $label }} · {{ $service->siteUrl($code) }}</a>
                            @endforeach
                        </div>
                    @endif

                    <div class="editor-head" style="margin-top: 1.15rem;">
                        <h2>Мета-теги</h2>
                        <div class="lang-tabs" data-tabs="seo">
                            @foreach ($langs as $code => $label)
                                <button type="button" data-lang="{{ $code }}" class="{{ $code === 'ru' ? 'on' : '' }}">{{ $label }}</button>
                            @endforeach
                        </div>
                    </div>
                    @foreach ($langs as $code => $label)
                        @php
                            $seoTitle = data_get($seo, "$code.title", '');
                            $seoDescription = data_get($seo, "$code.description", '');
                            $seoKeywords = data_get($seo, "$code.keywords", '');
                            $fallbackTitle = old("title.$code", $service->title[$code] ?? '');
                            $fallbackDescription = old("description.$code", $service->description[$code] ?? '');
                        @endphp
                        <div data-pane="seo" data-lang="{{ $code }}" data-seo-lang="{{ $code }}" @if ($code !== 'ru') hidden @endif>
                            <div class="serp-preview" aria-hidden="true">
                                <p class="serp-url" data-seo-url>{{ rtrim(config('api.web_url'), '/') }}/{{ $code }}/services/<span data-seo-slug>{{ $service->slug ?: 'slug' }}</span></p>
                                <p class="serp-title" data-seo-title>{{ $seoTitle !== '' ? $seoTitle : $fallbackTitle }} - Bayramona.uz</p>
                                <p class="serp-desc" data-seo-desc>{{ $seoDescription !== '' ? $seoDescription : \Illuminate\Support\Str::limit(trim((string) $fallbackDescription), 160) }}</p>
                            </div>
                            <label>
                                Title
                                <input name="seo[{{ $code }}][title]" value="{{ $seoTitle }}" maxlength="80" placeholder="{{ $fallbackTitle }}" data-seo-field="title" data-seo-fallback="{{ $fallbackTitle }}">
                                <small class="field-count"><span data-count>0</span>/60</small>
                            </label>
                            <label>
                                Description
                                <textarea name="seo[{{ $code }}][description]" rows="3" maxlength="180" placeholder="{{ \Illuminate\Support\Str::limit(trim((string) $fallbackDescription), 160) }}" data-seo-field="description" data-seo-fallback="{{ $fallbackDescription }}">{{ $seoDescription }}</textarea>
                                <small class="field-count"><span data-count>0</span>/160</small>
                            </label>
                            <label>
                                Keywords
                                <input name="seo[{{ $code }}][keywords]" value="{{ $seoKeywords }}" maxlength="255" placeholder="свадьба, банкет, Ташкент">
                            </label>
                        </div>
                    @endforeach
                </section>
            </div>

            <aside class="editor-side">
                <section class="editor-card sticky-card">
                    <label>
                        Модерация
                        <select name="moderation_status">
                            @foreach (\App\Models\Service::MODERATION as $value => $label)
                                <option value="{{ $value }}" @selected(old('moderation_status', $service->moderation_status ?: \App\Models\Service::MODERATION_PENDING) === $value)>{{ $label }}</option>
                            @endforeach
                        </select>
                    </label>
                    <label class="check" style="margin-top:0.75rem">
                        <input type="checkbox" name="is_featured" value="1" @checked(old('is_featured', $service->is_featured))>
                        В топ каталога
                    </label>
                    <label style="margin-top:0.55rem">
                        Топ до (необязательно)
                        <input type="datetime-local" name="featured_until" value="{{ old('featured_until', optional($service->featured_until)->format('Y-m-d\\TH:i')) }}">
                    </label>
                    <p class="muted" style="margin: 0.55rem 0 0; font-size: 0.74rem;">Обложка и галерея выходят на сайт только у одобренной услуги. Топ поднимает услугу выше в выдаче.</p>
                    <button class="btn btn-full" type="submit">Сохранить</button>
                    @if ($service->exists)
                        <div class="side-meta">
                            <div><span class="muted">Код</span><b>{{ $service->code }}</b></div>
                            <div><span class="muted">Просмотры</span><b>{{ $service->view_count }}</b></div>
                            <div><span class="muted">Рейтинг</span><b>{{ $service->rating }}</b></div>
                            <div><span class="muted">Фото</span><b>{{ count($service->images ?? []) }}</b></div>
                        </div>
                        @if ($service->coverUrl())
                            <img class="cover-preview" src="{{ $service->coverUrl() }}" alt="" style="margin-top: 0.75rem; width: 100%; max-height: 120px; object-fit: cover; border-radius: 0.8rem;">
                        @endif
                        @if ($service->vendor)
                            <a class="vendor-chip" href="{{ route('admin.vendors.edit', $service->vendor) }}">
                                {{ $service->vendor->name }}
                                <span class="muted">{{ $service->vendor->phone }}</span>
                            </a>
                        @endif
                        <button class="btn btn-line btn-full" type="submit" form="delete-service" onclick="return confirm('Удалить услугу «{{ $service->titleRu() }}»?')">Удалить</button>
                    @endif
                </section>
            </aside>
        </div>
    </form>

    @if ($service->exists)
        <form id="delete-service" method="post" action="{{ route('admin.services.destroy', $service) }}">
            @csrf
            @method('delete')
        </form>
    @endif

    <script>
        const priceLabels = @json(\App\Models\Service::PRICE_LABELS);
        const type = document.getElementById('service_type');
        const priceLabel = document.getElementById('price-label');
        const price = document.getElementById('price');
        const negotiable = document.getElementById('price_negotiable');
        function syncPrice() {
            if (priceLabel && type) priceLabel.textContent = priceLabels[type.value] || 'Цена, сум';
            if (price && negotiable) price.disabled = negotiable.checked;
        }
        type?.addEventListener('change', syncPrice);
        negotiable?.addEventListener('change', syncPrice);
        syncPrice();

        const vendor = document.getElementById('vendor_id');
        const neu = document.getElementById('new-vendor');
        function syncVendor() {
            if (neu) neu.hidden = Boolean(vendor?.value);
        }
        vendor?.addEventListener('change', syncVendor);
        syncVendor();

        const requires = document.getElementById('requires_date');
        const cal = document.getElementById('calendar-fields');
        requires?.addEventListener('change', () => { if (cal) cal.hidden = !requires.checked; });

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

        const tabNav = document.querySelector('[data-editor-tabs]');
        const panes = document.querySelectorAll('[data-editor-pane]');
        const form = document.querySelector('.editor-wrap');
        const allowed = [...(tabNav?.querySelectorAll('[data-tab]') ?? [])].map((btn) => btn.dataset.tab);

        function openTab(id) {
            if (!allowed.includes(id)) id = 'copy';
            tabNav?.querySelectorAll('[data-tab]').forEach((btn) => btn.classList.toggle('on', btn.dataset.tab === id));
            panes.forEach((pane) => { pane.hidden = pane.dataset.editorPane !== id; });
            if (location.hash !== '#' + id) history.replaceState(null, '', '#' + id);
        }

        tabNav?.querySelectorAll('[data-tab]').forEach((btn) => {
            btn.addEventListener('click', () => openTab(btn.dataset.tab));
        });

        openTab(form?.dataset.errorTab || location.hash.replace('#', '') || 'copy');

        function clipSeo(text, max) {
            const clean = String(text || '').replace(/\s+/g, ' ').trim();
            if (clean.length <= max) return clean;
            return `${clean.slice(0, max - 1).trimEnd()}…`;
        }
        function syncSeoPreview(root) {
            const titleInput = root.querySelector('[data-seo-field="title"]');
            const descInput = root.querySelector('[data-seo-field="description"]');
            const title = (titleInput?.value || titleInput?.dataset.seoFallback || '').trim();
            const desc = (descInput?.value || descInput?.dataset.seoFallback || '').trim();
            const titleEl = root.querySelector('[data-seo-title]');
            const descEl = root.querySelector('[data-seo-desc]');
            if (titleEl) titleEl.textContent = `${title || 'Название'} - Bayramona.uz`;
            if (descEl) descEl.textContent = clipSeo(desc, 160);
            root.querySelectorAll('[data-count]').forEach((el) => {
                const field = el.closest('label')?.querySelector('[data-seo-field]');
                if (field) el.textContent = String(field.value.length);
            });
        }
        document.querySelectorAll('[data-seo-lang]').forEach((root) => {
            syncSeoPreview(root);
            root.addEventListener('input', () => syncSeoPreview(root));
        });
        const slugInput = document.getElementById('seo-slug');
        slugInput?.addEventListener('input', () => {
            document.querySelectorAll('[data-seo-slug]').forEach((el) => {
                el.textContent = slugInput.value.trim() || 'slug';
            });
        });

        const csrf = document.querySelector('.editor-wrap input[name="_token"]')?.value || '';
        const editorForm = document.querySelector('.editor-wrap');

        async function parseError(response) {
            try {
                const data = await response.json();
                const first = data?.errors && Object.values(data.errors)[0];
                if (Array.isArray(first) && first[0]) return first[0];
                if (data?.message && data.message !== 'The given data was invalid.') return data.message;
            } catch (_) {}
            return 'Не удалось выполнить запрос.';
        }

        function mediaCount(root) {
            return root.querySelectorAll('[data-existing] [data-item]').length
                + root.querySelectorAll('[data-pending] [data-item]').length;
        }

        function hasPendingUploads() {
            return Boolean(document.querySelector('[data-gallery] .is-uploading, [data-gallery] .is-busy'));
        }

        editorForm?.addEventListener('submit', (event) => {
            if (hasPendingUploads()) {
                event.preventDefault();
                alert('Дождитесь окончания загрузки или удаления файлов, затем сохраните.');
            }
        });

        function buildItem({ kind, path, url }) {
            const figure = document.createElement('figure');
            figure.className = 'gallery-item';
            figure.dataset.item = '';

            const media = document.createElement(kind === 'videos' ? 'video' : 'img');
            if (kind === 'videos') media.muted = true;
            else media.alt = '';
            media.src = url;
            figure.append(media);

            const keep = document.createElement('input');
            keep.type = 'hidden';
            keep.name = kind === 'videos' ? 'keep_videos[]' : 'keep_images[]';
            keep.value = path;
            figure.append(keep);

            const actions = document.createElement('div');
            actions.className = 'gallery-actions';
            if (kind === 'images') {
                const cover = document.createElement('button');
                cover.type = 'button';
                cover.dataset.cover = '';
                cover.textContent = 'Обложка';
                actions.append(cover);
            }
            const remove = document.createElement('button');
            remove.type = 'button';
            remove.className = 'danger';
            remove.dataset.remove = '';
            remove.textContent = 'Убрать';
            actions.append(remove);
            figure.append(actions);
            return figure;
        }

        function buildPending({ kind, previewUrl }) {
            const figure = document.createElement('figure');
            figure.className = 'gallery-item is-uploading';
            figure.dataset.item = '';
            const media = document.createElement(kind === 'videos' ? 'video' : 'img');
            if (kind === 'videos') media.muted = true;
            else media.alt = '';
            media.src = previewUrl;
            figure.append(media);
            const tag = document.createElement('span');
            tag.className = 'new-tag';
            tag.textContent = 'загрузка…';
            figure.append(tag);
            return figure;
        }

        async function persistImageOrder(root) {
            const reorderUrl = root.dataset.reorderUrl || '';
            if (!reorderUrl) return;
            const paths = [...root.querySelectorAll('[data-existing] [data-item] input[type="hidden"]')]
                .map((input) => input.value)
                .filter(Boolean);
            const response = await fetch(reorderUrl, {
                method: 'PUT',
                headers: {
                    'Accept': 'application/json',
                    'Content-Type': 'application/json',
                    'X-CSRF-TOKEN': csrf,
                    'X-Requested-With': 'XMLHttpRequest',
                },
                body: JSON.stringify({ paths }),
            });
            if (!response.ok) throw new Error(await parseError(response));
        }

        document.querySelectorAll('[data-gallery]').forEach((root) => {
            const kind = root.dataset.kind || 'images';
            const max = Number(root.dataset.max || 8);
            const uploadUrl = root.dataset.uploadUrl || '';
            const deleteUrl = root.dataset.deleteUrl || '';
            const existing = root.querySelector('[data-existing]');
            const pending = root.querySelector('[data-pending]');
            const input = root.querySelector('input[type="file"]');
            let queue = Promise.resolve();

            root.addEventListener('click', async (event) => {
                const item = event.target.closest('[data-item]');
                if (!item) return;

                if (event.target.closest('[data-remove]')) {
                    if (item.classList.contains('is-uploading') || item.classList.contains('is-busy')) return;
                    const path = item.querySelector('input[type="hidden"]')?.value;
                    if (!path || !deleteUrl) {
                        item.remove();
                        if (root.hasAttribute('data-gallery-images')) syncCoverFocus();
                        return;
                    }
                    item.classList.add('is-busy');
                    try {
                        const response = await fetch(deleteUrl, {
                            method: 'DELETE',
                            headers: {
                                'Accept': 'application/json',
                                'Content-Type': 'application/json',
                                'X-CSRF-TOKEN': csrf,
                                'X-Requested-With': 'XMLHttpRequest',
                            },
                            body: JSON.stringify({ path }),
                        });
                        if (!response.ok) throw new Error(await parseError(response));
                        item.remove();
                        if (root.hasAttribute('data-gallery-images')) syncCoverFocus();
                    } catch (error) {
                        item.classList.remove('is-busy');
                        alert(error.message || 'Не удалось удалить файл.');
                    }
                    return;
                }

                if (event.target.closest('[data-cover]')) {
                    existing?.prepend(item);
                    if (root.hasAttribute('data-gallery-images')) syncCoverFocus();
                    try {
                        await persistImageOrder(root);
                    } catch (error) {
                        alert(error.message || 'Не удалось сохранить обложку.');
                    }
                }
            });

            input?.addEventListener('change', () => {
                if (!uploadUrl || !existing || !pending) {
                    alert('Сначала сохраните услугу, затем загружайте файлы.');
                    input.value = '';
                    return;
                }

                const files = [...(input.files || [])];
                input.value = '';
                if (!files.length) return;

                files.forEach((file) => {
                    queue = queue.then(async () => {
                        if (mediaCount(root) >= max) {
                            alert(kind === 'videos'
                                ? `Можно загрузить не больше ${max} видео.`
                                : `Можно загрузить не больше ${max} фото.`);
                            return;
                        }

                        const previewUrl = URL.createObjectURL(file);
                        const card = buildPending({ kind, previewUrl });
                        pending.append(card);
                        if (root.hasAttribute('data-gallery-images')) syncCoverFocus();

                        const body = new FormData();
                        body.append('file', file);
                        body.append('_token', csrf);

                        try {
                            const response = await fetch(uploadUrl, {
                                method: 'POST',
                                headers: {
                                    'Accept': 'application/json',
                                    'X-CSRF-TOKEN': csrf,
                                    'X-Requested-With': 'XMLHttpRequest',
                                },
                                body,
                            });
                            if (!response.ok) throw new Error(await parseError(response));
                            const data = await response.json();
                            const done = buildItem({ kind, path: data.path, url: data.url || previewUrl });
                            card.remove();
                            existing.append(done);
                            URL.revokeObjectURL(previewUrl);
                            if (root.hasAttribute('data-gallery-images')) syncCoverFocus();
                        } catch (error) {
                            card.classList.remove('is-uploading');
                            card.classList.add('is-failed');
                            const tag = card.querySelector('.new-tag');
                            if (tag) tag.textContent = 'ошибка';
                            setTimeout(() => {
                                card.remove();
                                URL.revokeObjectURL(previewUrl);
                                if (root.hasAttribute('data-gallery-images')) syncCoverFocus();
                            }, 1600);
                            alert(error.message || 'Не удалось загрузить файл.');
                        }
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

        function coverSource() {
            const imagesRoot = document.querySelector('[data-gallery-images]');
            if (!imagesRoot) return '';
            const existing = imagesRoot.querySelector('[data-existing] [data-item] img');
            if (existing?.getAttribute('src')) return existing.getAttribute('src');
            const fresh = imagesRoot.querySelector('[data-pending] [data-item] img');
            return fresh?.getAttribute('src') || '';
        }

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

        function syncCoverFocus() {
            if (!focusRoot || !focusImage) return;
            const src = coverSource();
            if (!src) {
                focusRoot.hidden = true;
                focusImage.removeAttribute('src');
                return;
            }
            focusRoot.hidden = false;
            if (focusImage.getAttribute('src') !== src) {
                focusImage.setAttribute('src', src);
                applyFocus(50, 50);
            } else {
                applyFocus(focusX?.value || 50, focusY?.value || 50);
            }
        }

        focusStage?.addEventListener('click', (event) => {
            const rect = focusStage.getBoundingClientRect();
            if (!rect.width || !rect.height) return;
            const x = ((event.clientX - rect.left) / rect.width) * 100;
            const y = ((event.clientY - rect.top) / rect.height) * 100;
            applyFocus(x, y);
        });

        focusRoot?.querySelector('[data-focus-reset]')?.addEventListener('click', () => applyFocus(50, 50));
        syncCoverFocus();
    </script>
@endsection
