@extends('admin.layout')

@section('title', 'Планы подписок')

@section('actions')
    <a class="btn btn-line" href="{{ route('admin.subscriptions.index') }}">Подписки</a>
    <a class="btn" href="{{ route('admin.subscription-plans.create') }}">
        <x-icon name="plus" />
        Добавить
    </a>
@endsection

@section('content')
    <div class="panel">
        <table>
            <thead>
            <tr>
                <th>План</th>
                <th>Цена</th>
                <th>Срок</th>
                <th>Лимиты</th>
                <th>Подписки</th>
                <th>Статус</th>
                <th></th>
            </tr>
            </thead>
            <tbody>
            @forelse ($plans as $plan)
                <tr>
                    <td>
                        <b>{{ $plan->name }}</b>
                        <div class="muted" style="font-size: 0.74rem;">{{ $plan->typeLabel() }} · {{ $plan->slug }}</div>
                    </td>
                    <td class="mono">{{ $plan->priceLabel() }}</td>
                    <td>{{ $plan->durationLabel() }}</td>
                    <td>
                        услуги {{ $plan->servicesLimitLabel() }}
                        <div class="muted" style="font-size: 0.74rem;">заказы {{ $plan->ordersLimitLabel() }}</div>
                    </td>
                    <td class="mono">{{ $plan->subscriptions_count }} / {{ $plan->active_subscriptions_count }} акт.</td>
                    <td>
                        <form method="post" action="{{ route('admin.subscription-plans.toggle', $plan) }}">
                            @csrf
                            @method('patch')
                            <button type="submit" class="pill {{ $plan->is_active ? 'pill-on' : 'pill-off' }}">
                                <span class="dot"></span>
                                {{ $plan->is_active ? 'Включён' : 'Скрыт' }}
                            </button>
                        </form>
                    </td>
                    <td class="cell-actions">
                        <div class="row-actions">
                            <a href="{{ route('admin.subscription-plans.edit', $plan) }}" title="Изменить"><x-icon name="pencil" /></a>
                            <form method="post" action="{{ route('admin.subscription-plans.destroy', $plan) }}" onsubmit="return confirm('Удалить план «{{ $plan->name }}»?')">
                                @csrf
                                @method('delete')
                                <button type="submit" title="Удалить"><x-icon name="trash" /></button>
                            </form>
                        </div>
                    </td>
                </tr>
            @empty
                <tr><td colspan="7" class="muted">Планов пока нет</td></tr>
            @endforelse
            </tbody>
        </table>
        <x-pager :paginator="$plans" />
    </div>
@endsection
