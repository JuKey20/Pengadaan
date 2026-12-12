<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('orgs')) {
            Schema::create('orgs', function (Blueprint $table): void {
                $table->id();
                $table->ulid('ulid')->unique();
                $table->string('name');
                $table->string('slug')->unique();
                $table->string('logo_path')->nullable();
                $table->string('currency', 3)->default('IDR');
                $table->string('locale', 5)->default('id');
                $table->string('tax_lbl', 20)->default('PPN');
                $table->decimal('tax_pct', 5, 2)->default(11.00);
                $table->string('po_pfx', 16)->default('PO');
                $table->unsignedBigInteger('po_seq')->default(1);
                $table->string('pr_pfx', 16)->default('PR');
                $table->unsignedBigInteger('pr_seq')->default(1);
                $table->string('grn_pfx', 16)->default('GRN');
                $table->unsignedBigInteger('grn_seq')->default(1);
                $table->string('budget_mode', 16)->default('warn'); // warn | block
                $table->decimal('tol_pct', 5, 2)->default(1.00);
                $table->string('wa_driver', 32)->default('log'); // log | fonnte | meta_cloud
                $table->string('slack_url')->nullable();
                $table->boolean('is_demo')->default(false);
                $table->timestamp('trial_end')->nullable();
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('org_users')) {
            Schema::create('org_users', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('org_id')->constrained('orgs')->cascadeOnDelete();
                $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
                $table->unsignedBigInteger('dept_id')->nullable()->index();
                $table->string('role', 24)->default('requester'); // owner | admin | finance | approver | requester
                $table->string('wa_phone', 32)->nullable();
                $table->boolean('is_active')->default(true);
                $table->timestamps();

                $table->unique(['org_id', 'user_id']);
                $table->index(['org_id', 'role']);
            });
        }

        if (! Schema::hasTable('org_invites')) {
            Schema::create('org_invites', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('org_id')->constrained('orgs')->cascadeOnDelete();
                $table->unsignedBigInteger('dept_id')->nullable()->index();
                $table->foreignId('invited_by')->constrained('users')->cascadeOnDelete();
                $table->string('email');
                $table->string('role', 24)->default('requester');
                $table->string('token_hash', 64)->unique();
                $table->timestamp('expires_at');
                $table->timestamp('accepted_at')->nullable();
                $table->timestamps();

                $table->index(['org_id', 'email']);
            });
        }

        Schema::table('users', function (Blueprint $table): void {
            if (! Schema::hasColumn('users', 'curr_org_id')) {
                $table->foreignId('curr_org_id')
                    ->nullable()
                    ->after('remember_token')
                    ->constrained('orgs')
                    ->nullOnDelete();
            }

            if (! Schema::hasColumn('users', 'locale')) {
                $table->string('locale', 5)->default('id')->after('curr_org_id');
            }
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table): void {
            if (Schema::hasColumn('users', 'curr_org_id')) {
                $table->dropConstrainedForeignId('curr_org_id');
            }

            if (Schema::hasColumn('users', 'locale')) {
                $table->dropColumn('locale');
            }
        });

        Schema::dropIfExists('org_invites');
        Schema::dropIfExists('org_users');
        Schema::dropIfExists('orgs');
    }
};
