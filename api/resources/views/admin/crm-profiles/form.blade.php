@extends('admin.layout')

@section('title', $profile->nameRu())

@section('actions')
    <a class="btn btn-line" href="{{ route('admin.crm-profiles.index') }}">К списку</a>
@endsection

@php
    $stageRows = old('stages', $profile->stageList());
    $stageRows = array_values(array_pad(is_array($stageRows) ? $stageRows : [], max(count($stageRows ?? []) + 2, 6), []));
    $fieldRows = old('fields', collect($profile->fieldList())->map(function ($f) {
        $f['options'] = collect($f['options'] ?? [])->map(fn ($o) => implode(' | ', [$o['value'], $o['label']['ru'] ?? '', $o['label']['uz'] ?? '', $o['label']['en'] ?? '']))->join("\n");
        return $f;
    })->all());
    $fieldRows = array_values(array_pad(is_array($fieldRows) ? $fieldRows : [], max(count($fieldRows ?? []) + 2, 5), []));
    $assigned = old('categories', $categories->where('crm_profile_code', $profile->code)->pluck('code')->all());
@endphp

@section('content')
    <form class="form-card form-wide" method="post" action="{{ route('admin.crm-profiles.update', $profile) }}">
        @csrf
        @method('put')

        <p class="muted" style="margin: 0 0 1rem;">Код профиля: <span class="mono">{{ $profile->code }}</span>.</p>

        <p class="form-legend">Название профиля (для админки)</p>
        <div class="i18n-grid">
            <label>Русский <input name="name[ru]" value="{{ old('name.ru', $profile->name['ru'] ?? '') }}" required></label>
            <label>O‘zbekcha <input name="name[uz]" value="{{ old('name.uz', $profile->name['uz'] ?? '') }}" required></label>
            <label>English <input name="name[en]" value="{{ old('name.en', $profile->name['en'] ?? '') }}" required></label>
        </div>

        <p class="form-legend">Как называется заказ в кабинете поставщика</p>
        <div class="i18n-grid">
            <label>Русский <input name="noun[ru]" value="{{ old('noun.ru', $profile->noun['ru'] ?? '') }}" placeholder="Съёмка" required></label>
            <label>O‘zbekcha <input name="noun[uz]" value="{{ old('noun.uz', $profile->noun['uz'] ?? '') }}" required></label>
            <label>English <input name="noun[en]" value="{{ old('noun.en', $profile->noun['en'] ?? '') }}" required></label>
        </div>

        <p class="form-legend">Календарь</p>
        <div class="i18n-grid">
            <label>
                Режим
                <select name="calendar_mode">
                    @foreach ($calendarModes as $mode => $label)
                        <option value="{{ $mode }}" @selected(old('calendar_mode', $profile->calendar_mode) === $mode)>{{ $label }}</option>
                    @endforeach
                </select>
            </label>
            <label>
                Броней в день (для режима «ограниченное число»)
                <input type="number" name="capacity_per_day" min="1" max="200" value="{{ old('capacity_per_day', $profile->capacity_per_day) }}">
            </label>
            <label>
                Порядок
                <input type="number" name="sort_order" min="0" value="{{ old('sort_order', $profile->sort_order) }}">
            </label>
        </div>

        <p class="form-legend">Встроенные поля заявки</p>
        <div class="i18n-grid">
            @foreach ($coreFields as $key => $label)
                <label class="check">
                    <input type="checkbox" name="core_fields[]" value="{{ $key }}" @checked(in_array($key, old('core_fields', $profile->core_fields ?? []), true))>
                    {{ $label }}
                </label>
            @endforeach
        </div>

        <p class="form-legend">Воронка: этапы по порядку</p>
        <p class="muted" style="font-size: 0.78rem; margin: 0 0 0.5rem;">Каждый этап привязан к внутреннему статусу, по нему считаются календарь и финансы. Для каждого статуса нужен хотя бы один этап. Пустые строки не сохраняются.</p>
        <table style="margin-bottom: 1rem;">
            <thead><tr><th>Код</th><th>Статус</th><th>Русский</th><th>O‘zbekcha</th><th>English</th></tr></thead>
            <tbody>
            @foreach ($stageRows as $i => $row)
                <tr>
                    <td><input class="mono" name="stages[{{ $i }}][code]" value="{{ $row['code'] ?? '' }}" placeholder="deposit" style="min-width: 7rem;"></td>
                    <td>
                        <select name="stages[{{ $i }}][status]" style="min-width: 9rem;">
                            <option value="">—</option>
                            @foreach ($statuses as $status => $label)
                                <option value="{{ $status }}" @selected(($row['status'] ?? '') === $status)>{{ $label }}</option>
                            @endforeach
                        </select>
                    </td>
                    <td><input name="stages[{{ $i }}][name][ru]" value="{{ $row['name']['ru'] ?? '' }}" style="min-width: 8rem;"></td>
                    <td><input name="stages[{{ $i }}][name][uz]" value="{{ $row['name']['uz'] ?? '' }}" style="min-width: 8rem;"></td>
                    <td><input name="stages[{{ $i }}][name][en]" value="{{ $row['name']['en'] ?? '' }}" style="min-width: 8rem;"></td>
                </tr>
            @endforeach
            </tbody>
        </table>

        <p class="form-legend">Дополнительные поля заявки</p>
        <p class="muted" style="font-size: 0.78rem; margin: 0 0 0.5rem;">Для типа «Выбор из списка» варианты задаются по одному в строке: <span class="mono">значение | Русский | O‘zbekcha | English</span>.</p>
        <table style="margin-bottom: 1rem;">
            <thead><tr><th>Ключ</th><th>Тип</th><th>Русский</th><th>O‘zbekcha</th><th>English</th><th>Обяз.</th><th>Варианты</th></tr></thead>
            <tbody>
            @foreach ($fieldRows as $i => $row)
                <tr>
                    <td><input class="mono" name="fields[{{ $i }}][key]" value="{{ $row['key'] ?? '' }}" placeholder="location" style="min-width: 7rem;"></td>
                    <td>
                        <select name="fields[{{ $i }}][type]" style="min-width: 9rem;">
                            <option value="">—</option>
                            @foreach ($fieldTypes as $type => $label)
                                <option value="{{ $type }}" @selected(($row['type'] ?? '') === $type)>{{ $label }}</option>
                            @endforeach
                        </select>
                    </td>
                    <td><input name="fields[{{ $i }}][label][ru]" value="{{ $row['label']['ru'] ?? '' }}" style="min-width: 8rem;"></td>
                    <td><input name="fields[{{ $i }}][label][uz]" value="{{ $row['label']['uz'] ?? '' }}" style="min-width: 8rem;"></td>
                    <td><input name="fields[{{ $i }}][label][en]" value="{{ $row['label']['en'] ?? '' }}" style="min-width: 8rem;"></td>
                    <td><input type="checkbox" name="fields[{{ $i }}][required]" value="1" @checked(! empty($row['required']))></td>
                    <td><textarea name="fields[{{ $i }}][options]" rows="2" style="min-width: 12rem;">{{ $row['options'] ?? '' }}</textarea></td>
                </tr>
            @endforeach
            </tbody>
        </table>

        <p class="form-legend">Категории услуг с этим профилем</p>
        <div class="i18n-grid">
            @foreach ($categories as $category)
                <label class="check">
                    <input type="checkbox" name="categories[]" value="{{ $category->code }}" @checked(in_array($category->code, $assigned, true))>
                    {{ $category->nameRu() }}
                    @if ($category->crm_profile_code && $category->crm_profile_code !== $profile->code)
                        <span class="muted" style="font-size: 0.72rem;">(сейчас: {{ $category->crm_profile_code }})</span>
                    @endif
                </label>
            @endforeach
        </div>

        <label class="check" style="margin-top: 1rem;">
            <input type="checkbox" name="is_active" value="1" @checked(old('is_active', $profile->is_active))>
            Профиль включён
        </label>

        @if ($errors->any())
            <p class="error">{{ $errors->first() }}</p>
        @endif

        <button class="btn btn-full" type="submit">Сохранить</button>
    </form>
@endsection
