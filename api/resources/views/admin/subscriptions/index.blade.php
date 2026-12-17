@extends('admin.layout')

@section('title', 'Подписки')

@section('actions')
    <a class="btn btn-line" href="{{ route('admin.subscription-plans.index') }}">Планы</a>
    <a class="btn" href="{{ route('admin.subscriptions.create') }}">
        <x-icon name="plus" />
        Создать
    </a>
@endsection

@section('content')
    <div class="stats" style="margin-bottom: 0.85rem;">
        <a class="stat" href="{{ route('admin.subscriptions.index') }}"><span class="muted">Всего</span><b>{{ $stats['total'] }}</b></a>
        <a class="stat" href="{{ route('admin.subscriptions.index', ['status' => 'active']) }}"><span class="muted">Активные</span><b>{{ $stats['active'] }}</b></a>
        <a class="stat" href="{{ route('admin.subscriptions.index', ['status' => 'pending']) }}"><span class="muted">Ожидают</span><b>{{ $stats['pending'] }}</b></a>
        <a class="stat" href="{{ route('admin.subscriptions.index', ['status' => 'cancelled']) }}"><span class="muted">Отменены</span><b>{{ $stats['cancelled'] }}</b></a>
        <a class="stat" href="{{ route('admin.subscriptions.index', ['status' => 'expired']) }}"><span class="muted">Истекли</span><b>{{ $stats['expired'] }}</b></a>
        <article class="stat"><span class="muted">Оплаты</span><b>{{ number_format($stats['revenue'], 0, ',', ' ') }}</b></article>
    </div>

    <div class="panel">
        <form class="toolbar" method="get">
            <label class="search-wrap">
                <x-icon name="search" />
                <input type="search" name="q" value="{{ request('q') }}" placeholder="Поставщик, почта, телефон">
            </label>
            <select name="plan">
                <option value="">Все планы</option>
                @foreach ($plans as $plan)
                    <option value="{{ $plan->id }}" @selected((string) request('plan') === (string) $plan->id)>{{ $plan->name }}</option>
                @endforeach
            </select>
            <select name="status">
                <option value="">Все статусы</option>
                @foreach (\App\Models\Subscription::STATUS_LABELS as $value => $label)
                    <option value="{{ $value }}" @selected(request('status') === $value)>{{ $label }}</option>
                @endforeach
            </select>
            <button class="btn" type="submit">Найти</button>
        </form>

        <table>
            <thead>
            <tr>
                <th>Поставщик</th>
                <th>План</th>
                <th>Срок</th>
                <th>Сумма</th>
                <th>Статус</th>
                <th></th>
            </tr>
            </thead>
            <tbody>
            @forelse ($subscriptions as $subscription)
                <tr>
                    <td>
                        <a href="{{ route('admin.subscriptions.show', $subscription) }}"><b>{{ $subscription->vendor?->name }}</b></a>
                        <div class="muted" style="font-size: 0.74rem;">{{ $subscription->vendor?->email ?: $subscription->vendor?->phone }}</div>
                    </td>
                    <td>{{ $subscription->plan?->name }}</td>
                    <td>
                        {{ $subscription->starts_at?->format('d.m.Y') }} — {{ $subscription->expires_at?->format('d.m.Y') }}
                        @if ($subscription->isLive())
                            <div class="muted" style="font-size: 0.74rem;">ещё {{ $subscription->daysRemaining() }} дн.</div>
                        @endif
                    </td>
                    <td class="mono">{{ $subscription->amountLabel() }}</td>
                    <td>
                        <span class="pill {{ $subscription->statusPill() }}">
                            <span class="dot"></span>
                            {{ $subscription->statusLabel() }}
                        </span>
                    </td>
                    <td class="cell-actions">
                        <div class="row-actions">
                            <a href="{{ route('admin.subscriptions.show', $subscription) }}" title="Открыть"><x-icon name="eye" /></a>
                            <a href="{{ route('admin.subscriptions.edit', $subscription) }}" title="Изменить"><x-icon name="pencil" /></a>
                            <form method="post" action="{{ route('admin.subscriptions.destroy', $subscription) }}" onsubmit="return confirm('Удалить подписку?')">
                                @csrf
                                @method('delete')
                                <button type="submit" title="Удалить"><x-icon name="trash" /></button>
                            </form>
                        </div>
                    </td>
                </tr>
            @empty
                <tr><td colspan="6" class="muted">Подписок пока нет</td></tr>
            @endforelse
            </tbody>
        </table>
        <x-pager :paginator="$subscriptions" />
    </div>
@endsection
