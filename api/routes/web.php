<?php

use App\Http\Controllers\Admin\AuthController;
use App\Http\Controllers\Admin\CategoryController;
use App\Http\Controllers\Admin\CityController;
use App\Http\Controllers\Admin\CrmProfileController;
use App\Http\Controllers\Admin\DashboardController;
use App\Http\Controllers\Admin\EventTypeController;
use App\Http\Controllers\Admin\InvitationTemplateController;
use App\Http\Controllers\Admin\OrderController;
use App\Http\Controllers\Admin\PackageController;
use App\Http\Controllers\Admin\ReviewController;
use App\Http\Controllers\Admin\ServiceController;
use App\Http\Controllers\Admin\SubscriptionController;
use App\Http\Controllers\Admin\SubscriptionPlanController;
use App\Http\Controllers\Admin\UserController;
use App\Http\Controllers\Admin\VendorController;
use Illuminate\Support\Facades\Route;

Route::get('/', fn () => redirect()->route('admin.dashboard'));

Route::prefix('ru')->name('admin.')->group(function () {
    Route::middleware('guest')->group(function () {
        Route::get('login', [AuthController::class, 'create'])->name('login');
        Route::post('login', [AuthController::class, 'store'])->name('login.store');
    });

    Route::middleware(['auth', 'admin'])->group(function () {
        Route::post('logout', [AuthController::class, 'destroy'])->name('logout');
        Route::get('/', DashboardController::class)->name('dashboard');
        Route::get('users', [UserController::class, 'index'])->name('users.index');
        Route::get('users/{user}/edit', [UserController::class, 'edit'])->name('users.edit');
        Route::put('users/{user}', [UserController::class, 'update'])->name('users.update');
        Route::patch('users/{user}/toggle', [UserController::class, 'toggle'])->name('users.toggle');
        Route::get('categories', [CategoryController::class, 'index'])->name('categories.index');
        Route::get('categories/create', [CategoryController::class, 'create'])->name('categories.create');
        Route::post('categories', [CategoryController::class, 'store'])->name('categories.store');
        Route::get('categories/{category}/edit', [CategoryController::class, 'edit'])->name('categories.edit');
        Route::put('categories/{category}', [CategoryController::class, 'update'])->name('categories.update');
        Route::patch('categories/{category}/toggle', [CategoryController::class, 'toggle'])->name('categories.toggle');
        Route::delete('categories/{category}', [CategoryController::class, 'destroy'])->name('categories.destroy');
        Route::get('event-types', [EventTypeController::class, 'index'])->name('event-types.index');
        Route::get('event-types/create', [EventTypeController::class, 'create'])->name('event-types.create');
        Route::post('event-types', [EventTypeController::class, 'store'])->name('event-types.store');
        Route::get('event-types/{event_type}/edit', [EventTypeController::class, 'edit'])->name('event-types.edit');
        Route::put('event-types/{event_type}', [EventTypeController::class, 'update'])->name('event-types.update');
        Route::patch('event-types/{event_type}/toggle', [EventTypeController::class, 'toggle'])->name('event-types.toggle');
        Route::delete('event-types/{event_type}', [EventTypeController::class, 'destroy'])->name('event-types.destroy');
        Route::get('crm-profiles', [CrmProfileController::class, 'index'])->name('crm-profiles.index');
        Route::get('crm-profiles/{crm_profile}/edit', [CrmProfileController::class, 'edit'])->name('crm-profiles.edit');
        Route::put('crm-profiles/{crm_profile}', [CrmProfileController::class, 'update'])->name('crm-profiles.update');
        Route::patch('crm-profiles/{crm_profile}/toggle', [CrmProfileController::class, 'toggle'])->name('crm-profiles.toggle');
        Route::get('invitation-templates', [InvitationTemplateController::class, 'index'])->name('invitation-templates.index');
        Route::get('invitation-templates/{invitation_template}/edit', [InvitationTemplateController::class, 'edit'])->name('invitation-templates.edit');
        Route::put('invitation-templates/{invitation_template}', [InvitationTemplateController::class, 'update'])->name('invitation-templates.update');
        Route::patch('invitation-templates/{invitation_template}/toggle', [InvitationTemplateController::class, 'toggle'])->name('invitation-templates.toggle');
        Route::get('cities', [CityController::class, 'index'])->name('cities.index');
        Route::get('cities/create', [CityController::class, 'create'])->name('cities.create');
        Route::post('cities', [CityController::class, 'store'])->name('cities.store');
        Route::get('cities/{city}/edit', [CityController::class, 'edit'])->name('cities.edit');
        Route::put('cities/{city}', [CityController::class, 'update'])->name('cities.update');
        Route::patch('cities/{city}/toggle', [CityController::class, 'toggle'])->name('cities.toggle');
        Route::delete('cities/{city}', [CityController::class, 'destroy'])->name('cities.destroy');
        Route::get('services', [ServiceController::class, 'index'])->name('services.index');
        Route::get('services/create', [ServiceController::class, 'create'])->name('services.create');
        Route::post('services', [ServiceController::class, 'store'])->name('services.store');
        Route::get('services/{service}/edit', [ServiceController::class, 'edit'])->name('services.edit');
        Route::put('services/{service}', [ServiceController::class, 'update'])->name('services.update');
        Route::post('services/{service}/images', [ServiceController::class, 'storeImage'])->name('services.images.store');
        Route::delete('services/{service}/images', [ServiceController::class, 'destroyImage'])->name('services.images.destroy');
        Route::put('services/{service}/images/order', [ServiceController::class, 'reorderImages'])->name('services.images.reorder');
        Route::post('services/{service}/videos', [ServiceController::class, 'storeVideo'])->name('services.videos.store');
        Route::delete('services/{service}/videos', [ServiceController::class, 'destroyVideo'])->name('services.videos.destroy');
        Route::patch('services/{service}/toggle', [ServiceController::class, 'toggle'])->name('services.toggle');
        Route::patch('services/{service}/moderate', [ServiceController::class, 'moderate'])->name('services.moderate');
        Route::delete('services/{service}', [ServiceController::class, 'destroy'])->name('services.destroy');
        Route::get('vendors', [VendorController::class, 'index'])->name('vendors.index');
        Route::get('vendors/create', [VendorController::class, 'create'])->name('vendors.create');
        Route::post('vendors', [VendorController::class, 'store'])->name('vendors.store');
        Route::get('vendors/{vendor}/edit', [VendorController::class, 'edit'])->name('vendors.edit');
        Route::put('vendors/{vendor}', [VendorController::class, 'update'])->name('vendors.update');
        Route::patch('vendors/{vendor}/toggle', [VendorController::class, 'toggle'])->name('vendors.toggle');
        Route::delete('vendors/{vendor}', [VendorController::class, 'destroy'])->name('vendors.destroy');
        Route::get('reviews', [ReviewController::class, 'index'])->name('reviews.index');
        Route::patch('reviews/bulk', [ReviewController::class, 'bulk'])->name('reviews.bulk');
        Route::post('reviews/approve-pending', [ReviewController::class, 'approvePending'])->name('reviews.approve-pending');
        Route::patch('reviews/{review}/moderate', [ReviewController::class, 'moderate'])->name('reviews.moderate');
        Route::delete('reviews/{review}', [ReviewController::class, 'destroy'])->name('reviews.destroy');
        Route::get('orders', [OrderController::class, 'index'])->name('orders.index');
        Route::get('orders/{order}', [OrderController::class, 'show'])->name('orders.show');
        Route::patch('orders/{order}', [OrderController::class, 'update'])->name('orders.update');
        Route::post('orders/{order}/comments', [OrderController::class, 'comment'])->name('orders.comment');
        Route::get('packages', [PackageController::class, 'index'])->name('packages.index');
        Route::get('packages/{code}', [PackageController::class, 'show'])->name('packages.show')->where('code', 'PK-[A-Za-z0-9]+');
        Route::get('subscriptions', [SubscriptionController::class, 'index'])->name('subscriptions.index');
        Route::get('subscriptions/create', [SubscriptionController::class, 'create'])->name('subscriptions.create');
        Route::post('subscriptions', [SubscriptionController::class, 'store'])->name('subscriptions.store');
        Route::get('subscriptions/{subscription}', [SubscriptionController::class, 'show'])->name('subscriptions.show');
        Route::get('subscriptions/{subscription}/edit', [SubscriptionController::class, 'edit'])->name('subscriptions.edit');
        Route::put('subscriptions/{subscription}', [SubscriptionController::class, 'update'])->name('subscriptions.update');
        Route::delete('subscriptions/{subscription}', [SubscriptionController::class, 'destroy'])->name('subscriptions.destroy');
        Route::patch('subscriptions/{subscription}/activate', [SubscriptionController::class, 'activate'])->name('subscriptions.activate');
        Route::patch('subscriptions/{subscription}/cancel', [SubscriptionController::class, 'cancel'])->name('subscriptions.cancel');
        Route::patch('subscriptions/{subscription}/expire', [SubscriptionController::class, 'expire'])->name('subscriptions.expire');
        Route::get('subscription-plans', [SubscriptionPlanController::class, 'index'])->name('subscription-plans.index');
        Route::get('subscription-plans/create', [SubscriptionPlanController::class, 'create'])->name('subscription-plans.create');
        Route::post('subscription-plans', [SubscriptionPlanController::class, 'store'])->name('subscription-plans.store');
        Route::get('subscription-plans/{subscription_plan}/edit', [SubscriptionPlanController::class, 'edit'])->name('subscription-plans.edit');
        Route::put('subscription-plans/{subscription_plan}', [SubscriptionPlanController::class, 'update'])->name('subscription-plans.update');
        Route::patch('subscription-plans/{subscription_plan}/toggle', [SubscriptionPlanController::class, 'toggle'])->name('subscription-plans.toggle');
        Route::delete('subscription-plans/{subscription_plan}', [SubscriptionPlanController::class, 'destroy'])->name('subscription-plans.destroy');
    });
});

foreach (['uz', 'en'] as $locale) {
    Route::any('/'.$locale.'/{path?}', function (?string $path = null) {
        $suffix = trim((string) $path, '/');

        return redirect('/ru'.($suffix !== '' ? '/'.$suffix : ''));
    })->where('path', '.*');
}

Route::any('/admin/{path?}', function (?string $path = null) {
    $suffix = trim((string) $path, '/');

    return redirect('/ru'.($suffix !== '' ? '/'.$suffix : ''));
})->where('path', '.*');
