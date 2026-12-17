@extends('admin.layout')

@section('title', 'Пакеты конструктора')

@section('content')
    @php
        $source = request('source');
    @endphp

    <div class="stats" style="margin-bottom: 0.85rem;">
        <a class="stat {{ $source === null || $source === '' ? 'is-active' : '' }}" href="{{ route('admin.packages.index') }}">
            <span class="muted">Все пакеты</span><b>{{ $stats['total'] }}</b>
        </a>
        <a class="stat {{ $source === 'constructor' ? 'is-active' : '' }}" href="{{ route('admin.packages.index', ['source' => 'constructor']) }}">
            <span class="muted">С услугами</span><b>{{ $stats['constructor'] }}</b>
        </a>
        <a class="stat {{ $source === 'help' ? 'is-active' : '' }}" href="{{ route('admin.packages.index', ['source' => 'help']) }}">
            <span class="muted">Подбор</span><b>{{ $stats['help'] }}</b>
        </a>
        <a class="stat" href="{{ route('admin.orders.index', ['status' => 'pending', 'source' => 'constructor']) }}">
            <span class="muted">Без ответа</span><b>{{ $stats['pending'] }}</b>
        </a>
    </div>

    @if ($attention->isNotEmpty() && ! request()->filled('q'))
        <div class="editor-card" style="margin-bottom: 0.85rem;">
            <div class="editor-head">
                <h2>Нужно внимание</h2>
                <span class="muted">Пакеты, где есть заявки без ответа поставщика.</span>
            </div>
            <div class="package-attention">
                @foreach ($attention as $item)
                    @php
                        $head = $item['head'];
                        $pending = $item['pending'];
                    @endphp
                    <article class="package-card {{ $head->isHelpRequest() ? 'is-help' : 'is-constructor' }}">
                        <div class="package-card-top">
                            <b class="mono">{{ $item['code'] }}</b>
                            <span class="badge {{ $head->isHelpRequest() ? 'badge-help' : 'badge-constructor' }}">{{ $head->sourceLabel() }}</span>
                        </div>
                        <p class="package-card-client">{{ $head->client_name }} · {{ $head->client_phone }}</p>
                        <p class="muted package-card-meta">
                            {{ $head->event_date?->format('d.m.Y') }}
                            · {{ $pending }} без ответа
                            · {{ $item['orders']->count() }} заявок
                        </p>
                        <div class="moderation-actions">
                            <a class="btn" href="{{ route('admin.packages.show', $item['code']) }}">Открыть пакет</a>
                        </div>
                    </article>
                @endforeach
            </div>
        </div>
    @endif

    <div class="panel">
        <form class="toolbar" method="get" action="{{ route('admin.packages.index') }}">
            <label class="search-wrap">
                <x-icon name="search" />
                <input type="search" name="q" value="{{ request('q') }}" placeholder="PK-…, имя или телефон">
            </label>
            <select name="source">
                <option value="">Все типы</option>
                <option value="constructor" @selected($source === 'constructor')>Конструктор</option>
                <option value="help" @selected($source === 'help')>Подбор пакета</option>
            </select>
            <button class="btn" type="submit">Найти</button>
            @if (request()->hasAny(['q', 'source']))
                <a class="btn btn-line" href="{{ route('admin.packages.index') }}">Сбросить</a>
            @endif
        </form>

        <table>
            <thead>
                <tr>
                    <th>Пакет</th>
                    <th>Клиент</th>
                    <th>Событие</th>
                    <th>Тип</th>
                    <th>Заявки</th>
                    <th>Сумма</th>
                    <th></th>
                </tr>
            </thead>
            <tbody>
                @forelse ($packages as $package)
                    @php
                        /** @var \App\Models\Order $head */
                        $head = $package['head'];
                        $items = $package['orders'];
                        $pendingCount = $items->where('status', \App\Models\Order::STATUS_PENDING)->count();
                    @endphp
                    <tr class="package-row {{ $head->isHelpRequest() ? 'is-help' : '' }}">
                        <td>
                            <a href="{{ route('admin.packages.show', $package['code']) }}" class="package-code">{{ $package['code'] }}</a>
                            <div class="muted" style="font-size: 0.74rem; margin-top: 0.15rem;">{{ $head->created_at?->format('d.m.Y H:i') }}</div>
                        </td>
                        <td>
                            <div class="user-cell">
                                <span class="avatar">{{ mb_strtoupper(mb_substr($head->client_name, 0, 1)) }}</span>
                                <div>
                                    <b>{{ $head->client_name }}</b>
                                    <div class="muted" style="font-size: 0.74rem; font-weight: 500;">{{ $head->client_phone }}</div>
                                </div>
                            </div>
                        </td>
                        <td>
                            <b>{{ $head->event_date?->format('d.m.Y') }}</b>
                            @if ($head->guest_count)
                                <div class="muted" style="font-size: 0.74rem;">{{ $head->guest_count }} гостей</div>
                            @endif
                        </td>
                        <td>
                            <span class="badge {{ $head->isHelpRequest() ? 'badge-help' : 'badge-constructor' }}">{{ $head->sourceLabel() }}</span>
                        </td>
                        <td>
                            <span class="mono">{{ $items->count() }}</span>
                            @if ($pendingCount > 0)
                                <div class="muted" style="font-size: 0.74rem;">{{ $pendingCount }} без ответа</div>
                            @endif
                        </td>
                        <td class="mono">{{ number_format((int) $items->sum('total_amount'), 0, ',', ' ') }}</td>
                        <td class="cell-actions">
                            <div class="row-actions">
                                <a class="btn btn-line" href="{{ route('admin.packages.show', $package['code']) }}">Открыть</a>
                            </div>
                        </td>
                    </tr>
                @empty
                    <tr>
                        <td colspan="7">
                            <div class="empty-state">
                                <p class="empty-state-title">Пакетов пока нет</p>
                                <p class="muted">Когда клиент соберёт пакет в конструкторе, он появится здесь.</p>
                            </div>
                        </td>
                    </tr>
                @endforelse
            </tbody>
        </table>
    </div>
@endsection
