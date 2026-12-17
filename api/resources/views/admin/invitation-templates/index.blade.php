@extends('admin.layout')

@section('title', 'Стили приглашений')

@section('content')
    <p class="muted" style="margin: 0 0 1rem;">
        Стили показываются на шаге «Стиль» в конструкторе приглашений. Для каждого события сначала идут стили,
        подобранные под него, затем универсальные. Сам дизайн (цвета, орнамент, шрифты) задаётся в коде сайта,
        здесь меняются названия, описания, события и порядок.
    </p>
    <div class="panel">
        <table>
            <thead>
            <tr>
                <th>Стиль</th>
                <th>Для каких событий</th>
                <th>Порядок</th>
                <th>Статус</th>
                <th></th>
            </tr>
            </thead>
            <tbody>
            @forelse ($templates as $template)
                <tr>
                    <td>
                        <b>{{ $template->nameRu() }}</b>
                        <div class="muted" style="font-size: 0.74rem;">{{ $template->code }} · UZ {{ $template->name['uz'] ?? '—' }} · EN {{ $template->name['en'] ?? '—' }}</div>
                    </td>
                    <td style="font-size: 0.8rem;">
                        @if ($template->is_universal)
                            <span class="pill pill-on"><span class="dot"></span>Все события</span>
                        @else
                            {{ collect($template->events)->map(fn ($code) => $occasions[$code]['ru'] ?? $code)->join(', ') ?: '—' }}
                        @endif
                    </td>
                    <td class="mono">{{ $template->sort_order }}</td>
                    <td>
                        <form method="post" action="{{ route('admin.invitation-templates.toggle', $template) }}">
                            @csrf
                            @method('patch')
                            <button type="submit" class="pill {{ $template->is_active ? 'pill-on' : 'pill-off' }}">
                                <span class="dot"></span>
                                {{ $template->is_active ? 'На сайте' : 'Скрыт' }}
                            </button>
                        </form>
                    </td>
                    <td>
                        <div class="row-actions">
                            <a href="{{ route('admin.invitation-templates.edit', $template) }}" title="Изменить"><x-icon name="pencil" /></a>
                        </div>
                    </td>
                </tr>
            @empty
                <tr><td colspan="5" class="muted">Стилей пока нет</td></tr>
            @endforelse
            </tbody>
        </table>
    </div>
@endsection
