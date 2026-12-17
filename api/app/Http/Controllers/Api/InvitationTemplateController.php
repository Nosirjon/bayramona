<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\InvitationTemplate;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;

class InvitationTemplateController extends Controller
{
    /** Visible styles in admin order, with their names, descriptions and occasions. */
    public function index(): JsonResponse
    {
        InvitationTemplate::syncCatalogue();

        return ApiResponse::ok([
            'templates' => InvitationTemplate::query()->active()->ordered()->get()->map->toApi()->values(),
        ]);
    }
}
