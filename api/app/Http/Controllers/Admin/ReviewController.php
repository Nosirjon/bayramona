<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Review;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\View\View;

class ReviewController extends Controller
{
    public function index(Request $request): View|RedirectResponse
    {
        $status = $request->string('status')->toString();

        $reviews = Review::query()
            ->with(['user', 'service.vendor'])
            ->when($request->string('q')->toString(), function ($query, $q) {
                $query->where(function ($inner) use ($q) {
                    $inner->where('comment', 'like', "%{$q}%")
                        ->orWhereHas('user', fn ($user) => $user->where('name', 'like', "%{$q}%")->orWhere('email', 'like', "%{$q}%"))
                        ->orWhereHas('service', fn ($service) => $service->where('title', 'like', "%{$q}%")->orWhere('slug', 'like', "%{$q}%"));
                });
            })
            ->when(
                in_array($status, array_keys(Review::MODERATION), true),
                fn ($query) => $query->where('moderation_status', $status)
            )
            ->latest()
            ->paginate(20)
            ->withQueryString();

        if ($redirect = $this->redirectEmptyPage($reviews, 'admin.reviews.index')) {
            return $redirect;
        }

        return view('admin.reviews.index', [
            'reviews' => $reviews,
            'pending' => Review::query()->pending()->with(['user', 'service.vendor'])->latest()->limit(12)->get(),
            'stats' => [
                'total' => Review::query()->count(),
                'pending' => Review::query()->pending()->count(),
                'approved' => Review::query()->approved()->count(),
                'rejected' => Review::query()->where('moderation_status', Review::MODERATION_REJECTED)->count(),
            ],
        ]);
    }

    public function moderate(Request $request, Review $review): RedirectResponse
    {
        $data = $request->validate([
            'moderation_status' => ['required', Rule::in(array_keys(Review::MODERATION))],
        ]);

        $review->update(['moderation_status' => $data['moderation_status']]);

        $label = Review::MODERATION[$data['moderation_status']];

        return back()->with('status', "Отзыв: {$label}");
    }

    public function bulk(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'ids' => ['required', 'array', 'min:1'],
            'ids.*' => ['integer', 'exists:reviews,id'],
            'moderation_status' => ['required', Rule::in(array_keys(Review::MODERATION))],
        ]);

        $reviews = Review::query()->whereIn('id', $data['ids'])->get();
        foreach ($reviews as $review) {
            $review->update(['moderation_status' => $data['moderation_status']]);
        }

        $label = Review::MODERATION[$data['moderation_status']];

        return back()->with('status', "{$label}: {$reviews->count()}");
    }

    public function approvePending(): RedirectResponse
    {
        $reviews = Review::query()->pending()->get();
        foreach ($reviews as $review) {
            $review->update(['moderation_status' => Review::MODERATION_APPROVED]);
        }

        if ($reviews->isEmpty()) {
            return back()->with('error', 'В очереди никого нет');
        }

        return back()->with('status', "Одобрено из очереди: {$reviews->count()}");
    }

    public function destroy(Review $review): RedirectResponse
    {
        $review->delete();

        return back()->with('status', 'Отзыв удалён');
    }
}
