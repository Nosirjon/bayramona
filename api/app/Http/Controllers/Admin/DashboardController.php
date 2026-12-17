<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\Order;
use App\Models\Review;
use App\Models\Service;
use App\Models\Subscription;
use App\Models\User;
use Illuminate\View\View;

class DashboardController extends Controller
{
    public function __invoke(): View
    {
        return view('admin.dashboard', [
            'usersCount' => User::query()->count(),
            'clientsCount' => User::query()->where('role', User::ROLE_CLIENT)->count(),
            'vendorsCount' => User::query()->where('role', User::ROLE_VENDOR)->count(),
            'adminsCount' => User::query()->where('role', User::ROLE_ADMIN)->count(),
            'categoriesCount' => Category::query()->count(),
            'servicesCount' => Service::query()->count(),
            'pendingCount' => Service::query()->where('moderation_status', Service::MODERATION_PENDING)->count(),
            'pendingReviews' => Review::query()->pending()->count(),
            'ordersCount' => Order::query()->count(),
            'pendingOrders' => Order::query()->where('status', Order::STATUS_PENDING)->count(),
            'packagesCount' => Order::query()->whereNotNull('package_code')->distinct()->count('package_code'),
            'helpPackages' => Order::query()->where('source', Order::SOURCE_HELP)->whereNotNull('package_code')->distinct()->count('package_code'),
            'activeSubscriptions' => Subscription::query()->active()->count(),
        ]);
    }
}
