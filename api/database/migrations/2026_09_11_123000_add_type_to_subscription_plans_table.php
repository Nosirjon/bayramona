<?php

use App\Models\SubscriptionPlan;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('subscription_plans', function (Blueprint $table) {
            $table->string('type', 20)->default(SubscriptionPlan::TYPE_ACCESS)->after('slug');
            $table->index('type');
        });

        // Existing "featured_placement" on access plans → strip; dedicated top plans keep the flag via type.
        SubscriptionPlan::query()
            ->where('featured_placement', true)
            ->update([
                'type' => SubscriptionPlan::TYPE_FEATURED,
            ]);

        // Mixed access plans that had featured as a bonus become access-only.
        foreach (['standard', 'premium', 'premium-yearly', 'week-7'] as $slug) {
            $plan = SubscriptionPlan::query()->where('slug', $slug)->first();
            if (! $plan) {
                continue;
            }
            if ($slug === 'week-7') {
                $plan->update([
                    'type' => SubscriptionPlan::TYPE_FEATURED,
                    'name' => 'Топ 7 дней',
                    'description' => 'Поднять выбранные услуги в топ каталога на неделю.',
                    'featured_placement' => true,
                    'max_services' => 1,
                    'max_orders_per_month' => 0,
                    'priority_support' => false,
                    'analytics_access' => false,
                ]);
            } else {
                $plan->update([
                    'type' => SubscriptionPlan::TYPE_ACCESS,
                    'featured_placement' => false,
                ]);
            }
        }
    }

    public function down(): void
    {
        Schema::table('subscription_plans', function (Blueprint $table) {
            $table->dropIndex(['type']);
            $table->dropColumn('type');
        });
    }
};
