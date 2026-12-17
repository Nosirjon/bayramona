@extends('admin.layout')

@section('title', 'Поставщики')

@section('actions')
    <a class="btn" href="{{ route('admin.vendors.create') }}">
        <x-icon name="plus" />
        Добавить
    </a>
@endsection

@section('content')
    <div class="panel">
        <form class="toolbar" method="get">
            <label class="search-wrap">
                <x-icon name="search" />
                <input type="search" name="q" value="{{ request('q') }}" placeholder="Имя, телефон, город">
            </label>
            <select name="status">
                <option value="">Все</option>
                <option value="on" @selected(request('status') === 'on')>На сайте</option>
                <option value="off" @selected(request('status') === 'off')>Скрыты</option>
            </select>
            <button class="btn" type="submit">Найти</button>
        </form>
        <table>
            <thead>
            <tr>
                <th>Поставщик</th>
                <th>Город</th>
                <th>Услуги</th>
                <th>Статус</th>
                <th></th>
            </tr>
            </thead>
            <tbody>
            @forelse ($vendors as $vendor)
                <tr>
                    <td>
                        <div class="user-cell">
                            @if ($vendor->cover_image)
                                <img class="thumb" src="{{ \App\Support\Media::url($vendor->cover_image) }}" alt="">
                            @else
                                <span class="avatar">{{ mb_substr($vendor->name, 0, 1) }}</span>
                            @endif
                            <div>
                                <b>{{ $vendor->name }}</b>
                                <div class="muted" style="font-size: 0.74rem;">{{ $vendor->phone ?: $vendor->email }}</div>
                            </div>
                        </div>
                    </td>
                    <td>{{ $vendor->city }}</td>
                    <td class="mono">{{ $vendor->services_count }}</td>
                    <td>
                        <form method="post" action="{{ route('admin.vendors.toggle', $vendor) }}">
                            @csrf
                            @method('patch')
                            <button type="submit" class="pill {{ $vendor->is_active ? 'pill-on' : 'pill-off' }}">
                                <span class="dot"></span>
                                {{ $vendor->is_active ? 'На сайте' : 'Скрыт' }}
                            </button>
                        </form>
                    </td>
                    <td>
                        <div class="row-actions">
                            <a href="{{ route('admin.vendors.edit', $vendor) }}" title="Изменить"><x-icon name="pencil" /></a>
                            <form method="post" action="{{ route('admin.vendors.destroy', $vendor) }}" onsubmit="return confirm('Удалить «{{ $vendor->name }}»?')">
                                @csrf
                                @method('delete')
                                <button type="submit" title="Удалить"><x-icon name="trash" /></button>
                            </form>
                        </div>
                    </td>
                </tr>
            @empty
                <tr><td colspan="5" class="muted">Поставщиков пока нет</td></tr>
            @endforelse
            </tbody>
        </table>
        <x-pager :paginator="$vendors" />
    </div>
@endsection
