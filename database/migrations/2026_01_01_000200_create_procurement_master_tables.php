<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('departments', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('organization_id')->constrained()->cascadeOnDelete();
            $table->string('code', 32);
            $table->string('name');
            $table->foreignId('manager_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            $table->unique(['organization_id', 'code']);
            $table->index(['organization_id', 'is_active']);
        });

        Schema::create('department_managers', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('organization_id')->constrained()->cascadeOnDelete();
            $table->foreignId('department_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->timestamps();

            $table->unique(['department_id', 'user_id']);
            $table->index(['organization_id', 'user_id']);
        });

        Schema::create('budgets', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('organization_id')->constrained()->cascadeOnDelete();
            $table->foreignId('department_id')->constrained()->cascadeOnDelete();
            $table->string('period_type', 16)->default('monthly'); // monthly | quarterly | annual
            $table->date('period_start');
            $table->date('period_end');
            $table->string('currency', 3)->default('IDR');
            $table->decimal('allocated_amount', 18, 2);
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->index(['organization_id', 'department_id', 'period_start', 'period_end'], 'budgets_org_dept_period_idx');
        });

        Schema::create('vendors', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('organization_id')->constrained()->cascadeOnDelete();
            $table->string('code', 32);
            $table->string('name');
            $table->string('contact_name')->nullable();
            $table->string('email')->nullable();
            $table->string('whatsapp_number', 32)->nullable();
            $table->text('address')->nullable();
            $table->string('tax_id', 64)->nullable();
            $table->string('bank_name', 100)->nullable();
            $table->string('bank_account_number', 64)->nullable();
            $table->string('bank_account_holder', 120)->nullable();
            $table->unsignedSmallInteger('payment_terms_days')->default(14);
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            $table->unique(['organization_id', 'code']);
            $table->index(['organization_id', 'is_active']);
        });

        Schema::create('catalog_items', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('organization_id')->constrained()->cascadeOnDelete();
            $table->string('sku', 48)->nullable();
            $table->string('name');
            $table->text('description')->nullable();
            $table->string('unit', 32)->default('pcs');
            $table->string('purchase_type', 16)->default('goods'); // goods | service
            $table->foreignId('default_vendor_id')->nullable()->constrained('vendors')->nullOnDelete();
            $table->string('currency', 3)->default('IDR');
            $table->decimal('last_unit_price', 18, 2)->default(0.00);
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            $table->unique(['organization_id', 'sku']);
            $table->index(['organization_id', 'is_active']);
        });

        Schema::create('approval_rules', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('organization_id')->constrained()->cascadeOnDelete();
            $table->foreignId('department_id')->nullable()->constrained()->nullOnDelete();
            $table->string('name');
            $table->decimal('min_amount', 18, 2)->default(0.00);
            $table->decimal('max_amount', 18, 2)->nullable();
            $table->unsignedSmallInteger('priority')->default(100);
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            $table->index(['organization_id', 'is_active', 'priority']);
        });

        Schema::create('approval_rule_steps', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('approval_rule_id')->constrained()->cascadeOnDelete();
            $table->unsignedSmallInteger('step_order');
            $table->string('approver_type', 32); // department_manager | specific_user | role_finance | role_owner
            $table->foreignId('approver_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->unique(['approval_rule_id', 'step_order']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('approval_rule_steps');
        Schema::dropIfExists('approval_rules');
        Schema::dropIfExists('catalog_items');
        Schema::dropIfExists('vendors');
        Schema::dropIfExists('budgets');
        Schema::dropIfExists('department_managers');
        Schema::dropIfExists('departments');
    }
};
