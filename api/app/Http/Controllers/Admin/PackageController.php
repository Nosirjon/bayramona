<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Order;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\View\View;

class PackageController extends Controller
{
    public function index(Request $request): View
    {
        $source = $request->string('source')->toString();
        $q = trim($request->string('q')->toString());

        $codes = Order::query()
            ->whereNotNull('package_code')
            ->when(
                in_array($source, [Order::SOURCE_CONSTRUCTOR, Order::SOURCE_HELP], true),
                fn ($query) => $query->where('source', $source)
            )
            ->when($q !== '', function ($query) use ($q) {
                $query->where(function ($inner) use ($q) {
                    $inner->where('package_code', 'like', "%{$q}%")
                        ->orWhere('client_name', 'like', "%{$q}%")
                        ->orWhere('client_phone', 'like', "%{$q}%")
                        ->orWhere('number', 'like', "%{$q}%");
                });
            })
            ->select('package_code')
            ->selectRaw('MAX(created_at) as latest_at')
            ->groupBy('package_code')
            ->orderByDesc('latest_at')
            ->limit(100)
            ->pluck('package_code');

        $orders = Order::query()
            ->with(['service', 'vendor'])
            ->whereIn('package_code', $codes)
            ->latest()
            ->get()
            ->groupBy('package_code');

        /** @var Collection<int, array{code: string, orders: Collection<int, Order>, head: Order}> $packages */
        $packages = $codes->map(function (string $code) use ($orders) {
            $items = $orders->get($code, collect())->values();

            return [
                'code' => $code,
                'orders' => $items,
                'head' => $items->first(),
            ];
        })->filter(fn (array $row) => $row['head'] !== null)->values();

        $attention = $packages
            ->map(function (array $row) {
                $pending = $row['orders']->where('status', Order::STATUS_PENDING)->count();

                return $pending > 0
                    ? [...$row, 'pending' => $pending]
                    : null;
            })
            ->filter()
            ->take(6)
            ->values();

        return view('admin.packages.index', [
            'packages' => $packages,
            'attention' => $attention,
            'stats' => [
                'total' => Order::query()->whereNotNull('package_code')->distinct()->count('package_code'),
                'constructor' => Order::query()->where('source', Order::SOURCE_CONSTRUCTOR)->whereNotNull('package_code')->distinct()->count('package_code'),
                'help' => Order::query()->where('source', Order::SOURCE_HELP)->whereNotNull('package_code')->distinct()->count('package_code'),
                'pending' => Order::query()
                    ->whereNotNull('package_code')
                    ->where('status', Order::STATUS_PENDING)
                    ->distinct()
                    ->count('package_code'),
            ],
        ]);
    }

    public function show(string $code): View
    {
        $packageCode = strtoupper(trim($code));
        $orders = Order::query()
            ->with(['service', 'vendor', 'user'])
            ->where('package_code', $packageCode)
            ->latest()
            ->get();

        abort_if($orders->isEmpty(), 404);

        $head = $orders->first();

        return view('admin.packages.show', [
            'code' => $packageCode,
            'orders' => $orders,
            'head' => $head,
            'totalAmount' => $orders->sum('total_amount'),
            'pendingCount' => $orders->where('status', Order::STATUS_PENDING)->count(),
        ]);
    }
}
