@extends('admin.layout')

@section('title', 'Пользователи')

@section('content')
    @php
        $roles = ['client' => 'Клиент', 'vendor' => 'Поставщик', 'admin' => 'Админ'];
    @endphp
    <div class="panel">
        <form class="toolbar" method="get">
            <label class="search-wrap">
                <x-icon name="search" />
                <input type="search" name="q" value="{{ request('q') }}" placeholder="Поиск по имени, почте, телефону">
            </label>
            <select name="role">
                <option value="">Все роли</option>
                @foreach ($roles as $value => $label)
                    <option value="{{ $value }}" @selected(request('role') === $value)>{{ $label }}</option>
                @endforeach
            </select>
            <button class="btn" type="submit">Найти</button>
        </form>

        <table>
            <thead>
            <tr>
                <th>Пользователь</th>
                <th>Телефон</th>
                <th>Почта</th>
                <th>Роль</th>
                <th>Статус</th>
                <th></th>
            </tr>
            </thead>
            <tbody>
            @forelse ($users as $user)
                @php
                    $parts = preg_split('/\s+/', trim($user->name)) ?: [];
                    $initials = mb_strtoupper(mb_substr($parts[0] ?? '?', 0, 1).(isset($parts[1]) ? mb_substr($parts[1], 0, 1) : ''));
                @endphp
                <tr>
                    <td>
                        <div class="user-cell">
                            <span class="avatar">{{ $initials }}</span>
                            {{ $user->name }}
                        </div>
                    </td>
                    <td class="mono">{{ $user->phone ?: '—' }}</td>
                    <td class="muted">{{ $user->email ?: '—' }}</td>
                    <td><span class="badge badge-{{ $user->role }}">{{ $roles[$user->role] ?? $user->role }}</span></td>
                    <td>
                        <span class="pill {{ $user->is_active ? 'pill-on' : 'pill-off' }}">
                            <span class="dot"></span>
                            {{ $user->is_active ? 'Активен' : 'Отключён' }}
                        </span>
                    </td>
                    <td>
                        <div class="row-actions">
                            <a href="{{ route('admin.users.edit', $user) }}" title="Изменить" aria-label="Изменить">
                                <x-icon name="pencil" />
                            </a>
                            <form method="post" action="{{ route('admin.users.toggle', $user) }}">
                                @csrf
                                @method('patch')
                                <button type="submit" title="{{ $user->is_active ? 'Отключить' : 'Включить' }}" aria-label="{{ $user->is_active ? 'Отключить' : 'Включить' }}">
                                    <x-icon name="power" />
                                </button>
                            </form>
                        </div>
                    </td>
                </tr>
            @empty
                <tr>
                    <td colspan="6" class="muted">Никого не нашли</td>
                </tr>
            @endforelse
            </tbody>
        </table>

        <x-pager :paginator="$users" />
    </div>
@endsection
