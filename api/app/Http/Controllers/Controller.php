<?php

namespace App\Http\Controllers;

use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Http\RedirectResponse;

abstract class Controller
{
    protected function redirectEmptyPage(LengthAwarePaginator $paginator, string $route): ?RedirectResponse
    {
        if (! $paginator->isEmpty() || $paginator->currentPage() <= 1) {
            return null;
        }

        $query = request()->except('page');
        $last = $paginator->lastPage();
        if ($last > 1) {
            $query['page'] = $last;
        }

        return redirect()->route($route, $query);
    }
}
