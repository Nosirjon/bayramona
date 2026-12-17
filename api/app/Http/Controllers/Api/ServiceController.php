<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Service;
use App\Models\Vendor;
use App\Support\ApiResponse;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ServiceController extends Controller
{
    public const DEFAULT_PER_PAGE = 24;

    public const MAX_PER_PAGE = 100;

    public function index(Request $request): JsonResponse
    {
        $perPage = min(self::MAX_PER_PAGE, max(1, (int) $request->query('per_page', self::DEFAULT_PER_PAGE)));
        $page = max(1, (int) $request->query('page', 1));

        $query = Service::query()->active()->with(['vendor', 'category']);
        $this->applyListFilters($query, $request, withCategory: true);
        $this->applySort($query, $request);

        $paginator = $query->paginate($perPage, ['*'], 'page', $page);

        $facetQuery = Service::query()->active();
        $this->applyListFilters($facetQuery, $request, withCategory: false);
        $categoryCounts = $this->categoryCounts($facetQuery);
        $facetTotal = (int) array_sum($categoryCounts);
        $vendorsTotal = (int) Vendor::query()->where('is_active', true)->count();

        return ApiResponse::ok([
            'services' => $paginator->getCollection()->map->toApi()->values(),
            'meta' => [
                'page' => $paginator->currentPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'last_page' => $paginator->lastPage(),
                'has_more' => $paginator->hasMorePages(),
                'facet_total' => $facetTotal,
                'vendors_total' => $vendorsTotal,
                'category_counts' => (object) $categoryCounts,
            ],
        ]);
    }

    public function show(Request $request, string $slug): JsonResponse
    {
        $service = Service::publishedBySlug($slug);

        if (! $service) {
            return ApiResponse::fail('not_found', __('api.not_found'), 404);
        }

        $similar = Service::query()
            ->active()
            ->with(['vendor', 'category'])
            ->where('category_id', $service->category_id)
            ->whereKeyNot($service->id)
            ->orderByRaw(Service::featuredRankSql().' DESC', Service::featuredRankBindings())
            ->orderByDesc('view_count')
            ->limit(3)
            ->get()
            ->map->toApi()
            ->values();

        $reviews = $service->reviews()
            ->approved()
            ->with('user')
            ->latest()
            ->limit(50)
            ->get()
            ->map->toApi()
            ->values();

        $user = $request->user('sanctum');
        $mine = $user
            ? $service->reviews()->with('user')->where('user_id', $user->id)->first()
            : null;

        return ApiResponse::ok([
            'service' => $service->toApi(),
            'similar' => $similar,
            'reviews' => $reviews,
            'breakdown' => $service->reviewBreakdown(),
            'my_review' => $mine?->toApi(true),
        ]);
    }

    public function view(Request $request, string $slug): JsonResponse
    {
        $service = Service::publishedBySlug($slug);

        if (! $service) {
            return ApiResponse::fail('not_found', __('api.not_found'), 404);
        }

        $service->recordView($request);

        return ApiResponse::ok([
            'view_count' => (int) $service->fresh()?->view_count,
        ]);
    }

    /**
     * @param  Builder<Service>  $query
     */
    private function applyListFilters(Builder $query, Request $request, bool $withCategory): void
    {
        if ($q = trim((string) $request->query('q', ''))) {
            $query->where(function ($inner) use ($q) {
                $inner->where('services.slug', 'like', "%{$q}%")
                    ->orWhere('services.title', 'like', "%{$q}%")
                    ->orWhere('services.description', 'like', "%{$q}%")
                    ->orWhere('services.city', 'like', "%{$q}%")
                    ->orWhereHas('vendor', fn ($vendor) => $vendor->where('name', 'like', "%{$q}%"));
            });
        }

        if ($withCategory && ($category = trim((string) $request->query('category', '')))) {
            $query->whereHas('category', function ($builder) use ($category) {
                $builder->where('slug', $category)->orWhere('code', $category);
            });
        }

        if ($city = trim((string) $request->query('city', ''))) {
            $query->where('services.city', $city);
        }
    }

    /**
     * @param  Builder<Service>  $query
     */
    private function applySort(Builder $query, Request $request): void
    {
        $sort = $request->query('sort', 'popular');
        $bindings = Service::featuredRankBindings();
        match ($sort) {
            'price' => $query
                ->orderByRaw(Service::featuredRankSql().' DESC', $bindings)
                ->orderBy('price')
                ->orderByDesc('id'),
            'name' => $query
                ->orderByRaw(Service::featuredRankSql().' DESC', $bindings)
                ->orderByRaw("json_extract(title, '$.ru')")
                ->orderByDesc('id'),
            default => $query
                ->orderByRaw(Service::featuredRankSql().' DESC', $bindings)
                ->orderByDesc('view_count')
                ->orderByDesc('id'),
        };
    }

    /**
     * @param  Builder<Service>  $query
     * @return array<string, int>
     */
    private function categoryCounts(Builder $query): array
    {
        $rows = $query
            ->clone()
            ->reorder()
            ->join('categories', 'categories.id', '=', 'services.category_id')
            ->groupBy('categories.code')
            ->orderBy('categories.code')
            ->get([
                'categories.code as category_code',
                DB::raw('count(*) as aggregate'),
            ]);

        $counts = [];
        foreach ($rows as $row) {
            $counts[(string) $row->category_code] = (int) $row->aggregate;
        }

        return $counts;
    }
}
