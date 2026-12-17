@extends('admin.layout')

@section('title', $subscription->vendor?->name ?? 'Подписка')

@section('actions')
    <a class="btn btn-line" href="{{ route('admin.subscriptions.index') }}">К списку</a>
    <a class="btn" href="{{ route('admin.subscriptions.edit', $subscription) }}">Изменить</a>
@endsection

@section('content')
    <div class="editor">
        <div class="editor-main">
            <section class="editor-card">
                <div class="editor-head">
                    <h2>Поставщик</h2>
                    @if ($subscription->vendor)
                        <a class="btn btn-line" href="{{ route('admin.vendors.edit', $subscription->vendor) }}">Карточка</a>
                    @endif
                </div>
                <div class="detail-grid">
                    <div>
                        <span class="muted">Имя</span>
                        <b>{{ $subscription->vendor?->name ?: '—' }}</b>
                    </div>
                    <div>
                        <span class="muted">Почта</span>
                        <b>{{ $subscription->vendor?->email ?: '—' }}</b>
                    </div>
                    <div>
                        <span class="muted">Телефон</span>
                        <b>{{ $subscription->vendor?->phone ?: '—' }}</b>
                    </div>
                    <div>
                        <span class="muted">Город</span>
                        <b>{{ $subscription->vendor?->city ?: '—' }}</b>
                    </div>
                </div>
            </section>

            <section class="editor-card">
                <div class="editor-head"><h2>План</h2></div>
                <div class="detail-grid">
                    <div>
                        <span class="muted">Название</span>
                        <b>{{ $subscription->plan?->name ?: '—' }}</b>
                    </div>
                    <div>
                        <span class="muted">Срок плана</span>
                        <b>{{ $subscription->plan?->durationLabel() ?: '—' }}</b>
                    </div>
                    <div>
                        <span class="muted">Услуги</span>
                        <b>{{ $subscription->plan?->servicesLimitLabel() ?: '—' }}</b>
                    </div>
                    <div>
                        <span class="muted">Заказы / мес.</span>
                        <b>{{ $subscription->plan?->ordersLimitLabel() ?: '—' }}</b>
                    </div>
                </div>
            </section>

            <section class="editor-card">
                <div class="editor-head"><h2>Оплата</h2></div>
                <div class="detail-grid">
                    <div>
                        <span class="muted">Сумма</span>
                        <b>{{ $subscription->amountLabel() }}</b>
                    </div>
                    <div>
                        <span class="muted">Способ</span>
                        <b>{{ $subscription->paymentMethodLabel() }}</b>
                    </div>
                    <div>
                        <span class="muted">Платёж</span>
                        <b>{{ $subscription->payment_reference ?: '—' }}</b>
                    </div>
                </div>
                @if ($subscription->notes)
                    <p class="detail-notes" style="margin-top: 0.9rem;">{{ $subscription->notes }}</p>
                @endif
            </section>
        </div>

        <aside class="editor-side">
            <section class="editor-card sticky-card">
                <div class="editor-head" style="margin-bottom: 0.6rem;">
                    <h2>Статус</h2>
                    <span class="pill {{ $subscription->statusPill() }}"><span class="dot"></span>{{ $subscription->statusLabel() }}</span>
                </div>
                <div class="side-meta" style="margin-top: 0; padding-top: 0; border: 0;">
                    <div><span class="muted">Начало</span><b>{{ $subscription->starts_at?->format('d.m.Y') }}</b></div>
                    <div><span class="muted">Окончание</span><b>{{ $subscription->expires_at?->format('d.m.Y') }}</b></div>
                    <div><span class="muted">Осталось</span><b>{{ $subscription->isLive() ? $subscription->daysRemaining().' дн.' : '—' }}</b></div>
                </div>
                <div style="display: grid; gap: 0.45rem; margin-top: 0.9rem;">
                    @if ($subscription->status === \App\Models\Subscription::STATUS_PENDING)
                        <form method="post" action="{{ route('admin.subscriptions.activate', $subscription) }}">
                            @csrf
                            @method('patch')
                            <button class="btn btn-full" type="submit">Активировать</button>
                        </form>
                    @endif
                    @if ($subscription->status === \App\Models\Subscription::STATUS_ACTIVE)
                        <form method="post" action="{{ route('admin.subscriptions.cancel', $subscription) }}">
                            @csrf
                            @method('patch')
                            <button class="btn btn-line btn-full" type="submit">Отменить</button>
                        </form>
                        <form method="post" action="{{ route('admin.subscriptions.expire', $subscription) }}">
                            @csrf
                            @method('patch')
                            <button class="btn btn-line btn-full" type="submit">Истекла</button>
                        </form>
                    @endif
                    <form method="post" action="{{ route('admin.subscriptions.destroy', $subscription) }}" onsubmit="return confirm('Удалить подписку?')">
                        @csrf
                        @method('delete')
                        <button class="btn btn-line btn-full" type="submit">Удалить</button>
                    </form>
                </div>
            </section>
        </aside>
    </div>
@endsection
