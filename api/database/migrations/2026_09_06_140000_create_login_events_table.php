<?php

use App\Models\User;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('login_events', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->unsignedBigInteger('token_id')->nullable()->index();
            $table->string('platform', 20);
            $table->string('device_name')->nullable();
            $table->string('ip', 45)->nullable();
            $table->string('user_agent', 250)->nullable();
            $table->string('method', 20);
            $table->string('locale', 5)->nullable();
            $table->timestamp('logged_out_at')->nullable();
            $table->timestamps();

            $table->index(['user_id', 'created_at']);
        });

        $userType = User::class;
        $tokens = DB::table('personal_access_tokens')
            ->where('tokenable_type', $userType)
            ->get();

        foreach ($tokens as $token) {
            $platform = 'web';
            $device = (string) $token->name;
            if (str_contains($device, ': ')) {
                [$maybePlatform, $maybeDevice] = explode(': ', $device, 2);
                if (in_array($maybePlatform, ['web', 'ios', 'android'], true)) {
                    $platform = $maybePlatform;
                    $device = $maybeDevice;
                }
            }

            DB::table('login_events')->insert([
                'user_id' => $token->tokenable_id,
                'token_id' => $token->id,
                'platform' => $platform,
                'device_name' => $device !== '' ? $device : null,
                'ip' => null,
                'user_agent' => null,
                'method' => 'password',
                'locale' => 'ru',
                'logged_out_at' => null,
                'created_at' => $token->created_at,
                'updated_at' => $token->updated_at,
            ]);
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('login_events');
    }
};
