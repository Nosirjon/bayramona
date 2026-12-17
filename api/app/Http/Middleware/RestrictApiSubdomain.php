<?php

namespace App\Http\Middleware;

use App\Support\ApiResponse;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class RestrictApiSubdomain
{
    public function handle(Request $request, Closure $next): Response
    {
        if (! str_starts_with($request->getHost(), 'api.')) {
            return $next($request);
        }

        if ($request->is(['api', 'api/*', 'storage', 'storage/*', 'up', 'sanctum', 'sanctum/*'])) {
            return $next($request);
        }

        return ApiResponse::fail('not_found', 'Not found', 404);
    }
}
