<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class SetApiLocale
{
    public function handle(Request $request, Closure $next): Response
    {
        app()->setLocale($this->locale($request));

        return $next($request);
    }

    private function locale(Request $request): string
    {
        $allowed = config('api.locales', ['ru', 'uz', 'en']);

        foreach ([
            $request->header('X-Locale'),
            $request->query('locale'),
            $request->input('locale'),
        ] as $value) {
            $code = $this->normalize((string) $value);
            if (in_array($code, $allowed, true)) {
                return $code;
            }
        }

        foreach (explode(',', (string) $request->header('Accept-Language', '')) as $part) {
            $code = $this->normalize($part);
            if (in_array($code, $allowed, true)) {
                return $code;
            }
        }

        return (string) config('api.default_locale', 'ru');
    }

    private function normalize(string $value): string
    {
        return strtolower(substr(trim(explode(';', $value)[0]), 0, 2));
    }
}
