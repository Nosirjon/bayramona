<?php

namespace App\Services;

use App\Models\Invitation;
use App\Models\Order;
use App\Models\OrderComment;
use App\Models\Review;
use App\Models\Service;
use App\Models\SmsCode;
use App\Models\User;
use App\Models\Vendor;
use App\Support\Media;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/**
 * Deletes a person's account at their own request, for good.
 *
 * Other people's records survive without this person's data: an order a client placed from
 * their own account stays in that client's cabinet, the vendor in it becomes nameless.
 */
class AccountEraser
{
    /** @var list<string> */
    private array $files = [];

    public function erase(User $user): void
    {
        $this->files = [];

        DB::transaction(function () use ($user) {
            foreach ($this->ownVendors($user) as $vendor) {
                $this->eraseVendor($vendor);
            }
            $this->eraseClientTraces($user);
            $this->eraseUser($user);
        });

        // Only after the database has agreed: a file cannot be rolled back.
        foreach ($this->files as $path) {
            Media::deleteIfStored($path);
        }
    }

    /**
     * Vendors run from this account. One that another person's account also opens is left alone.
     *
     * @return Collection<int, Vendor>
     */
    private function ownVendors(User $user): Collection
    {
        if ($user->role !== User::ROLE_VENDOR) {
            return collect();
        }

        return Vendor::query()->get()
            ->filter(fn (Vendor $vendor) => $vendor->isRunBy($user))
            ->reject(fn (Vendor $vendor) => User::query()
                ->whereKeyNot($user->id)
                ->where('role', User::ROLE_VENDOR)
                ->get()
                ->contains(fn (User $other) => $vendor->isRunBy($other)))
            ->values();
    }

    private function eraseVendor(Vendor $vendor): void
    {
        $this->files[] = $vendor->cover_image;

        $orders = $vendor->orders()->with(['user', 'service.category'])->get();
        [$shared, $own] = $orders->partition(fn (Order $order) => $this->hasRealAccount($order->user));

        // Clients the vendor entered by hand got an account they have never opened.
        $entered = $own->pluck('user_id')->filter()->unique();
        Order::query()->whereKey($own->modelKeys())->delete();
        User::query()
            ->whereKey($entered)
            ->where('provider', 'vendor_crm')
            ->whereNull('phone_verified_at')
            ->whereDoesntHave('orders')
            ->get()
            ->each(fn (User $client) => $client->delete());

        foreach ($shared as $order) {
            OrderComment::query()->where('order_id', $order->id)->where('kind', OrderComment::KIND_NOTE)->delete();
            if (in_array($order->status, [Order::STATUS_PENDING, Order::STATUS_CONFIRMED, Order::STATUS_IN_PROGRESS], true)) {
                $order->applyStatus(Order::STATUS_CANCELLED);
            }
            $order->details = null;
            $order->save();
        }

        $kept = $shared->pluck('service_id')->unique();
        foreach ($vendor->services()->get() as $service) {
            array_push($this->files, ...($service->images ?? []), ...($service->videos ?? []));
            $kept->contains($service->id) ? $this->emptyService($service) : $service->delete();
        }

        $vendor->blockedDates()->delete();
        DB::table('vendor_expenses')->where('vendor_id', $vendor->id)->delete();

        // Nothing points at the vendor any more: no client's order and no payment for a plan.
        if ($shared->isEmpty() && ! $vendor->subscriptions()->exists()) {
            $vendor->delete();

            return;
        }

        $vendor->forceFill([
            'slug' => 'deleted-'.Str::lower(Str::random(10)),
            'name' => 'Удалённый поставщик',
            'description' => ['ru' => '', 'uz' => '', 'en' => ''],
            'phone' => null,
            'email' => null,
            'instagram' => null,
            'telegram' => null,
            'cover_image' => null,
            'crm_types' => null,
            'is_active' => false,
        ])->save();
    }

    /** The client still sees what was ordered; everything else about the service goes. */
    private function emptyService(Service $service): void
    {
        $service->forceFill([
            'slug' => 'deleted-'.Str::lower(Str::random(10)),
            'description' => ['ru' => '', 'uz' => '', 'en' => ''],
            'additional_info' => null,
            'seo' => null,
            'images' => [],
            'videos' => [],
            'phone' => null,
            'latitude' => null,
            'longitude' => null,
            'social_links' => null,
            'is_active' => false,
            'is_featured' => false,
            'featured_until' => null,
            'moderation_status' => Service::MODERATION_REJECTED,
        ])->save();
    }

    /** Orders this person placed with other vendors, reviews and invitations. */
    private function eraseClientTraces(User $user): void
    {
        $orders = Order::query()
            ->where('user_id', $user->id)
            ->when($user->phone_digits, fn ($query, $digits) => $query->orWhere('client_phone_digits', $digits))
            ->get();

        foreach ($orders as $order) {
            $over = in_array($order->status, [Order::STATUS_COMPLETED, Order::STATUS_CANCELLED], true)
                || ($order->event_date && $order->event_date->lt(today()));
            $fields = ['user_id' => null, 'client_email' => null];
            if ($over) {
                $fields += ['client_name' => 'Удалённый клиент', 'client_phone' => '', 'client_phone_digits' => null, 'notes' => null];
            } else {
                // The vendor still has to hold this event, so the contact stays with them, but
                // the next owner of the phone number must not find the order in their cabinet.
                $fields += ['client_phone_digits' => null];
            }
            $order->forceFill($fields)->save();
        }

        // One by one: the model recounts the rating of the service it belonged to.
        $user->reviews()->get()->each(fn (Review $review) => $review->delete());

        foreach (Invitation::query()->where('user_id', $user->id)->get() as $invitation) {
            $this->files[] = Media::storedPath($invitation->cover_image, Invitation::UPLOAD_DIR);
            $this->files[] = Media::storedPath($invitation->music_url, Invitation::UPLOAD_DIR);
            $invitation->delete();
        }
    }

    private function eraseUser(User $user): void
    {
        if ($user->phone_digits) {
            SmsCode::query()->where('phone_digits', $user->phone_digits)->delete();
        }
        if ($user->email) {
            DB::table('password_reset_tokens')->where('email', $user->email)->delete();
        }
        DB::table('sessions')->where('user_id', $user->id)->delete();
        $user->tokens()->delete();
        $user->loginEvents()->delete();
        $user->delete();
    }

    private function hasRealAccount(?User $client): bool
    {
        return $client !== null && ($client->provider !== 'vendor_crm' || $client->phone_verified_at !== null);
    }
}