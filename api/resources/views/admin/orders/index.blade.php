@extends('admin.layout')

@section('title', 'Заказы')

@section('content')
    <div class="stats" style="margin-bottom: 0.85rem;">
        <a class="stat" href="{{ route('admin.orders.index') }}"><span class="muted">Всего</span><b>{{ $stats['total'] }}</b></a>
        <a class="stat" href="{{ route('admin.orders.index', ['status' => 'pending']) }}"><span class="muted">Ожидают</span><b>{{ $stats['pending'] }}</b></a>
        <a class="stat" href="{{ route('admin.orders.index', ['status' => 'confirmed']) }}"><span class="muted">Подтверждены</span><b>{{ $stats['confirmed'] }}</b></a>
        <a class="stat" href="{{ route('admin.orders.index', ['status' => 'in_progress']) }}"><span class="muted">В работе</span><b>{{ $stats['in_progress'] }}</b></a>
        <a class="stat" href="{{ route('admin.orders.index', ['status' => 'completed']) }}"><span class="muted">Завершены</span><b>{{ $stats['completed'] }}</b></a>
        <a class="stat" href="{{ route('admin.orders.index', ['status' => 'cancelled']) }}"><span class="muted">Отменены</span><b>{{ $stats['cancelled'] }}</b></a>
    </div>

    @if ($pending->isNotEmpty() && request('status') !== 'pending')
        <div class="editor-card inbox-card" style="margin-bottom: 0.85rem;">
            <div class="editor-head">
                <div>
                    <h2>Новые заявки</h2>
                    <p class="muted" style="margin: 0.25rem 0 0; max-width: none;">Поставщик ещё не ответил — можно подтвердить или отклонить здесь.</p>
                </div>
                <a class="btn btn-line" href="{{ route('admin.orders.index', ['status' => 'pending']) }}">Все ожидающие · {{ $stats['pending'] }}</a>
            </div>
            <div class="inbox-grid">
                @foreach ($pending as $order)
                    <article class="inbox-item {{ $order->package_code ? 'has-package' : '' }} {{ $order->isHelpRequest() ? 'is-help' : '' }}">
                        <div class="inbox-item-top">
                            <a href="{{ route('admin.orders.show', $order) }}" class="package-code">{{ $order->number }}</a>
                            <span class="badge badge-wait">Ожидает</span>
                        </div>
                        <p class="inbox-item-title">{{ $order->service?->titleRu() ?: 'Услуга' }}</p>
                        <p class="muted inbox-item-meta">{{ $order->vendor?->name ?: '—' }}</p>
                        <div class="inbox-item-client">
                            <span class="avatar">{{ mb_strtoupper(mb_substr($order->client_name, 0, 1)) }}</span>
                            <div>
                                <b>{{ $order->client_name }}</b>
                                <div class="muted">{{ $order->client_phone }}</div>
                            </div>
                        </div>
                        <div class="inbox-item-facts">
                            <span>{{ $order->event_date?->format('d.m.Y') }}{{ $order->event_time ? ' · '.$order->event_time : '' }}</span>
                            <span class="mono">{{ $order->amountLabel() }}</span>
                        </div>
                        @if ($order->package_code)
                            <a class="inbox-package" href="{{ route('admin.packages.show', $order->package_code) }}">
                                {{ $order->sourceLabel() }} · {{ $order->package_code }}
                            </a>
                        @endif
                        <div class="inbox-actions">
                            <form method="post" action="{{ route('admin.orders.update', $order) }}">
                                @csrf
                                @method('patch')
                                <input type="hidden" name="status" value="confirmed">
                                <button class="btn" type="submit">Подтвердить</button>
                            </form>
                            <form method="post" action="{{ route('admin.orders.update', $order) }}">
                                @csrf
                                @method('patch')
                                <input type="hidden" name="status" value="cancelled">
                                <button class="btn btn-line" type="submit">Отклонить</button>
                            </form>
                            <a class="btn btn-line" href="{{ route('admin.orders.show', $order) }}">Открыть</a>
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
                <input type="search" name="q" value="{{ request('q') }}" placeholder="Номер, клиент, телефон, услуга">
            </label>
            <select name="vendor_id" data-search-select data-search-placeholder="Найти поставщика">
                <option value="">Все поставщики</option>
                @foreach ($vendors as $vendor)
                    <option value="{{ $vendor->id }}" @selected((string) request('vendor_id') === (string) $vendor->id)>{{ $vendor->name }}</option>
                @endforeach
            </select>
            <select name="status">
                <option value="">Все статусы</option>
                @foreach (\App\Models\Order::STATUS_LABELS as $value => $label)
                    <option value="{{ $value }}" @selected(request('status') === $value)>{{ $label }}</option>
                @endforeach
            </select>
            <select name="source">
                <option value="">Все источники</option>
                @foreach (\App\Models\Order::SOURCE_LABELS as $value => $label)
                    <option value="{{ $value }}" @selected(request('source') === $value)>{{ $label }}</option>
                @endforeach
            </select>
            <button class="btn" type="submit">Найти</button>
        </form>

        <table>
            <thead>
            <tr>
                <th>Заявка</th>
                <th>Клиент</th>
                <th>Услуга</th>
                <th>Дата</th>
                <th>Сумма</th>
                <th>Статус</th>
                <th>Оплата</th>
                <th></th>
            </tr>
            </thead>
            <tbody>
            @forelse ($orders as $order)
                <tr>
                    <td>
                        <a href="{{ route('admin.orders.show', $order) }}"><b class="mono">{{ $order->number }}</b></a>
                        <div class="muted" style="font-size: 0.74rem;">{{ $order->created_at?->format('d.m.Y H:i') }}</div>
                        @if ($order->package_code)
                            <div style="margin-top: 0.25rem;">
                                <a class="pill-wait" href="{{ route('admin.packages.show', $order->package_code) }}" style="font-size: 0.72rem;">{{ $order->package_code }}</a>
                            </div>
                        @endif
                    </td>
                    <td>
                        <b>{{ $order->client_name }}</b>
                        <div class="muted" style="font-size: 0.74rem;">{{ $order->client_phone }}</div>
                        @if ($order->client_email)
                            <div class="muted" style="font-size: 0.74rem;">{{ $order->client_email }}</div>
                        @endif
                    </td>
                    <td>
                        @if ($order->service)
                            <a href="{{ route('admin.services.edit', $order->service) }}">{{ $order->service->titleRu() }}</a>
                        @else
                            —
                        @endif
                        <div class="muted" style="font-size: 0.74rem;">
                            @if ($order->vendor)
                                <a href="{{ route('admin.vendors.edit', $order->vendor) }}">{{ $order->vendor->name }}</a>
                            @endif
                        </div>
                    </td>
                    <td>
                        {{ $order->event_date?->format('d.m.Y') }}
                        @if ($order->event_time)
                            <div class="muted" style="font-size: 0.74rem;">{{ $order->event_time }}</div>
                        @endif
                    </td>
                    <td class="mono">{{ number_format((int) $order->total_amount, 0, ',', ' ') }}</td>
                    <td>
                        <form method="post" action="{{ route('admin.orders.update', $order) }}">
                            @csrf
                            @method('patch')
                            <select class="status-select {{ $order->statusPill() }}" name="status" onchange="this.form.submit()" aria-label="Статус заявки {{ $order->number }}">
                                @foreach (\App\Models\Order::STATUS_LABELS as $value => $label)
                                    <option value="{{ $value }}" @selected($order->status === $value)>{{ $label }}</option>
                                @endforeach
                            </select>
                        </form>
                    </td>
                    <td>
                        <form method="post" action="{{ route('admin.orders.update', $order) }}">
                            @csrf
                            @method('patch')
                            <select class="status-select {{ $order->paymentPill() }}" name="payment_status" onchange="this.form.submit()" aria-label="Оплата заявки {{ $order->number }}">
                                @foreach (\App\Models\Order::PAYMENT_LABELS as $value => $label)
                                    <option value="{{ $value }}" @selected($order->payment_status === $value)>{{ $label }}</option>
                                @endforeach
                            </select>
                        </form>
                    </td>
                    <td class="cell-actions">
                        <div class="row-actions">
                            <a href="{{ route('admin.orders.show', $order) }}" title="Открыть" aria-label="Открыть {{ $order->number }}">
                                <x-icon name="eye" />
                            </a>
                        </div>
                    </td>
                </tr>
            @empty
                <tr>
                    <td colspan="8" class="muted">Заказов пока нет</td>
                </tr>
            @endforelse
            </tbody>
        </table>

        <x-pager :paginator="$orders" />
    </div>
@endsection
