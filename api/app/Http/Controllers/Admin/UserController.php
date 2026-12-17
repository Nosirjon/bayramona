<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\LoginEvent;
use App\Models\User;
use App\Models\Vendor;
use App\Support\Phone;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\View\View;

class UserController extends Controller
{
    public function index(Request $request): View|RedirectResponse
    {
        $users = User::query()
            ->where(function ($query) {
                $query->whereNull('provider')->orWhere('provider', '!=', 'demo');
            })
            ->where(function ($query) {
                $query->whereNull('email')
                    ->orWhere('email', 'not like', 'demo%@bayramona.uz');
            })
            ->when($request->string('q')->toString(), function ($query, $q) {
                $query->where(function ($inner) use ($q) {
                    $inner->where('name', 'like', "%{$q}%")
                        ->orWhere('email', 'like', "%{$q}%")
                        ->orWhere('phone', 'like', "%{$q}%");
                });
            })
            ->when($request->string('role')->toString(), fn ($query, $role) => $query->where('role', $role))
            ->latest()
            ->paginate(20)
            ->withQueryString();

        if ($redirect = $this->redirectEmptyPage($users, 'admin.users.index')) {
            return $redirect;
        }

        return view('admin.users.index', compact('users'));
    }

    public function edit(User $user): View
    {
        $user->load('tokens');

        $sessions = $user->loginEvents()
            ->whereNull('logged_out_at')
            ->latest()
            ->get()
            ->filter(function (LoginEvent $event) use ($user) {
                if ($event->method === LoginEvent::METHOD_ADMIN) {
                    return true;
                }

                return $event->token_id && $user->tokens->contains('id', $event->token_id);
            })
            ->values();

        $history = $user->loginEvents()->latest()->limit(80)->get();

        return view('admin.users.edit', compact('user', 'sessions', 'history'));
    }

    public function update(Request $request, User $user): RedirectResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'email' => ['nullable', 'email', 'max:190', Rule::unique('users', 'email')->ignore($user->id)],
            'phone' => ['nullable', 'string', 'max:30'],
            'role' => ['required', Rule::in([User::ROLE_CLIENT, User::ROLE_VENDOR, User::ROLE_ADMIN])],
            'locale' => ['nullable', Rule::in(['ru', 'uz', 'en'])],
            'is_active' => ['sometimes', 'boolean'],
            'password' => ['nullable', 'string', 'min:8', 'max:120', 'confirmed'],
            'revoke_sessions' => ['sometimes', 'boolean'],
        ]);

        $phone = isset($data['phone']) ? trim((string) $data['phone']) : '';
        if ($phone !== '' && ! Phone::isValid($phone)) {
            return back()->withErrors(['phone' => 'Введите номер в формате +998 XX XXX XX XX.'])->withInput();
        }

        $digits = $phone !== '' ? Phone::e164($phone) : null;
        if ($digits && User::query()->where('phone_digits', $digits)->where('id', '!=', $user->id)->exists()) {
            return back()->withErrors(['phone' => 'Этот номер уже занят.'])->withInput();
        }

        $payload = [
            'name' => $data['name'],
            'email' => $data['email'] ?: null,
            'phone' => $phone !== '' ? Phone::format($phone) : null,
            'phone_digits' => $digits,
            'role' => $data['role'],
            'locale' => $data['locale'] ?? ($user->locale ?: 'ru'),
            'is_active' => $request->boolean('is_active'),
        ];

        $passwordChanged = filled($data['password'] ?? null);
        if ($passwordChanged) {
            $payload['password'] = $data['password'];
        }

        $user->update($payload);

        if ($passwordChanged || $request->boolean('revoke_sessions')) {
            $user->tokens()->delete();
            LoginEvent::query()
                ->where('user_id', $user->id)
                ->whereNull('logged_out_at')
                ->update(['logged_out_at' => now()]);
        }

        if ($user->role === User::ROLE_VENDOR) {
            Vendor::ensureForUser($user->fresh());
        }

        $message = $passwordChanged
            ? 'Пользователь сохранён. Пароль обновлён.'
            : 'Пользователь сохранён.';

        return redirect()
            ->route('admin.users.edit', $user)
            ->with('status', $message);
    }

    public function toggle(User $user): RedirectResponse
    {
        $user->update(['is_active' => ! $user->is_active]);

        return back()->with('status', $user->is_active ? 'Пользователь включён.' : 'Пользователь отключён.');
    }
}
