@extends('admin.layout')

@section('title', 'Отзывы')

@section('actions')
    @if ($stats['pending'] > 0)
        <form method="post" action="{{ route('admin.reviews.approve-pending') }}" onsubmit="return confirm('Одобрить все {{ $stats['pending'] }} отзывов в очереди?')">
            @csrf
            <button class="btn" type="submit">Одобрить очередь ({{ $stats['pending'] }})</button>
        </form>
    @endif
@endsection

@section('content')
    <div class="stats" style="margin-bottom: 0.85rem;">
        <a class="stat" href="{{ route('admin.reviews.index') }}"><span class="muted">Всего</span><b>{{ $stats['total'] }}</b></a>
        <a class="stat" href="{{ route('admin.reviews.index', ['status' => 'pending']) }}"><span class="muted">На модерации</span><b>{{ $stats['pending'] }}</b></a>
        <a class="stat" href="{{ route('admin.reviews.index', ['status' => 'approved']) }}"><span class="muted">На сайте</span><b>{{ $stats['approved'] }}</b></a>
        <a class="stat" href="{{ route('admin.reviews.index', ['status' => 'rejected']) }}"><span class="muted">Отклонены</span><b>{{ $stats['rejected'] }}</b></a>
    </div>

    @if ($pending->isNotEmpty() && request('status') !== 'pending')
        <div class="editor-card" style="margin-bottom: 0.85rem;">
            <div class="editor-head">
                <h2>Очередь модерации</h2>
                <form method="post" action="{{ route('admin.reviews.approve-pending') }}" onsubmit="return confirm('Одобрить все {{ $stats['pending'] }} отзывов в очереди?')">
                    @csrf
                    <button class="btn" type="submit">Одобрить очередь</button>
                </form>
            </div>
            <p class="muted" style="margin: 0 0 0.7rem;">Отзыв появится на странице услуги только после одобрения.</p>
            <div class="moderation-grid">
                @foreach ($pending as $review)
                    <article class="moderation-card">
                        <div class="moderation-body">
                            <b>{{ $review->user?->name }} · {{ $review->rating }}/5</b>
                            <span class="muted">{{ $review->service?->titleRu() }} · {{ $review->service?->vendor?->name }}</span>
                            <p style="margin: 0.4rem 0 0; font-size: 0.86rem; line-height: 1.45;">{{ \Illuminate\Support\Str::limit($review->comment, 180) }}</p>
                            <div class="moderation-actions">
                                <form method="post" action="{{ route('admin.reviews.moderate', $review) }}">
                                    @csrf
                                    @method('patch')
                                    <input type="hidden" name="moderation_status" value="approved">
                                    <button class="btn" type="submit">Одобрить</button>
                                </form>
                                <form method="post" action="{{ route('admin.reviews.moderate', $review) }}">
                                    @csrf
                                    @method('patch')
                                    <input type="hidden" name="moderation_status" value="rejected">
                                    <button class="btn btn-line" type="submit">Отклонить</button>
                                </form>
                            </div>
                        </div>
                    </article>
                @endforeach
            </div>
        </div>
    @endif

    <form id="bulk-form" method="post" action="{{ route('admin.reviews.bulk') }}" hidden>
        @csrf
        @method('patch')
    </form>

    <div class="panel">
        <form class="toolbar" method="get">
            <label class="search-wrap">
                <x-icon name="search" />
                <input type="search" name="q" value="{{ request('q') }}" placeholder="Автор, услуга, текст">
            </label>
            <select name="status">
                <option value="">Все</option>
                <option value="pending" @selected(request('status') === 'pending')>На модерации</option>
                <option value="approved" @selected(request('status') === 'approved')>На сайте</option>
                <option value="rejected" @selected(request('status') === 'rejected')>Отклонены</option>
            </select>
            <button class="btn" type="submit">Найти</button>
        </form>

        <div class="bulk-bar" id="bulk-bar" hidden>
            <span>Выбрано: <b id="bulk-count">0</b></span>
            <button class="btn" type="submit" form="bulk-form" name="moderation_status" value="approved">Одобрить выбранные</button>
            <button class="btn btn-line" type="submit" form="bulk-form" name="moderation_status" value="rejected">Отклонить выбранные</button>
        </div>

        <table>
            <thead>
            <tr>
                <th class="check-col">
                    <input type="checkbox" id="review-check-all" title="Выбрать на странице" aria-label="Выбрать на странице">
                </th>
                <th>Автор</th>
                <th>Услуга</th>
                <th>Оценка</th>
                <th>Отзыв</th>
                <th>Статус</th>
                <th></th>
            </tr>
            </thead>
            <tbody>
            @forelse ($reviews as $review)
                <tr>
                    <td class="check-col">
                        <input type="checkbox" form="bulk-form" name="ids[]" value="{{ $review->id }}" data-review-check>
                    </td>
                    <td>
                        <b>{{ $review->user?->name }}</b>
                        <div class="muted" style="font-size: 0.74rem;">{{ $review->user?->email ?: $review->user?->phone }}</div>
                    </td>
                    <td>
                        {{ $review->service?->titleRu() }}
                        <div class="muted" style="font-size: 0.74rem;">{{ $review->service?->vendor?->name }}</div>
                    </td>
                    <td class="mono">{{ $review->rating }}/5</td>
                    <td>{{ \Illuminate\Support\Str::limit($review->comment, 90) }}</td>
                    <td>
                        <span class="pill {{ $review->isApproved() ? 'pill-on' : ($review->isPending() ? 'pill-wait' : 'pill-off') }}">
                            <span class="dot"></span>
                            {{ $review->moderationLabel() }}
                        </span>
                    </td>
                    <td class="cell-actions">
                        <div class="row-actions">
                            @if (! $review->isApproved())
                                <form method="post" action="{{ route('admin.reviews.moderate', $review) }}">
                                    @csrf
                                    @method('patch')
                                    <input type="hidden" name="moderation_status" value="approved">
                                    <button class="btn" type="submit">Одобрить</button>
                                </form>
                            @endif
                            @if ($review->isPending())
                                <form method="post" action="{{ route('admin.reviews.moderate', $review) }}">
                                    @csrf
                                    @method('patch')
                                    <input type="hidden" name="moderation_status" value="rejected">
                                    <button class="btn btn-line" type="submit">Отклонить</button>
                                </form>
                            @endif
                            <form method="post" action="{{ route('admin.reviews.destroy', $review) }}" onsubmit="return confirm('Удалить отзыв?')">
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
                    <td colspan="7" class="muted">Отзывов пока нет</td>
                </tr>
            @endforelse
            </tbody>
        </table>

        <x-pager :paginator="$reviews" />
    </div>
@endsection

@push('scripts')
<script>
(() => {
  const boxes = () => [...document.querySelectorAll('[data-review-check]')];
  const master = document.getElementById('review-check-all');
  const bar = document.getElementById('bulk-bar');
  const count = document.getElementById('bulk-count');

  function sync() {
    const selected = boxes().filter((item) => item.checked);
    if (master) {
      master.checked = boxes().length > 0 && selected.length === boxes().length;
      master.indeterminate = selected.length > 0 && selected.length < boxes().length;
    }
    if (bar) bar.hidden = selected.length === 0;
    if (count) count.textContent = String(selected.length);
  }

  master?.addEventListener('change', () => {
    boxes().forEach((item) => { item.checked = master.checked; });
    sync();
  });
  document.addEventListener('change', (event) => {
    if (event.target.matches('[data-review-check]')) sync();
  });
  sync();
})();
</script>
@endpush
