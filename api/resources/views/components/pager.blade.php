@props(['paginator'])

@if ($paginator->total() > 0)
    <nav class="pager" aria-label="Страницы">
        <p class="pager-meta">{{ $paginator->firstItem() }}–{{ $paginator->lastItem() }} из {{ $paginator->total() }}</p>
        @if ($paginator->hasPages())
            @php
                $current = $paginator->currentPage();
                $last = $paginator->lastPage();
                $start = max(1, $current - 2);
                $end = min($last, $current + 2);
                if ($end - $start < 4) {
                    $start = max(1, $end - 4);
                    $end = min($last, $start + 4);
                }
            @endphp
            <div class="pager-pages">
                @if ($paginator->onFirstPage())
                    <span class="pager-btn is-disabled">Назад</span>
                @else
                    <a class="pager-btn" href="{{ $paginator->previousPageUrl() }}">Назад</a>
                @endif

                @if ($start > 1)
                    <a class="pager-btn" href="{{ $paginator->url(1) }}">1</a>
                    @if ($start > 2)
                        <span class="pager-gap">…</span>
                    @endif
                @endif

                @for ($page = $start; $page <= $end; $page++)
                    @if ($page === $current)
                        <span class="pager-btn is-on" aria-current="page">{{ $page }}</span>
                    @else
                        <a class="pager-btn" href="{{ $paginator->url($page) }}">{{ $page }}</a>
                    @endif
                @endfor

                @if ($end < $last)
                    @if ($end < $last - 1)
                        <span class="pager-gap">…</span>
                    @endif
                    <a class="pager-btn" href="{{ $paginator->url($last) }}">{{ $last }}</a>
                @endif

                @if ($paginator->hasMorePages())
                    <a class="pager-btn" href="{{ $paginator->nextPageUrl() }}">Дальше</a>
                @else
                    <span class="pager-btn is-disabled">Дальше</span>
                @endif
            </div>
        @endif
    </nav>
@endif
