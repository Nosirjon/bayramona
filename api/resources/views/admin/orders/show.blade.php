@extends('admin.layout')

@section('title', $order->number)

@section('actions')
    <a class="btn btn-line" href="{{ route('admin.orders.index') }}">К списку</a>
    @if ($order->package_code)
        <a class="btn btn-line" href="{{ route('admin.packages.show', $order->package_code) }}">Пакет {{ $order->package_code }}</a>
    @endif
@endsection

@section('content')
    <div class="editor">
        <div class="editor-main">
            <section class="editor-card">
                <div class="editor-head">
                    <h2>Клиент</h2>
                    @if ($order->user)
                        <a class="btn btn-line" href="{{ route('admin.users.edit', $order->user) }}">Аккаунт</a>
                    @endif
                </div>
                <div class="detail-grid">
                    <div>
                        <span class="muted">Имя</span>
                        <b>{{ $order->client_name }}</b>
                    </div>
                    <div>
                        <span class="muted">Телефон</span>
                        <b>{{ $order->client_phone }}</b>
                    </div>
                    <div>
                        <span class="muted">Почта</span>
                        <b>{{ $order->client_email ?: '—' }}</b>
                    </div>
                    <div>
                        <span class="muted">Аккаунт</span>
                        <b>{{ $order->user?->name ?? 'Гость' }}</b>
                    </div>
                </div>
            </section>

            <section class="editor-card">
                <div class="editor-head"><h2>Событие</h2></div>
                <div class="detail-grid">
                    <div>
                        <span class="muted">Дата</span>
                        <b>{{ $order->event_date?->format('d.m.Y') }}</b>
                    </div>
                    <div>
                        <span class="muted">Время</span>
                        <b>{{ $order->event_time ?: '—' }}</b>
                    </div>
                    <div>
                        <span class="muted">Гостей</span>
                        <b>{{ $order->guest_count ?: '—' }}</b>
                    </div>
                    <div>
                        <span class="muted">Часов</span>
                        <b>{{ $order->hours ?: '—' }}</b>
                    </div>
                    <div>
                        <span class="muted">Дней</span>
                        <b>{{ $order->days ?: '—' }}</b>
                    </div>
                    <div>
                        <span class="muted">Количество</span>
                        <b>{{ $order->quantity ?: '—' }}</b>
                    </div>
                </div>
            </section>

            <section class="editor-card">
                <div class="editor-head"><h2>Услуга</h2></div>
                <div class="detail-grid">
                    <div>
                        <span class="muted">Название</span>
                        <b>
                            @if ($order->service)
                                <a href="{{ route('admin.services.edit', $order->service) }}">{{ $order->service->titleRu() }}</a>
                            @else
                                —
                            @endif
                        </b>
                    </div>
                    <div>
                        <span class="muted">Поставщик</span>
                        <b>
                            @if ($order->vendor)
                                <a href="{{ route('admin.vendors.edit', $order->vendor) }}">{{ $order->vendor->name }}</a>
                            @else
                                —
                            @endif
                        </b>
                    </div>
                    <div>
                        <span class="muted">Город</span>
                        <b>{{ $order->service?->city ?: '—' }}</b>
                    </div>
                    <div>
                        <span class="muted">Сумма</span>
                        <b>{{ $order->amountLabel() }}</b>
                    </div>
                </div>
            </section>

            <section class="editor-card">
                <div class="editor-head"><h2>Пожелания клиента</h2></div>
                @if ($order->notes)
                    <p class="detail-notes">{{ $order->notes }}</p>
                @else
                    <p class="muted" style="margin: 0;">Клиент ничего не написал.</p>
                @endif
            </section>

            <section class="editor-card">
                <div class="editor-head"><h2>Комментарии</h2></div>
                @if ($order->comments->isEmpty())
                    <p class="muted" style="margin: 0 0 0.85rem;">Пока нет. Сюда пишут админы — клиент это не видит.</p>
                @else
                    <div class="comment-list">
                        @foreach ($order->comments as $comment)
                            <article class="comment-item {{ $comment->isChange() ? 'comment-item-log' : '' }}">
                                <header>
                                    <b>{{ $comment->user?->name ?? 'Админ' }}</b>
                                    <span class="muted">{{ $comment->isChange() ? 'изменение · ' : '' }}{{ $comment->created_at?->format('d.m.Y H:i') }}</span>
                                </header>
                                <p>{{ $comment->body }}</p>
                            </article>
                        @endforeach
                    </div>
                @endif
                <form method="post" action="{{ route('admin.orders.comment', $order) }}" style="margin-top: 0.9rem;">
                    @csrf
                    <label>
                        Новый комментарий
                        <textarea name="body" rows="3" required minlength="2" maxlength="2000" placeholder="Договорились по предоплате, ждут меню…">{{ old('body') }}</textarea>
                    </label>
                    @error('body')
                        <p class="error">{{ $message }}</p>
                    @enderror
                    <button class="btn" type="submit" style="margin-top: 0.7rem;">Добавить</button>
                </form>
            </section>
        </div>

        <aside class="editor-side">
            <section class="editor-card sticky-card">
                <form method="post" action="{{ route('admin.orders.update', $order) }}">
                    @csrf
                    @method('patch')
                    <div class="editor-head" style="margin-bottom: 0.6rem;">
                        <h2>Заявка</h2>
                    </div>
                    <label>
                        Статус
                        <select name="status">
                            @foreach (\App\Models\Order::STATUS_LABELS as $value => $label)
                                <option value="{{ $value }}" @selected($order->status === $value)>{{ $label }}</option>
                            @endforeach
                        </select>
                    </label>
                    <label>
                        Оплата
                        <select name="payment_status">
                            @foreach (\App\Models\Order::PAYMENT_LABELS as $value => $label)
                                <option value="{{ $value }}" @selected($order->payment_status === $value)>{{ $label }}</option>
                            @endforeach
                        </select>
                    </label>
                    <button class="btn btn-full" type="submit" style="margin-top: 0.85rem;">Сохранить</button>
                </form>
                <div class="side-meta">
                    <div><span class="muted">Источник</span><b>{{ $order->sourceLabel() }}</b></div>
                    @if ($order->package_code)
                        <div>
                            <span class="muted">Пакет</span>
                            <b><a href="{{ route('admin.packages.show', $order->package_code) }}">{{ $order->package_code }}</a></b>
                        </div>
                    @endif
                    <div><span class="muted">Сумма</span><b>{{ $order->amountLabel() }}</b></div>
                    <div><span class="muted">Создан</span><b>{{ $order->created_at?->format('d.m.Y H:i') }}</b></div>
                    <div><span class="muted">Обновлён</span><b>{{ $order->updated_at?->format('d.m.Y H:i') }}</b></div>
                </div>
            </section>
        </aside>
    </div>
@endsection
