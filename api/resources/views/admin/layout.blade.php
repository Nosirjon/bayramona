<!DOCTYPE html>
<html lang="ru">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>@yield('title', 'Админка') · Bayramona</title>
    <link rel="icon" href="{{ asset('favicon.svg') }}" type="image/svg+xml">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="{{ asset('css/admin.css') }}?v=24">
</head>
<body>
<div class="shell">
    <aside class="side">
        <a class="brand-logo" href="{{ route('admin.dashboard') }}">
            <img src="{{ asset('logo-white.svg') }}" alt="Bayramona" width="160" height="40">
        </a>
        <nav>
            <a href="{{ route('admin.dashboard') }}" class="{{ request()->routeIs('admin.dashboard') ? 'active' : '' }}">
                <x-icon name="layout-grid" />
                Обзор
            </a>
            <a href="{{ route('admin.users.index') }}" class="{{ request()->routeIs('admin.users.*') ? 'active' : '' }}">
                <x-icon name="users" />
                Пользователи
            </a>
            <p class="nav-label">Услуги и контент</p>
            <a href="{{ route('admin.categories.index') }}" class="{{ request()->routeIs('admin.categories.*') ? 'active' : '' }}">
                <x-icon name="tag" />
                Категории
            </a>
            <a href="{{ route('admin.event-types.index') }}" class="{{ request()->routeIs('admin.event-types.*') ? 'active' : '' }}">
                <x-icon name="star" />
                Типы торжеств
            </a>
            <a href="{{ route('admin.crm-profiles.index') }}" class="{{ request()->routeIs('admin.crm-profiles.*') ? 'active' : '' }}">
                <x-icon name="clipboard" />
                CRM-профили
            </a>
            <a href="{{ route('admin.invitation-templates.index') }}" class="{{ request()->routeIs('admin.invitation-templates.*') ? 'active' : '' }}">
                <x-icon name="smartphone" />
                Стили приглашений
            </a>
            <a href="{{ route('admin.cities.index') }}" class="{{ request()->routeIs('admin.cities.*') ? 'active' : '' }}">
                <x-icon name="map-pin" />
                Города
            </a>
            <a href="{{ route('admin.services.index') }}" class="{{ request()->routeIs('admin.services.*') ? 'active' : '' }}">
                <x-icon name="briefcase" />
                Услуги
            </a>
            <a href="{{ route('admin.vendors.index') }}" class="{{ request()->routeIs('admin.vendors.*') ? 'active' : '' }}">
                <x-icon name="store" />
                Поставщики
            </a>
            <a href="{{ route('admin.reviews.index') }}" class="{{ request()->routeIs('admin.reviews.*') ? 'active' : '' }}">
                <x-icon name="star" />
                Отзывы
            </a>
            <a href="{{ route('admin.orders.index') }}" class="{{ request()->routeIs('admin.orders.*') ? 'active' : '' }}">
                <x-icon name="clipboard" />
                Заказы
            </a>
            <a href="{{ route('admin.packages.index') }}" class="{{ request()->routeIs('admin.packages.*') ? 'active' : '' }}">
                <x-icon name="layout-grid" />
                Пакеты
            </a>
            <p class="nav-label">Биллинг</p>
            <a href="{{ route('admin.subscriptions.index') }}" class="{{ request()->routeIs('admin.subscriptions.*') ? 'active' : '' }}">
                <x-icon name="credit-card" />
                Подписки
            </a>
            <a href="{{ route('admin.subscription-plans.index') }}" class="{{ request()->routeIs('admin.subscription-plans.*') ? 'active' : '' }}">
                <x-icon name="tag" />
                Планы
            </a>
        </nav>
        <div class="side-user">
            <span>{{ auth()->user()->name }}</span>
            <form method="post" action="{{ route('admin.logout') }}">
                @csrf
                <button class="btn-icon" type="submit" title="Выйти" aria-label="Выйти">
                    <x-icon name="log-out" />
                </button>
            </form>
        </div>
    </aside>
    <div class="workspace">
        <main class="main">
            <div class="top">
                <h1>@yield('title')</h1>
                <div class="top-actions">@yield('actions')</div>
            </div>
            @if (session('status'))
                <p class="flash">{{ session('status') }}</p>
            @endif
            @if (session('error'))
                <p class="flash flash-error">{{ session('error') }}</p>
            @endif
            @yield('content')
        </main>
    </div>
</div>
<script src="{{ asset('js/admin.js') }}?v=1"></script>
@stack('scripts')
</body>
</html>
