@extends('admin.layout')

@section('title', 'Типы торжеств')

@section('actions')
    <a class="btn" href="{{ route('admin.event-types.create') }}">
        <x-icon name="plus" />
        Добавить
    </a>
@endsection

@section('content')
    <p class="muted" style="margin: 0 0 1rem;">Эти типы показываются в конструкторе праздника и на главной. Пункт «Другое» всегда есть на сайте.</p>
    <div class="panel">
        <table>
            <thead>
            <tr>
                <th>Тип</th>
                <th>Переводы</th>
                <th>Иконка</th>
                <th>Порядок</th>
                <th>Статус</th>
                <th></th>
            </tr>
            </thead>
            <tbody>
            @forelse ($eventTypes as $eventType)
                <tr>
                    <td>
                        <b>{{ $eventType->nameRu() }}</b>
                        <div class="muted" style="font-size: 0.74rem;">{{ $eventType->slug }}</div>
                    </td>
                    <td class="muted" style="font-size: 0.78rem;">
                        UZ {{ $eventType->name['uz'] ?? '—' }}
                        · EN {{ $eventType->name['en'] ?? '—' }}
                    </td>
                    <td class="mono">{{ $eventType->icon ?: 'Sparkles' }}</td>
                    <td class="mono">{{ $eventType->sort_order }}</td>
                    <td>
                        <form method="post" action="{{ route('admin.event-types.toggle', $eventType) }}">
                            @csrf
                            @method('patch')
                            <button type="submit" class="pill {{ $eventType->is_active ? 'pill-on' : 'pill-off' }}">
                                <span class="dot"></span>
                                {{ $eventType->is_active ? 'На сайте' : 'Скрыт' }}
                            </button>
                        </form>
                    </td>
                    <td>
                        <div class="row-actions">
                            <a href="{{ route('admin.event-types.edit', $eventType) }}" title="Изменить"><x-icon name="pencil" /></a>
                            <form method="post" action="{{ route('admin.event-types.destroy', $eventType) }}" onsubmit="return confirm('Удалить «{{ $eventType->nameRu() }}»?')">
                                @csrf
                                @method('delete')
                                <button type="submit" title="Удалить"><x-icon name="trash" /></button>
                            </form>
                        </div>
                    </td>
                </tr>
            @empty
                <tr><td colspan="6" class="muted">Типов пока нет</td></tr>
            @endforelse
            </tbody>
        </table>
        <x-pager :paginator="$eventTypes" />
    </div>
@endsection
