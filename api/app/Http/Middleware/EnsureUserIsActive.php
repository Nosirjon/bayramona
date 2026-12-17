<?php

namespace App\Http\Middleware;

use App\Support\ApiResponse;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureUserIsActive
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if (! $user || ! $user->is_active) {
            if ($request->is('api/*') || $request->expectsJson()) {
                return ApiResponse::fail('inactive', __('api.inactive'), 403);
            }

            abort(403);
        }

        return $next($request);
    }
}
