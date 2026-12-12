<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('plans', function (Blueprint $table): void {
            $table->id();
            $table->string('code', 32)->unique(); // starter | growth | scale
            $table->string('name');
            $table->unsignedInteger('max_users')->default(10);
            $table->unsignedInteger('max_departments')->default(5);
            $table->unsignedInteger('max_monthly_pos')->default(100);
            $table->decimal('price_idr', 18, 2)->default(0.00);
            $table->decimal('price_usd', 18, 2)->default(0.00);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('subscriptions', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('organization_id')->constrained()->cascadeOnDelete();
            $table->foreignId('plan_id')->constrained()->restrictOnDelete();
            $table->string('gateway', 32)->default('sandbox'); // sandbox | midtrans | xendit | lemonsqueezy | paddle
            $table->string('gateway_subscription_id')->nullable()->index();
            $table->string('currency', 3)->default('IDR');
            $table->string('status', 24)->default('trialing'); // trialing | active | past_due | cancelled
            $table->timestamp('trial_ends_at')->nullable();
            $table->timestamp('current_period_start')->nullable();
            $table->timestamp('current_period_end')->nullable();
            $table->timestamp('cancelled_at')->nullable();
            $table->timestamps();

            $table->index(['organization_id', 'status']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('subscriptions');
        Schema::dropIfExists('plans');
    }
};
