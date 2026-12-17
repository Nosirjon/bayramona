<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\PushDevice;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Laravel\Sanctum\PersonalAccessToken;

class PushDeviceController extends Controller
{
    /** The app sends this at every start: the phone's address may change, and so may its language. */
    public function update(Request $request): JsonResponse
    {
        $data = $request->validate([
            'token' => ['required', 'string', 'max:512'],
            'platform' => ['required', Rule::in(['android', 'ios'])],
            'locale' => ['required', Rule::in(['ru', 'uz', 'en'])],
        ]);

        $session = $request->user()->currentAccessToken();
        if (! $session instanceof PersonalAccessToken) {
            return ApiResponse::fail('forbidden', __('api.forbidden'), 403);
        }

        // One phone, one account: whoever signed in last gets the notifications.
        PushDevice::query()->where('access_token_id', $session->id)->where('token', '!=', $data['token'])->delete();
        PushDevice::query()->updateOrCreate(['token' => $data['token']], [
            'user_id' => $request->user()->id,
            'access_token_id' => $session->id,
            'platform' => $data['platform'],
            'locale' => $data['locale'],
        ]);

        return ApiResponse::ok();
    }
}
