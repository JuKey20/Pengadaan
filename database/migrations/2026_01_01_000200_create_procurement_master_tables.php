<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('depts')) {
            Schema::create('depts', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('org_id')->constrained('orgs')->cascadeOnDelete();
                $table->string('code', 32);
                $table->string('name');
                $table->foreignId('mgr_id')->nullable()->constrained('users')->nullOnDelete();
                $table->boolean('is_active')->default(true);
                $table->timestamps();

                $table->unique(['org_id', 'code']);
                $table->index(['org_id', 'is_active']);
            });
        }

        if (! Schema::hasTable('dept_mgrs')) {
            Schema::create('dept_mgrs', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('org_id')->constrained('orgs')->cascadeOnDelete();
                $table->foreignId('dept_id')->constrained('depts')->cascadeOnDelete();
                $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
                $table->timestamps();

                $table->unique(['dept_id', 'user_id']);
                $table->index(['org_id', 'user_id']);
            });
        }

        if (! Schema::hasTable('budgets')) {
            Schema::create('budgets', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('org_id')->constrained('orgs')->cascadeOnDelete();
                $table->foreignId('dept_id')->constrained('depts')->cascadeOnDelete();
                $table->string('period_type', 16)->default('monthly'); // monthly | quarterly | annual
                $table->date('start_dt');
                $table->date('end_dt');
                $table->string('currency', 3)->default('IDR');
                $table->decimal('alloc_amt', 18, 2);
                $table->text('notes')->nullable();
                $table->timestamps();

                $table->index(['org_id', 'dept_id', 'start_dt', 'end_dt'], 'bgt_org_dept_dt_idx');
            });
        }

        if (! Schema::hasTable('vendors')) {
            Schema::create('vendors', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('org_id')->constrained('orgs')->cascadeOnDelete();
                $table->string('code', 32);
                $table->string('name');
                $table->string('pic_name')->nullable();
                $table->string('email')->nullable();
                $table->string('wa_phone', 32)->nullable();
                $table->text('address')->nullable();
                $table->string('tax_id', 64)->nullable();
                $table->string('bank_name', 100)->nullable();
                $table->string('bank_acct', 64)->nullable();
                $table->string('bank_hold', 120)->nullable();
                $table->unsignedSmallInteger('pay_days')->default(14);
                $table->boolean('is_active')->default(true);
                $table->timestamps();

                $table->unique(['org_id', 'code']);
                $table->index(['org_id', 'is_active']);
            });
        }

        if (! Schema::hasTable('items')) {
            Schema::create('items', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('org_id')->constrained('orgs')->cascadeOnDelete();
                $table->string('sku', 48)->nullable();
                $table->string('name');
                $table->text('desc')->nullable();
                $table->string('unit', 32)->default('pcs');
                $table->string('buy_type', 16)->default('goods'); // goods | service
                $table->foreignId('vendor_id')->nullable()->constrained('vendors')->nullOnDelete();
                $table->string('currency', 3)->default('IDR');
                $table->decimal('last_price', 18, 2)->default(0.00);
                $table->boolean('is_active')->default(true);
                $table->timestamps();

                $table->unique(['org_id', 'sku']);
                $table->index(['org_id', 'is_active']);
            });
        }

        if (! Schema::hasTable('aprv_rules')) {
            Schema::create('aprv_rules', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('org_id')->constrained('orgs')->cascadeOnDelete();
                $table->foreignId('dept_id')->nullable()->constrained('depts')->nullOnDelete();
                $table->string('name');
                $table->decimal('min_amt', 18, 2)->default(0.00);
                $table->decimal('max_amt', 18, 2)->nullable();
                $table->unsignedSmallInteger('priority')->default(100);
                $table->boolean('is_active')->default(true);
                $table->timestamps();

                $table->index(['org_id', 'is_active', 'priority']);
            });
        }

        if (! Schema::hasTable('aprv_steps')) {
            Schema::create('aprv_steps', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('rule_id')->constrained('aprv_rules')->cascadeOnDelete();
                $table->unsignedSmallInteger('step_no');
                $table->string('aprv_type', 32); // department_manager | specific_user | role_finance | role_owner
                $table->foreignId('aprv_uid')->nullable()->constrained('users')->nullOnDelete();
                $table->timestamps();

                $table->unique(['rule_id', 'step_no']);
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('aprv_steps');
        Schema::dropIfExists('aprv_rules');
        Schema::dropIfExists('items');
        Schema::dropIfExists('vendors');
        Schema::dropIfExists('budgets');
        Schema::dropIfExists('dept_mgrs');
        Schema::dropIfExists('depts');
    }
};
