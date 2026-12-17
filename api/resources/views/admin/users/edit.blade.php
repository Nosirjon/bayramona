@extends('admin.layout')

@section('title', $user->name)

@section('content')
    <div class="edit-grid">
        <form class="form-card" method="post" action="{{ route('admin.users.update', $user) }}">
            @csrf
            @method('put')
            <label>
                Имя
                <input name="name" value="{{ old('name', $user->name) }}" required>
            </label>
            <label>
                Email
                <input type="email" name="email" value="{{ old('email', $user->email) }}">
            </label>
            <label>
                Телефон
                <input name="phone" value="{{ old('phone', $user->phone) }}" placeholder="+998 90 000 00 00">
            </label>
            <label>
                Роль
                <select name="role">
                    @foreach (['client' => 'Клиент', 'vendor' => 'Поставщик', 'admin' => 'Админ'] as $value => $label)
                        <option value="{{ $value }}" @selected(old('role', $user->role) === $value)>{{ $label }}</option>
                    @endforeach
                </select>
            </label>
            <label>
                Язык
                <select name="locale">
                    @foreach (['ru' => 'Русский', 'uz' => 'O‘zbekcha', 'en' => 'English'] as $value => $label)
                        <option value="{{ $value }}" @selected(old('locale', $user->locale ?: 'ru') === $value)>{{ $label }}</option>
                    @endforeach
                </select>
            </label>
            <label class="check">
                <input type="checkbox" name="is_active" value="1" @checked(old('is_active', $user->is_active))>
                Активен
            </label>

            <div class="form-section">
                <p class="panel-head" style="margin:0 0 0.75rem">Пароль</p>
                <p class="muted" style="margin:0 0 0.85rem;font-size:0.82rem">Оставьте пустым, если менять не нужно. Минимум 8 символов.</p>
                <label>
                    Новый пароль
                    <input type="password" name="password" autocomplete="new-password" placeholder="••••••••">
                </label>
                <label>
                    Повтор пароля
                    <input type="password" name="password_confirmation" autocomplete="new-password" placeholder="••••••••">
                </label>
                <label class="check">
                    <input type="checkbox" name="revoke_sessions" value="1" @checked(old('revoke_sessions'))>
                    Сбросить все сессии / токены
                </label>
            </div>

            @if ($errors->any())
                <p class="error">{{ $errors->first() }}</p>
            @endif
            <button class="btn btn-full" type="submit">Сохранить</button>
        </form>

        <div class="edit-side">
            <section class="panel">
                <div class="panel-head">Сейчас в сети</div>
                @forelse ($sessions as $session)
                    @php
                        $token = $session->token_id ? $user->tokens->firstWhere('id', $session->token_id) : null;
                    @endphp
                    <article class="session-row">
                        <span class="platform-tag platform-{{ $session->platform }}">
                            <x-icon :name="$session->icon()" />
                            {{ $session->platformLabel() }}
                        </span>
                        <div class="session-meta">
                            <b>{{ $session->device_name ?: 'Устройство' }}</b>
                            <span class="muted">
                                {{ $session->methodLabel() }}
                                · {{ $session->created_at->format('d.m.Y H:i') }}
                                @if ($session->ip)
                                    · {{ $session->ip }}
                                @endif
                                @if ($token?->last_used_at)
                                    · был {{ $token->last_used_at->diffForHumans() }}
                                @endif
                            </span>
                        </div>
                    </article>
                @empty
                    <p class="empty-hint">Сейчас нигде не вошёл.</p>
                @endforelse
            </section>

            <section class="panel">
                <div class="panel-head">История входов</div>
                @if ($history->isEmpty())
                    <p class="empty-hint">Пока нет входов с приложения или сайта.</p>
                @else
                    <table>
                        <thead>
                        <tr>
                            <th>Когда</th>
                            <th>Откуда</th>
                            <th>Устройство</th>
                            <th>Как</th>
                            <th>IP</th>
                            <th>Статус</th>
                        </tr>
                        </thead>
                        <tbody>
                        @foreach ($history as $event)
                            <tr>
                                <td class="mono">{{ $event->created_at->format('d.m.Y H:i') }}</td>
                                <td>
                                    <span class="platform-tag platform-{{ $event->platform }}">
                                        <x-icon :name="$event->icon()" />
                                        {{ $event->platformLabel() }}
                                    </span>
                                </td>
                                <td>{{ $event->device_name ?: '—' }}</td>
                                <td class="muted">{{ $event->methodLabel() }}</td>
                                <td class="mono muted">{{ $event->ip ?: '—' }}</td>
                                <td>
                                    @if ($event->isOpen() && $sessions->contains('id', $event->id))
                                        <span class="pill pill-on"><span class="dot"></span>Онлайн</span>
                                    @elseif ($event->logged_out_at)
                                        <span class="pill pill-off"><span class="dot"></span>Вышел {{ $event->logged_out_at->format('d.m.Y H:i') }}</span>
                                    @else
                                        <span class="pill pill-off"><span class="dot"></span>Сессия закрыта</span>
                                    @endif
                                </td>
                            </tr>
                        @endforeach
                        </tbody>
                    </table>
                @endif
            </section>
        </div>
    </div>
@endsection
