@extends('admin.layout')

@section('title', 'Услуги')

@section('actions')
    <a class="btn" href="{{ route('admin.services.create') }}">
        <x-icon name="plus" />
        Добавить
    </a>
@endsection

@section('content')
    <div class="stats" style="margin-bottom: 0.85rem;">
        <a class="stat" href="{{ route('admin.services.index') }}"><span class="muted">Всего</span><b>{{ $stats['total'] }}</b></a>
        <a class="stat" href="{{ route('admin.services.index', ['status' => 'pending']) }}"><span class="muted">На модерации</span><b>{{ $stats['pending'] }}</b></a>
        <a class="stat" href="{{ route('admin.services.index', ['status' => 'approved']) }}"><span class="muted">На сайте</span><b>{{ $stats['approved'] }}</b></a>
        <a class="stat" href="{{ route('admin.services.index', ['status' => 'rejected']) }}"><span class="muted">Отклонены</span><b>{{ $stats['rejected'] }}</b></a>
    </div>

    @if ($pending->isNotEmpty() && request('status') !== 'pending')
        <div class="editor-card" style="margin-bottom: 0.85rem;">
            <div class="editor-head">
                <h2>Очередь модерации</h2>
                <span class="muted">Обложка и фото выйдут на /ru/services только после одобрения.</span>
            </div>
            <div class="moderation-grid">
                @foreach ($pending as $service)
                    <article class="moderation-card">
                        @if ($service->coverUrl())
                            <img src="{{ $service->coverUrl() }}" alt="">
                        @else
                            <div class="moderation-empty">Нет обложки</div>
                        @endif
                        <div class="moderation-body">
                            <b>{{ $service->titleRu() }}</b>
                            <span class="muted">{{ $service->vendor?->name }} · {{ count($service->images ?? []) }} фото</span>
                            <div class="moderation-actions">
                                <form method="post" action="{{ route('admin.services.moderate', $service) }}">
                                    @csrf
                                    @method('patch')
                                    <input type="hidden" name="moderation_status" value="approved">
                                    <button class="btn" type="submit">Одобрить</button>
                                </form>
                                <a class="btn btn-line" href="{{ route('admin.services.edit', $service) }}#media">Смотреть</a>
                            </div>
                        </div>
                    </article>
                @endforeach
            </div>
        </div>
    @endif

    <div class="panel">
        <form class="toolbar" method="get">
            <label class="search-wrap">
                <x-icon name="search" />
                <input type="search" name="q" value="{{ request('q') }}" placeholder="Название, поставщик, slug">
            </label>
            <select name="category">
                <option value="">Все категории</option>
                @foreach ($categories as $category)
                    <option value="{{ $category->slug }}" @selected(request('category') === $category->slug)>{{ $category->nameRu() }}</option>
                @endforeach
            </select>
            <select name="vendor_id" data-search-select data-search-placeholder="Найти поставщика">
                <option value="">Все поставщики</option>
                @foreach ($vendors as $vendor)
                    <option value="{{ $vendor->id }}" @selected((string) request('vendor_id') === (string) $vendor->id)>{{ $vendor->name }}</option>
                @endforeach
            </select>
            <select name="status">
                <option value="">Все</option>
                <option value="pending" @selected(request('status') === 'pending')>На модерации</option>
                <option value="approved" @selected(request('status') === 'approved')>На сайте</option>
                <option value="rejected" @selected(request('status') === 'rejected')>Отклонены</option>
            </select>
            <button class="btn" type="submit">Найти</button>
        </form>

        <table>
            <thead>
            <tr>
                <th>Услуга</th>
                <th>Категория</th>
                <th>Цена</th>
                <th>Город</th>
                <th>Модерация</th>
                <th></th>
            </tr>
            </thead>
            <tbody>
            @forelse ($services as $service)
                <tr>
                    <td>
                        <div class="user-cell">
                            @if ($service->coverUrl())
                                <img class="thumb" src="{{ $service->coverUrl() }}" alt="">
                            @else
                                <span class="cat-icon">•</span>
                            @endif
                            <div>
                                <b>{{ $service->titleRu() }}</b>
                                @if ($service->isFeaturedLive())
                                    <span class="pill pill-on" style="margin-left:0.35rem;font-size:0.68rem;padding:0.1rem 0.4rem;">Топ</span>
                                @endif
                                <div class="muted" style="font-size: 0.74rem;">{{ $service->vendor?->name }} · {{ count($service->images ?? []) }} фото</div>
                            </div>
                        </div>
                    </td>
                    <td>{{ $service->category?->nameRu() }}</td>
                    <td class="mono">
                        @if ($service->price_negotiable)
                            договорная
                        @else
                            {{ number_format($service->price, 0, '.', ' ') }}
                        @endif
                    </td>
                    <td>{{ $service->city }}</td>
                    <td>
                        <form method="post" action="{{ route('admin.services.toggle', $service) }}">
                            @csrf
                            @method('patch')
                            <button type="submit" class="pill {{ $service->isApproved() ? 'pill-on' : ($service->isPending() ? 'pill-wait' : 'pill-off') }}">
                                <span class="dot"></span>
                                {{ $service->moderationLabel() }}
                            </button>
                        </form>
                    </td>
                    <td>
                        <div class="row-actions">
                            <a href="{{ route('admin.services.edit', $service) }}" title="Изменить"><x-icon name="pencil" /></a>
                            <form method="post" action="{{ route('admin.services.destroy', $service) }}" onsubmit="return confirm('Удалить «{{ $service->titleRu() }}»?')">
                                @csrf
                                @method('delete')
                                <button type="submit" title="Удалить"><x-icon name="trash" /></button>
                            </form>
                        </div>
                    </td>
                </tr>
            @empty
                <tr><td colspan="6" class="muted">Услуг пока нет</td></tr>
            @endforelse
            </tbody>
        </table>
        <x-pager :paginator="$services" />
    </div>
@endsection
