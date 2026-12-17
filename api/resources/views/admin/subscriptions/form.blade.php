@extends('admin.layout')

@section('title', $subscription->exists ? 'Подписка' : 'Новая подписка')

@section('actions')
    <a class="btn btn-line" href="{{ route('admin.subscriptions.index') }}">К списку</a>
@endsection

@section('content')
    <form class="form-card form-wide" method="post" action="{{ $subscription->exists ? route('admin.subscriptions.update', $subscription) : route('admin.subscriptions.store') }}" id="subscription-form">
        @csrf
        @if ($subscription->exists)
            @method('put')
        @endif

        <p class="form-legend">Назначение</p>
        <p class="muted" style="margin: -0.35rem 0 0.85rem; font-size: 0.8rem;">
            План с «выделенным размещением» поднимает в каталоге только услуги выбранного поставщика.
            Если у поставщика 0 услуг — на сайте ничего не изменится. Либо отметьте услугу галочкой «В топ каталога».
        </p>
        <div class="i18n-grid">
            <label>
                Поставщик
                <select name="vendor_id" required data-search-select data-search-placeholder="Найти поставщика">
                    <option value="">Выберите</option>
                    @foreach ($vendors as $vendor)
                        <option value="{{ $vendor->id }}" @selected((string) old('vendor_id', $subscription->vendor_id) === (string) $vendor->id)>
                            {{ $vendor->name }}{{ $vendor->email ? ' · '.$vendor->email : '' }} · услуг: {{ $vendor->services_count ?? $vendor->services()->count() }}
                        </option>
                    @endforeach
                </select>
            </label>
            <label>
                План
                <select name="subscription_plan_id" id="subscription_plan_id" required>
                    <option value="">Выберите</option>
                    @foreach ($plans as $plan)
                        <option
                            value="{{ $plan->id }}"
                            data-price="{{ $plan->price }}"
                            data-days="{{ $plan->duration_days }}"
                            @selected((string) old('subscription_plan_id', $subscription->subscription_plan_id) === (string) $plan->id)
                        >{{ $plan->name }} · {{ $plan->priceLabel() }} · {{ $plan->durationLabel() }}</option>
                    @endforeach
                </select>
            </label>
            @if ($subscription->exists)
                <label>
                    Статус
                    <select name="status" required>
                        @foreach (\App\Models\Subscription::STATUS_LABELS as $value => $label)
                            <option value="{{ $value }}" @selected(old('status', $subscription->status) === $value)>{{ $label }}</option>
                        @endforeach
                    </select>
                </label>
            @endif
        </div>

        <p class="form-legend">Срок и оплата</p>
        <div class="i18n-grid">
            <label>
                Начало
                <input type="date" name="starts_at" id="starts_at" required value="{{ old('starts_at', $subscription->starts_at?->toDateString()) }}">
            </label>
            <label>
                Окончание
                <input type="date" name="expires_at" id="expires_at" required value="{{ old('expires_at', $subscription->expires_at?->toDateString()) }}">
            </label>
            <label>
                Сумма, сум
                <input type="number" name="amount_paid" id="amount_paid" min="0" required value="{{ old('amount_paid', $subscription->amount_paid) }}">
            </label>
        </div>
        <div class="i18n-grid">
            <label>
                Способ оплаты
                <select name="payment_method">
                    <option value="">Не указан</option>
                    @foreach (\App\Models\Subscription::PAYMENT_METHODS as $value => $label)
                        <option value="{{ $value }}" @selected(old('payment_method', $subscription->payment_method) === $value)>{{ $label }}</option>
                    @endforeach
                </select>
            </label>
            <label class="span-2">
                Номер платежа / ссылка
                <input name="payment_reference" value="{{ old('payment_reference', $subscription->payment_reference) }}" placeholder="PAYME123 или ссылка">
            </label>
        </div>
        <label>
            Заметки
            <textarea name="notes" rows="4">{{ old('notes', $subscription->notes) }}</textarea>
        </label>

        @if ($errors->any())
            <p class="error">{{ $errors->first() }}</p>
        @endif

        <button class="btn btn-full" type="submit">{{ $subscription->exists ? 'Сохранить' : 'Создать подписку' }}</button>
    </form>
    <script>
    (() => {
      const plan = document.getElementById('subscription_plan_id');
      const amount = document.getElementById('amount_paid');
      const starts = document.getElementById('starts_at');
      const expires = document.getElementById('expires_at');
      const existing = {{ $subscription->exists ? 'true' : 'false' }};

      function fillFromPlan() {
        const option = plan?.selectedOptions?.[0];
        if (!option?.value) return;
        const price = option.dataset.price;
        const days = Number(option.dataset.days || 0);
        if (!existing && price) amount.value = price;
        if (starts.value && days > 0) {
          const date = new Date(starts.value + 'T12:00:00');
          date.setDate(date.getDate() + days);
          expires.value = date.toISOString().slice(0, 10);
        }
      }

      plan?.addEventListener('change', fillFromPlan);
      starts?.addEventListener('change', fillFromPlan);
      if (!existing) fillFromPlan();
    })();
    </script>
@endsection
