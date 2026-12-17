@extends('admin.layout')

@section('title', 'Города')

@section('actions')
    <a class="btn" href="{{ route('admin.cities.create') }}">
        <x-icon name="plus" />
        Добавить
    </a>
@endsection

@section('content')
    <p class="muted" style="margin: 0 0 1rem;">Этот список стоит в каталоге, конструкторе и формах услуг. Русское название сохраняется у услуги и поставщика.</p>
    <div class="panel">
        <table>
            <thead>
            <tr>
                <th>Город</th>
                <th>Переводы</th>
                <th>Порядок</th>
                <th>Используется</th>
                <th>Статус</th>
                <th></th>
            </tr>
            </thead>
            <tbody>
            @forelse ($cities as $city)
                <tr>
                    <td>
                        <b>{{ $city->nameRu() }}</b>
                        <div class="muted" style="font-size: 0.74rem;">{{ $city->slug }}</div>
                    </td>
                    <td class="muted" style="font-size: 0.78rem;">
                        UZ {{ $city->name['uz'] ?? '—' }}
                        · EN {{ $city->name['en'] ?? '—' }}
                    </td>
                    <td class="mono">{{ $city->sort_order }}</td>
                    <td class="mono">{{ (int) ($serviceCounts[$city->nameRu()] ?? 0) + (int) ($vendorCounts[$city->nameRu()] ?? 0) }}</td>
                    <td>
                        <form method="post" action="{{ route('admin.cities.toggle', $city) }}">
                            @csrf
                            @method('patch')
                            <button type="submit" class="pill {{ $city->is_active ? 'pill-on' : 'pill-off' }}">
                                <span class="dot"></span>
                                {{ $city->is_active ? 'На сайте' : 'Скрыт' }}
                            </button>
                        </form>
                    </td>
                    <td>
                        <div class="row-actions">
                            <a href="{{ route('admin.cities.edit', $city) }}" title="Изменить"><x-icon name="pencil" /></a>
                            <form method="post" action="{{ route('admin.cities.destroy', $city) }}" onsubmit="return confirm('Удалить «{{ $city->nameRu() }}»?')">
                                @csrf
                                @method('delete')
                                <button type="submit" title="Удалить"><x-icon name="trash" /></button>
                            </form>
                        </div>
                    </td>
                </tr>
            @empty
                <tr><td colspan="6" class="muted">Городов пока нет</td></tr>
            @endforelse
            </tbody>
        </table>
        <x-pager :paginator="$cities" />
    </div>
@endsection
