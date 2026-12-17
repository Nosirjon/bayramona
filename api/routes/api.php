<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CategoryController;
use App\Http\Controllers\Api\CityController;
use App\Http\Controllers\Api\EventTypeController;
use App\Http\Controllers\Api\InvitationController;
use App\Http\Controllers\Api\InvitationTemplateController;
use App\Http\Controllers\Api\OrderController;
use App\Http\Controllers\Api\PushDeviceController;
use App\Http\Controllers\Api\ReviewController;
use App\Http\Controllers\Api\ServiceController;
use App\Http\Controllers\Api\SubscriptionController;
use App\Http\Controllers\Api\ServiceAvailabilityController;
use App\Http\Controllers\Api\VendorController;
use App\Http\Controllers\Api\VendorCrm\CalendarController as VendorCrmCalendarController;
use App\Http\Controllers\Api\VendorCrm\ClientsController as VendorCrmClientsController;
use App\Http\Controllers\Api\VendorCrm\ExpensesController as VendorCrmExpensesController;
use App\Http\Controllers\Api\VendorCrm\FinanceController as VendorCrmFinanceController;
use App\Http\Controllers\Api\VendorCrm\OrdersController as VendorCrmOrdersController;
use App\Http\Controllers\Api\VendorCrm\OverviewController as VendorCrmOverviewController;
use App\Http\Controllers\Api\VendorServiceController;
use Illuminate\Support\Facades\Route;

/*
| Shared JSON API for Next.js and iOS/Android.
| Auth: Authorization: Bearer <token>
| Locale: X-Locale: ru|uz|en  or Accept-Language
| Client: platform=web|ios|android and optional device_name on login/verify/register
*/

$auth = function () {
    Route::post('login', [AuthController::class, 'login'])->middleware('throttle:auth-login');
    Route::post('sms/send', [AuthController::class, 'sendSms'])->middleware('throttle:sms-send');
    Route::post('sms/verify', [AuthController::class, 'verifySms'])->middleware('throttle:auth-login');
    Route::post('sms/register', [AuthController::class, 'registerSms'])->middleware('throttle:auth-login');

    Route::middleware(['auth:sanctum', 'active'])->group(function () {
        Route::get('me', [AuthController::class, 'me']);
        Route::patch('me', [AuthController::class, 'updateMe']);
        Route::delete('me', [AuthController::class, 'destroyMe']);
        Route::post('logout', [AuthController::class, 'logout']);
        Route::post('logout-all', [AuthController::class, 'logoutAll']);
    });
};

Route::prefix('v1/auth')->group($auth);
Route::prefix('auth')->group($auth);

Route::prefix('v1')->group(function () {
    Route::get('categories', [CategoryController::class, 'index']);
    Route::get('categories/{slug}', [CategoryController::class, 'show']);
    Route::get('event-types', [EventTypeController::class, 'index']);
    Route::get('invitation-templates', [InvitationTemplateController::class, 'index']);
    Route::get('cities', [CityController::class, 'index']);
    Route::get('services', [ServiceController::class, 'index']);
    Route::get('services/{slug}', [ServiceController::class, 'show']);
    Route::get('services/{slug}/availability', ServiceAvailabilityController::class);
    Route::get('vendors/{slug}', [VendorController::class, 'show']);
    Route::post('services/{slug}/view', [ServiceController::class, 'view'])->middleware('throttle:service-view');
    Route::get('services/{slug}/reviews', [ReviewController::class, 'index']);
    Route::post('services/{slug}/reviews', [ReviewController::class, 'store'])->middleware(['auth:sanctum', 'active']);
    Route::get('subscription-plans', [SubscriptionController::class, 'plans']);
    Route::post('services/{slug}/orders', [OrderController::class, 'store'])->middleware('throttle:bookings');
    Route::get('leads/{vendor}', [\App\Http\Controllers\Api\LeadController::class, 'show']);
    Route::post('leads/{vendor}', [\App\Http\Controllers\Api\LeadController::class, 'store'])->middleware('throttle:bookings');
    Route::get('invitations/{slug}', [InvitationController::class, 'show']);
    Route::post('invitations/{slug}/rsvp', [InvitationController::class, 'rsvp'])->middleware('throttle:bookings');

    Route::middleware(['auth:sanctum', 'active'])->group(function () {
        Route::put('push-device', [PushDeviceController::class, 'update']);
        Route::get('orders', [OrderController::class, 'index']);
        Route::get('orders/{order}', [OrderController::class, 'show']);
        Route::patch('orders/{order}', [OrderController::class, 'update']);
        Route::get('subscriptions', [SubscriptionController::class, 'index']);
        Route::post('subscription-plans/{slug}/subscribe', [SubscriptionController::class, 'subscribe']);
        Route::patch('subscriptions/{subscription}/cancel', [SubscriptionController::class, 'cancel']);
        Route::patch('subscriptions/{subscription}/renew', [SubscriptionController::class, 'renew']);
        Route::get('vendor/services', [VendorServiceController::class, 'index']);
        Route::post('vendor/services', [VendorServiceController::class, 'store']);
        Route::get('vendor/services/{slug}', [VendorServiceController::class, 'show']);
        Route::put('vendor/services/{slug}', [VendorServiceController::class, 'update']);
        Route::post('vendor/services/{slug}', [VendorServiceController::class, 'update']);
        Route::patch('vendor/services/{slug}/feature', [VendorServiceController::class, 'feature']);
        Route::delete('vendor/services/{slug}', [VendorServiceController::class, 'destroy']);
        Route::get('vendor/crm/overview', VendorCrmOverviewController::class);
        Route::get('vendor/crm/profiles', \App\Http\Controllers\Api\VendorCrm\ProfilesController::class);
        Route::put('vendor/crm/types', [\App\Http\Controllers\Api\VendorCrm\ProfilesController::class, 'update']);
        Route::get('vendor/crm/calendar', [VendorCrmCalendarController::class, 'index']);
        Route::post('vendor/crm/calendar/block', [VendorCrmCalendarController::class, 'block']);
        Route::post('vendor/crm/calendar/unblock', [VendorCrmCalendarController::class, 'unblock']);
        Route::get('vendor/crm/clients', VendorCrmClientsController::class);
        Route::get('vendor/crm/finance', VendorCrmFinanceController::class);
        Route::get('vendor/crm/expenses', [VendorCrmExpensesController::class, 'index']);
        Route::post('vendor/crm/expenses', [VendorCrmExpensesController::class, 'store']);
        Route::delete('vendor/crm/expenses/{expense}', [VendorCrmExpensesController::class, 'destroy']);
        Route::post('vendor/crm/orders', [VendorCrmOrdersController::class, 'store']);
        Route::get('vendor/crm/conflicts', \App\Http\Controllers\Api\VendorCrm\ConflictsController::class);
        Route::get('vendor/crm/analytics', \App\Http\Controllers\Api\VendorCrm\AnalyticsController::class);
        Route::get('invitations', [InvitationController::class, 'index']);
        Route::post('invitations', [InvitationController::class, 'store']);
        Route::post('invitations/upload', [InvitationController::class, 'upload'])->middleware('throttle:uploads');
        Route::post('invitations/upload-audio', [InvitationController::class, 'uploadAudio'])->middleware('throttle:uploads');
        Route::put('invitations/{slug}', [InvitationController::class, 'update']);
        Route::delete('invitations/{slug}', [InvitationController::class, 'destroy']);
        Route::get('invitations/{slug}/rsvps', [InvitationController::class, 'rsvps']);
    });
});
