<!DOCTYPE html>
<html lang="ru">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Вход в админку · Bayramona</title>
    <link rel="icon" href="{{ asset('favicon.svg') }}" type="image/svg+xml">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="{{ asset('css/admin.css') }}?v=10">
</head>
<body>
<div class="auth">
    <form class="card" method="post" action="{{ route('admin.login.store') }}">
        @csrf
        <img class="brand-logo" src="{{ asset('logo.svg') }}" alt="Bayramona" width="160" height="40">
        <p class="muted" style="margin: 0.4rem 0 0; font-size: 0.85rem;">Вход в админку</p>
        <label>
            Email
            <input type="email" name="email" value="{{ old('email') }}" required autofocus>
        </label>
        <label>
            Пароль
            <input type="password" name="password" required>
        </label>
        @error('email')
            <p class="error">{{ $message }}</p>
        @enderror
        <button class="btn btn-full" type="submit">Войти</button>
    </form>
</div>
</body>
</html>
