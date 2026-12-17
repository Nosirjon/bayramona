<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Review;
use App\Models\Service;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ReviewController extends Controller
{
    public function index(Request $request, string $slug): JsonResponse
    {
        $service = Service::publishedBySlug($slug);
        if (! $service) {
            return ApiResponse::fail('not_found', __('api.not_found'), 404);
        }

        return ApiResponse::ok($this->payload($request, $service));
    }

    public function store(Request $request, string $slug): JsonResponse
    {
        $service = Service::publishedBySlug($slug);
        if (! $service) {
            return ApiResponse::fail('not_found', __('api.not_found'), 404);
        }

        $user = $request->user();
        if ($service->isOwnedBy($user)) {
            return ApiResponse::fail('own_service', __('api.own_service'), 403);
        }

        $data = $request->validate([
            'rating' => ['required', 'integer', 'min:1', 'max:5'],
            'comment' => ['required', 'string', 'min:8', 'max:2000'],
        ]);

        $review = Review::query()->firstOrNew([
            'user_id' => $user->id,
            'service_id' => $service->id,
        ]);
        $created = ! $review->exists;
        $review->fill([
            'rating' => $data['rating'],
            'comment' => trim($data['comment']),
            'moderation_status' => Review::MODERATION_PENDING,
        ]);
        $review->save();
        $review->load('user');

        return ApiResponse::ok([
            ...$this->payload($request, $service->fresh(['vendor', 'category'])),
            'my_review' => $review->toApi(true),
        ], $created ? 201 : 200);
    }

    /**
     * @return array<string, mixed>
     */
    private function payload(Request $request, Service $service): array
    {
        $reviews = $service->reviews()
            ->approved()
            ->with('user')
            ->latest()
            ->limit(50)
            ->get()
            ->map(fn (Review $review) => $review->toApi())
            ->values();

        $user = $request->user('sanctum');
        $mine = $user
            ? $service->reviews()->with('user')->where('user_id', $user->id)->first()
            : null;

        return [
            'rating' => (float) $service->rating,
            'reviews_count' => (int) $service->reviews_count,
            'breakdown' => $service->reviewBreakdown(),
            'reviews' => $reviews,
            'my_review' => $mine?->toApi(true),
        ];
    }
}
