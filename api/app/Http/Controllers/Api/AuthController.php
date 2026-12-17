<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\LoginEvent;
use App\Models\SmsCode;
use App\Models\User;
use App\Models\Vendor;
use App\Services\AccountEraser;
use App\Services\IssuesApiToken;
use App\Services\SmsSender;
use App\Support\ApiResponse;
use App\Support\Phone;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Laravel\Sanctum\PersonalAccessToken;

class AuthController extends Controller
{
    public function __construct(
        private readonly IssuesApiToken $tokens,
        private readonly SmsSender $sms,
    ) {}

    public function sendSms(Request $request): JsonResponse
    {
        $request->validate([
            'phone' => ['required', 'string'],
        ]);

        if (! Phone::isValid((string) $request->input('phone'))) {
            return ApiResponse::fail('invalid_phone', __('api.invalid_phone'));
        }

        $phone = Phone::format((string) $request->input('phone'));
        $digits = Phone::e164($phone);
        $code = $this->sms->generateCode();
        $ttl = (int) config('sms.ttl_minutes', 10);

        SmsCode::query()->where('phone_digits', $digits)->delete();
        SmsCode::query()->create([
            'phone_digits' => $digits,
            'phone' => $phone,
            'code' => $code,
            'expires_at' => now()->addMinutes($ttl),
        ]);

        if (! $this->sms->send($digits, $code)) {
            SmsCode::query()->where('phone_digits', $digits)->delete();

            return ApiResponse::fail('sms_failed', __('api.sms_failed'), 503);
        }

        return ApiResponse::ok([
            'phone' => $phone,
            'ttl' => $ttl * 60,
        ]);
    }

    public function verifySms(Request $request): JsonResponse
    {
        $request->validate([
            'phone' => ['required', 'string'],
            'code' => ['required', 'string'],
            'platform' => ['sometimes', 'string', Rule::in(config('api.platforms'))],
            'device_name' => ['sometimes', 'nullable', 'string', 'max:80'],
            'locale' => ['sometimes', 'string', Rule::in(config('api.locales'))],
        ]);

        $record = $this->smsRecord((string) $request->input('phone'), (string) $request->input('code'));
        if (! $record) {
            return ApiResponse::fail('invalid_code', __('api.invalid_code'));
        }

        $user = User::query()->where('phone_digits', $record->phone_digits)->first();
        if ($user) {
            if (! $user->is_active) {
                return ApiResponse::fail('inactive', __('api.inactive'), 403);
            }

            $record->delete();
            $user->forceFill([
                'phone_verified_at' => now(),
                ...$this->localeFill($request),
            ])->save();

            return ApiResponse::ok([
                'need_profile' => false,
                'user' => $user->fresh()->toApi(),
                'phone' => $user->phone,
                ...$this->tokens->issue($user, $request, LoginEvent::METHOD_SMS),
            ]);
        }

        $record->forceFill(['verified_at' => now()])->save();

        return ApiResponse::ok([
            'need_profile' => true,
            'user' => null,
            'token' => null,
            'token_type' => null,
            'expires_at' => null,
            'phone' => $record->phone,
        ]);
    }

    public function registerSms(Request $request): JsonResponse
    {
        $data = $request->validate([
            'phone' => ['required', 'string'],
            'code' => ['required', 'string'],
            'name' => ['required', 'string', 'max:120'],
            'email' => ['nullable', 'email', 'max:190'],
            'role' => ['required', Rule::in([User::ROLE_CLIENT, User::ROLE_VENDOR])],
            'locale' => ['sometimes', 'string', Rule::in(config('api.locales'))],
            'platform' => ['sometimes', 'string', Rule::in(config('api.platforms'))],
            'device_name' => ['sometimes', 'nullable', 'string', 'max:80'],
        ]);

        $record = $this->smsRecord($data['phone'], $data['code'], requireVerified: true);
        if (! $record) {
            return ApiResponse::fail('invalid_code', __('api.invalid_code'));
        }

        if (User::query()->where('phone_digits', $record->phone_digits)->exists()) {
            return ApiResponse::fail('phone_taken', __('api.phone_taken'));
        }

        $email = isset($data['email']) ? trim($data['email']) : '';
        if ($email !== '' && (Vendor::emailIsTaken($email, $record->phone_digits)
            || User::query()->whereRaw('lower(email) = ?', [mb_strtolower($email)])->exists())) {
            return ApiResponse::fail('email_taken', __('api.email_taken'));
        }

        $user = User::query()->create([
            'name' => trim($data['name']),
            'email' => $email !== '' ? $email : null,
            'phone' => $record->phone,
            'phone_digits' => $record->phone_digits,
            'phone_verified_at' => now(),
            'password' => Str::random(32),
            'role' => $data['role'],
            'locale' => $data['locale'] ?? app()->getLocale(),
            'provider' => 'phone',
            'is_active' => true,
        ]);

        $record->delete();

        if ($user->role === User::ROLE_VENDOR) {
            Vendor::ensureForUser($user);
        }

        return ApiResponse::ok([
            'user' => $user->fresh()->toApi(),
            ...$this->tokens->issue($user, $request, LoginEvent::METHOD_REGISTER),
        ], 201);
    }

