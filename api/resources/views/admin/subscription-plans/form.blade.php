@extends('admin.layout')

@section('title', $plan->exists ? $plan->name : 'Новый план')

@section('actions')
    <a class="btn btn-line" href="{{ route('admin.subscription-plans.index') }}">К списку</a>
@endsection

@section('content')
    <form class="form-card form-wide" method="post" action="{{ $plan->exists ? route('admin.subscription-plans.update', $plan) : route('admin.subscription-plans.store') }}">
        @csrf
        @if ($plan->exists)
            @method('put')
        @endif

        <label>
            Тип тарифа
            <select name="type" required>
                @foreach (\App\Models\SubscriptionPlan::TYPES as $value => $label)
                    <option value="{{ $value }}" @selected(old('type', $plan->type ?: \App\Models\SubscriptionPlan::TYPE_ACCESS) === $value)>{{ $label }}</option>
                @endforeach
            </select>
            <span class="muted" style="display:block;margin-top:0.35rem;font-size:0.74rem;">Кабинет — лимиты услуг/заказов. Топ — отдельная оплата за вывод выбранных услуг вверх каталога.</span>
        </label>
        <label>
            Название
            <input name="name" value="{{ old('name', $plan->name) }}" required>
        </label>
        <label>
            Описание
            <textarea name="description" rows="3">{{ old('description', $plan->description) }}</textarea>
        </label>
        <div class="i18n-grid">
            <label>
                Slug
                <input name="slug" value="{{ old('slug', $plan->slug) }}" placeholder="basic">
            </label>
            <label>
                Цена, сум
                <input type="number" name="price" min="0" required value="{{ old('price', $plan->price) }}">
            </label>
            <label>
                Срок, дней
                <input type="number" name="duration_days" min="1" max="3650" required value="{{ old('duration_days', $plan->duration_days ?: 30) }}">
            </label>
        </div>
        <div class="i18n-grid" style="margin-bottom:0.75rem">
            @foreach ([3 => '3 дня', 7 => '7 дней', 14 => '14 дней', 30 => '30 дней', 365 => '1 год'] as $days => $label)
                <button
                    type="button"
                    class="btn btn-line"
                    onclick="this.form.duration_days.value='{{ $days }}'"
                >{{ $label }}</button>
            @endforeach
        </div>
        <div class="i18n-grid">
            <label>
                Макс. услуг / слотов топа (0 = безлимит)
                <input type="number" name="max_services" min="0" value="{{ old('max_services', $plan->max_services) }}">
            </label>
            <label>
                Заказов в месяц (только кабинет, 0 = безлимит)
                <input type="number" name="max_orders_per_month" min="0" value="{{ old('max_orders_per_month', $plan->max_orders_per_month) }}">
            </label>
            <label>
                Порядок
                <input type="number" name="sort_order" min="0" value="{{ old('sort_order', $plan->sort_order) }}">
            </label>
        </div>
        <label class="check"><input type="checkbox" name="priority_support" value="1" @checked(old('priority_support', $plan->priority_support))> Приоритетная поддержка</label>
        <label class="check"><input type="checkbox" name="analytics_access" value="1" @checked(old('analytics_access', $plan->analytics_access))> Аналитика</label>
        <label class="check"><input type="checkbox" name="is_active" value="1" @checked(old('is_active', $plan->is_active ?? true))> Показывать план</label>

        @if ($errors->any())
            <p class="error">{{ $errors->first() }}</p>
        @endif

        <button class="btn btn-full" type="submit">Сохранить</button>
    </form>
@endsection
