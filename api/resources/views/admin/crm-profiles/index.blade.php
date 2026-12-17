@extends('admin.layout')

@section('title', 'CRM-профили')

@section('content')
    <p class="muted" style="margin: 0 0 1rem;">
        Профиль задаёт, как кабинет поставщика работает для его направления: как называется заказ, какие поля есть в заявке,
        какие этапы в воронке и сколько броней помещается в день. Ядро CRM (клиенты, календарь, оплаты, финансы) у всех одно.
        Профиль назначается категориям услуг; категории без профиля работают по «Общему».
    </p>
    <div class="panel">
        <table>
            <thead>
            <tr>
                <th>Профиль</th>
                <th>Заказ называется</th>
                <th>Календарь</th>
                <th>Этапы</th>
                <th>Поля</th>
                <th>Категории</th>
                <th>Статус</th>
                <th></th>
            </tr>
            </thead>
            <tbody>
            @forelse ($profiles as $profile)
                <tr>
                    <td>
                        <b>{{ $profile->nameRu() }}</b>
                        <div class="muted" style="font-size: 0.74rem;">{{ $profile->code }}</div>
                    </td>
                    <td>{{ $profile->noun['ru'] ?? '' }}</td>
                    <td style="font-size: 0.8rem;">
                        @switch($profile->calendar_mode)
                            @case('single') Одна бронь в день @break
                            @case('capacity') До {{ $profile->capacity_per_day }} в день @break
                            @default Несколько в день
                        @endswitch
                    </td>
                    <td style="font-size: 0.78rem;">{{ collect($profile->stageList())->map(fn ($s) => $s['name']['ru'] ?? $s['code'])->join(' → ') }}</td>
                    <td class="mono">{{ count($profile->fieldList()) }}</td>
                    <td style="font-size: 0.78rem;">
                        {{ ($categories[$profile->code] ?? collect())->map(fn ($c) => $c->nameRu())->join(', ') ?: '—' }}
                    </td>
                    <td>
                        <form method="post" action="{{ route('admin.crm-profiles.toggle', $profile) }}">
                            @csrf
                            @method('patch')
                            <button type="submit" class="pill {{ $profile->is_active ? 'pill-on' : 'pill-off' }}">
                                <span class="dot"></span>
                                {{ $profile->is_active ? 'Включён' : 'Выключен' }}
                            </button>
                        </form>
                    </td>
                    <td>
                        <div class="row-actions">
                            <a href="{{ route('admin.crm-profiles.edit', $profile) }}" title="Изменить"><x-icon name="pencil" /></a>
                        </div>
                    </td>
                </tr>
            @empty
                <tr><td colspan="8" class="muted">Профилей пока нет</td></tr>
            @endforelse
            </tbody>
        </table>
    </div>
@endsection
