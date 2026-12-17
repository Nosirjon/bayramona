@extends('admin.layout')

@section('title', 'Обзор')

@section('content')
    <div class="stats">
        <article class="stat"><span class="muted">Пользователи</span><b>{{ $usersCount }}</b></article>
        <article class="stat"><span class="muted">Клиенты</span><b>{{ $clientsCount }}</b></article>
        <article class="stat"><span class="muted">Поставщики</span><b>{{ $vendorsCount }}</b></article>
        <article class="stat"><span class="muted">Админы</span><b>{{ $adminsCount }}</b></article>
        <article class="stat"><span class="muted">Категории</span><b>{{ $categoriesCount }}</b></article>
        <article class="stat"><span class="muted">Услуги</span><b>{{ $servicesCount }}</b></article>
        <a class="stat" href="{{ route('admin.services.index', ['status' => 'pending']) }}"><span class="muted">Услуги на модерации</span><b>{{ $pendingCount }}</b></a>
        <a class="stat" href="{{ route('admin.reviews.index', ['status' => 'pending']) }}"><span class="muted">Отзывы на модерации</span><b>{{ $pendingReviews }}</b></a>
        <a class="stat" href="{{ route('admin.orders.index') }}"><span class="muted">Заказы</span><b>{{ $ordersCount }}</b></a>
        <a class="stat" href="{{ route('admin.orders.index', ['status' => 'pending']) }}"><span class="muted">Заявки без ответа</span><b>{{ $pendingOrders }}</b></a>
        <a class="stat" href="{{ route('admin.packages.index') }}"><span class="muted">Пакеты конструктора</span><b>{{ $packagesCount }}</b></a>
        <a class="stat" href="{{ route('admin.packages.index', ['source' => 'help']) }}"><span class="muted">Заявки на подбор</span><b>{{ $helpPackages }}</b></a>
        <a class="stat" href="{{ route('admin.subscriptions.index', ['status' => 'active']) }}"><span class="muted">Активные подписки</span><b>{{ $activeSubscriptions }}</b></a>
    </div>
    <p class="muted" style="margin-top: 1.25rem; font-size: 0.82rem;">На /ru/services попадают только одобренные услуги — вместе с обложкой и галереей. Отзывы тоже выходят после модерации.</p>
@endsection
