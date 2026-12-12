<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('organizations', function (Blueprint $table): void {
            $table->id();
            $table->ulid('ulid')->unique();
            $table->string('name');
            $table->string('slug')->unique();
            $table->string('logo_path')->nullable();
            $table->string('default_currency', 3)->default('IDR');
            $table->string('default_locale', 5)->default('id');
            $table->string('tax_label', 20)->default('PPN');
            $table->decimal('default_tax_rate', 5, 2)->default(11.00);
            $table->string('po_prefix', 16)->default('PO');
            $table->unsignedBigInteger('po_next_number')->default(1);
            $table->string('pr_prefix', 16)->default('PR');
            $table->unsignedBigInteger('pr_next_number')->default(1);
            $table->string('grn_prefix', 16)->default('GRN');
            $table->unsignedBigInteger('grn_next_number')->default(1);
            $table->string('budget_enforcement_mode', 16)->default('warn'); // warn | block
            $table->decimal('invoice_tolerance_percent', 5, 2)->default(1.00);
            $table->string('whatsapp_driver', 32)->default('log'); // log | fonnte | meta_cloud
            $table->string('slack_webhook_url')->nullable();
            $table->boolean('is_demo')->default(false);
            $table->timestamp('trial_ends_at')->nullable();
            $table->timestamps();
        });

        Schema::create('organization_members', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('organization_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->unsignedBigInteger('department_id')->nullable()->index();
            $table->string('role', 24)->default('requester'); // owner | admin | finance | approver | requester
            $table->string('whatsapp_number', 32)->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            $table->unique(['organization_id', 'user_id']);
            $table->index(['organization_id', 'role']);
        });

        Schema::table('users', function (Blueprint $table): void {
            $table->foreignId('current_organization_id')
                ->nullable()
                ->after('remember_token')
                ->constrained('organizations')
                ->nullOnDelete();
            $table->string('locale', 5)->default('id')->after('current_organization_id');
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table): void {
            $table->dropConstrainedForeignId('current_organization_id');
            $table->dropColumn('locale');
        });

        Schema::dropIfExists('organization_members');
        Schema::dropIfExists('organizations');
    }
};
