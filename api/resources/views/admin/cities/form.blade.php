@extends('admin.layout')

@section('title', $city->exists ? $city->nameRu() : 'Новый город')

@section('actions')
    <a class="btn btn-line" href="{{ route('admin.cities.index') }}">К списку</a>
@endsection

@section('content')
    <form class="form-card form-wide" method="post" action="{{ $city->exists ? route('admin.cities.update', $city) : route('admin.cities.store') }}">
        @csrf
        @if ($city->exists)
            @method('put')
        @endif

        <p class="form-legend">Название</p>
        <div class="i18n-grid">
            <label>
                Русский
                <input name="name[ru]" value="{{ old('name.ru', $city->name['ru'] ?? '') }}" required>
            </label>
            <label>
                O‘zbekcha
                <input name="name[uz]" value="{{ old('name.uz', $city->name['uz'] ?? '') }}" required>
            </label>
            <label>
                English
                <input name="name[en]" value="{{ old('name.en', $city->name['en'] ?? '') }}" required>
            </label>
        </div>

        <div class="i18n-grid">
            <label>
                Slug
                <input name="slug" value="{{ old('slug', $city->slug) }}" placeholder="tashkent">
            </label>
            <label>
                Порядок
                <input type="number" name="sort_order" min="0" value="{{ old('sort_order', $city->sort_order) }}">
            </label>
        </div>

        <p class="form-legend">Координаты для определения города по геолокации</p>
        <div class="i18n-grid">
            <label>
                Широта
                <input name="latitude" inputmode="decimal" value="{{ old('latitude', $city->latitude) }}" placeholder="41.3111">
            </label>
            <label>
                Долгота
                <input name="longitude" inputmode="decimal" value="{{ old('longitude', $city->longitude) }}" placeholder="69.2797">
            </label>
        </div>

        <label class="check">
            <input type="checkbox" name="is_active" value="1" @checked(old('is_active', $city->is_active))>
            Показывать на сайте
        </label>

        @if ($errors->any())
            <p class="error">{{ $errors->first() }}</p>
        @endif

        <button class="btn btn-full" type="submit">Сохранить</button>
    </form>
@endsection