    public function login(Request $request): JsonResponse
    {
        $data = $request->validate([
            'identifier' => ['required', 'string'],
            'password' => ['required', 'string'],
            'platform' => ['sometimes', 'string', Rule::in(config('api.platforms'))],
            'device_name' => ['sometimes', 'nullable', 'string', 'max:80'],
            'locale' => ['sometimes', 'string', Rule::in(config('api.locales'))],
        ]);

        $user = User::findByLogin($data['identifier']);
        if (! $user || ! $user->password || ! Hash::check($data['password'], $user->password)) {
            return ApiResponse::fail('invalid_credentials', __('api.invalid_credentials'));
        }

        if (! $user->is_active) {
            return ApiResponse::fail('inactive', __('api.inactive'), 403);
        }

        $user->forceFill($this->localeFill($request))->save();

        return ApiResponse::ok([
            'user' => $user->fresh()->toApi(),
            ...$this->tokens->issue($user, $request, LoginEvent::METHOD_PASSWORD),
        ]);
    }

    public function me(Request $request): JsonResponse
    {
        return ApiResponse::ok(['user' => $request->user()->toApi()]);
    }

    public function updateMe(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['sometimes', 'string', 'max:120'],
            'email' => ['sometimes', 'nullable', 'email', 'max:190'],
            'locale' => ['sometimes', 'string', Rule::in(config('api.locales'))],
        ]);

        $user = $request->user();

        if (array_key_exists('email', $data)) {
            $email = trim((string) ($data['email'] ?? ''));
            $data['email'] = $email !== '' ? $email : null;
            $changed = mb_strtolower((string) $data['email']) !== mb_strtolower((string) $user->email);
            if ($data['email'] && $changed && (Vendor::emailIsTaken($data['email'], $user->phone_digits)
                || User::query()
                    ->whereRaw('lower(email) = ?', [mb_strtolower($data['email'])])
                    ->whereKeyNot($user->id)
                    ->exists())) {
                return ApiResponse::fail('email_taken', __('api.email_taken'));
            }
        }

        $user->fill($data)->save();

        return ApiResponse::ok(['user' => $user->fresh()->toApi()]);
    }

    public function logout(Request $request): JsonResponse
    {
        $token = $request->user()->currentAccessToken();
        if ($token instanceof PersonalAccessToken) {
            LoginEvent::closeToken($token->id);
            $token->delete();
        }

        return ApiResponse::ok();
    }

    /** Deletes the account for good. "confirm" guards against a call made by mistake. */
    public function destroyMe(Request $request, AccountEraser $eraser): JsonResponse
    {
        $request->validate(['confirm' => ['required', 'accepted']]);

        $user = $request->user();
        if ($user->isAdmin()) {
            return ApiResponse::fail('forbidden', __('api.forbidden'), 403);
        }

        $eraser->erase($user);

        return ApiResponse::ok(['deleted' => true]);
    }

    public function logoutAll(Request $request): JsonResponse
    {
        LoginEvent::closeApiSessions($request->user());
        $request->user()->tokens()->delete();

        return ApiResponse::ok();
    }

    /**
     * @return array{locale?: string}
     */
    private function localeFill(Request $request): array
    {
        $locale = $request->input('locale') ?? $request->header('X-Locale');
        $code = is_string($locale) ? strtolower(substr($locale, 0, 2)) : null;

        if (! $code || ! in_array($code, config('api.locales', []), true)) {
            return [];
        }

        return ['locale' => $code];
    }

    private function smsRecord(string $phone, string $code, bool $requireVerified = false): ?SmsCode
    {
        if (! Phone::isValid($phone)) {
            return null;
        }

        $record = SmsCode::query()
            ->where('phone_digits', Phone::e164($phone))
            ->latest()
            ->first();

        if (! $record || ! $record->isFresh() || $record->code !== trim($code)) {
            return null;
        }

        if ($requireVerified && $record->verified_at === null) {
            return null;
        }

        return $record;
    }
}
