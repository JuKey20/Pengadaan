<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('plans')) {
            Schema::create('plans', function (Blueprint $table): void {
                $table->id();
                $table->string('code', 32)->unique(); // starter | growth | scale
                $table->string('name');
                $table->unsignedInteger('max_users')->default(10);
                $table->unsignedInteger('max_depts')->default(5);
                $table->unsignedInteger('max_pos')->default(100);
                $table->decimal('price_idr', 18, 2)->default(0.00);
                $table->decimal('price_usd', 18, 2)->default(0.00);
                $table->boolean('is_active')->default(true);
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('subs')) {
            Schema::create('subs', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('org_id')->constrained('orgs')->cascadeOnDelete();
                $table->foreignId('plan_id')->constrained('plans')->restrictOnDelete();
                $table->string('gateway', 32)->default('sandbox');
                $table->string('gw_sub_id')->nullable()->index();
                $table->string('currency', 3)->default('IDR');
                $table->string('status', 24)->default('trialing');
                $table->timestamp('trial_end')->nullable();
                $table->timestamp('start_at')->nullable();
                $table->timestamp('end_at')->nullable();
                $table->timestamp('cancel_at')->nullable();
                $table->timestamps();

                $table->index(['org_id', 'status']);
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('subs');
        Schema::dropIfExists('plans');
    }
};
