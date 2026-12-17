@extends('admin.layout')

@section('title', $code)

@section('actions')
    <a class="btn btn-line" href="{{ route('admin.packages.index') }}">К пакетам</a>
@endsection

@section('content')
    <div class="editor">
        <div class="editor-main">
            <section class="editor-card">
                <div class="editor-head">
                    <div>
                        <p class="muted" style="margin: 0 0 0.25rem; font-size: 0.72rem; letter-spacing: 0.08em; text-transform: uppercase;">Пакет конструктора</p>
                        <h2 class="mono" style="font-size: 1.35rem; letter-spacing: -0.03em;">{{ $code }}</h2>
                    </div>
                    <span class="badge {{ $head->isHelpRequest() ? 'badge-help' : 'badge-constructor' }}">{{ $head->sourceLabel() }}</span>
                </div>
                <div class="detail-grid">
                    <div><span class="muted">Клиент</span><b>{{ $head->client_name }}</b></div>
                    <div><span class="muted">Телефон</span><b>{{ $head->client_phone }}</b></div>
                    <div><span class="muted">Email</span><b>{{ $head->client_email ?: '—' }}</b></div>
                    <div><span class="muted">Аккаунт</span><b>{{ $head->user?->name ?? 'Гость' }}</b></div>
                    <div><span class="muted">Дата события</span><b>{{ $head->event_date?->format('d.m.Y') }}</b></div>
                    <div><span class="muted">Гостей</span><b>{{ $head->guest_count ?: '—' }}</b></div>
                </div>
            </section>

            <section class="editor-card">
                <div class="editor-head">
                    <h2>Заявки в пакете</h2>
                    <span class="muted">{{ $orders->count() }} шт.</span>
                </div>
                <div class="package-orders">
                    @foreach ($orders as $order)
                        <article class="package-order">
                            <div class="package-order-main">
                                <div class="package-order-head">
                                    <a href="{{ route('admin.orders.show', $order) }}" class="mono package-code">{{ $order->number }}</a>
                                    <span class="badge {{ $order->statusPill() === 'pill-on' ? 'badge-on' : ($order->statusPill() === 'pill-off' ? 'badge-off' : 'badge-wait') }}">{{ $order->statusLabel() }}</span>
                                    <span class="badge">{{ $order->paymentLabel() }}</span>
                                </div>
                                <p class="package-order-title">
                                    @if ($order->service)
                                        <a href="{{ route('admin.services.edit', $order->service) }}">{{ $order->service->titleRu() }}</a>
                                    @else
                                        —
                                    @endif
                                </p>
                                <p class="muted package-card-meta">
                                    @if ($order->vendor)
                                        <a href="{{ route('admin.vendors.edit', $order->vendor) }}">{{ $order->vendor->name }}</a>
                                    @else
                                        —
                                    @endif
                                    · {{ $order->amountLabel() }}
                                </p>
                            </div>
                            <div class="row-actions">
                                <a class="btn btn-line" href="{{ route('admin.orders.show', $order) }}">Открыть</a>
                            </div>
                        </article>
                    @endforeach
                </div>
            </section>

            @if ($head->notes)
                <section class="editor-card">
                    <div class="editor-head"><h2>Комментарий клиента</h2></div>
                    <p class="detail-notes">{{ $head->notes }}</p>
                </section>
            @endif
        </div>

        <aside class="editor-side">
            <section class="editor-card sticky-card">
                <div class="editor-head"><h2>Сводка</h2></div>
                <div class="side-meta">
                    <div><span class="muted">Заявок</span><b>{{ $orders->count() }}</b></div>
                    <div><span class="muted">Без ответа</span><b>{{ $pendingCount }}</b></div>
                    <div><span class="muted">Сумма</span><b>{{ number_format((int) $totalAmount, 0, ',', ' ') }} сум</b></div>
                    <div><span class="muted">Создан</span><b>{{ $head->created_at?->format('d.m.Y H:i') }}</b></div>
                    <div><span class="muted">Источник</span><b>{{ $head->sourceLabel() }}</b></div>
                </div>
                <a class="btn btn-full" href="{{ route('admin.orders.index', ['q' => $code]) }}">Все заказы пакета</a>
            </section>
        </aside>
    </div>
@endsection
