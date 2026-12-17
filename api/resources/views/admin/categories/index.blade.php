@extends('admin.layout')

@section('title', 'Категории')

@section('actions')
    <a class="btn" href="{{ route('admin.categories.create') }}">
        <x-icon name="plus" />
        Добавить
    </a>
@endsection

@section('content')
    <div class="panel">
        <table>
            <thead>
            <tr>
                <th>Категория</th>
                <th>Переводы</th>
                <th>Услуги</th>
                <th>Порядок</th>
                <th>Статус</th>
                <th></th>
            </tr>
            </thead>
            <tbody>
            @forelse ($categories as $category)
                <tr>
                    <td>
                        <div class="user-cell">
                            <span class="cat-icon" style="background: {{ $category->color }}22; color: {{ $category->color }}">{{ substr($category->icon, 0, 1) }}</span>
                            <div>
                                <b>{{ $category->nameRu() }}</b>
                                <div class="muted" style="font-size: 0.74rem;">{{ $category->slug }}</div>
                            </div>
                        </div>
                    </td>
                    <td class="muted" style="font-size: 0.78rem;">
                        UZ {{ $category->name['uz'] ?? '—' }}
                        · EN {{ $category->name['en'] ?? '—' }}
                    </td>
                    <td class="mono">{{ $category->services_count }}</td>
                    <td class="mono">{{ $category->sort_order }}</td>
                    <td>
                        <form method="post" action="{{ route('admin.categories.toggle', $category) }}">
                            @csrf
                            @method('patch')
                            <button type="submit" class="pill {{ $category->is_active ? 'pill-on' : 'pill-off' }}">
                                <span class="dot"></span>
                                {{ $category->is_active ? 'На сайте' : 'Скрыта' }}
                            </button>
                        </form>
                    </td>
                    <td>
                        <div class="row-actions">
                            <a href="{{ route('admin.categories.edit', $category) }}" title="Изменить" aria-label="Изменить">
                                <x-icon name="pencil" />
                            </a>
                            <form method="post" action="{{ route('admin.categories.destroy', $category) }}" onsubmit="return confirm('Удалить категорию «{{ $category->nameRu() }}»?')">
                                @csrf
                                @method('delete')
                                <button type="submit" title="Удалить" aria-label="Удалить">
                                    <x-icon name="trash" />
                                </button>
                            </form>
                        </div>
                    </td>
                </tr>
            @empty
                <tr>
                    <td colspan="6" class="muted">Категорий пока нет</td>
                </tr>
            @endforelse
            </tbody>
        </table>
        <x-pager :paginator="$categories" />
    </div>
@endsection
