<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('prs')) {
            Schema::create('prs', function (Blueprint $table): void {
                $table->id();
                $table->ulid('ulid')->unique();
                $table->foreignId('org_id')->constrained('orgs')->cascadeOnDelete();
                $table->string('pr_no', 40);
                $table->foreignId('req_uid')->constrained('users')->restrictOnDelete();
                $table->foreignId('dept_id')->constrained('depts')->restrictOnDelete();
                $table->foreignId('vendor_id')->nullable()->constrained('vendors')->nullOnDelete();
                $table->string('buy_type', 16)->default('goods'); // goods | service
                $table->string('title');
                $table->text('reason')->nullable();
                $table->date('need_dt')->nullable();
                $table->string('currency', 3)->default('IDR');
                $table->decimal('subtotal', 18, 2)->default(0.00);
                $table->decimal('tax_pct', 5, 2)->default(0.00);
                $table->decimal('tax_amt', 18, 2)->default(0.00);
                $table->decimal('total_amt', 18, 2)->default(0.00);
                $table->string('status', 32)->default('draft');
                $table->boolean('over_bgt')->default(false);
                $table->timestamp('submit_at')->nullable();
                $table->timestamp('aprv_at')->nullable();
                $table->timestamp('rej_at')->nullable();
                $table->text('rej_note')->nullable();
                $table->timestamps();

                $table->unique(['org_id', 'pr_no']);
                $table->index(['org_id', 'status']);
                $table->index(['org_id', 'dept_id', 'status']);
            });
        }

        if (! Schema::hasTable('pr_items')) {
            Schema::create('pr_items', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('pr_id')->constrained('prs')->cascadeOnDelete();
                $table->foreignId('item_id')->nullable()->constrained('items')->nullOnDelete();
                $table->string('item_name');
                $table->text('desc')->nullable();
                $table->string('unit', 32)->default('pcs');
                $table->decimal('qty', 14, 4);
                $table->decimal('unit_price', 18, 2);
                $table->decimal('line_total', 18, 2);
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('pr_aprvs')) {
            Schema::create('pr_aprvs', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('org_id')->constrained('orgs')->cascadeOnDelete();
                $table->foreignId('pr_id')->constrained('prs')->cascadeOnDelete();
                $table->unsignedSmallInteger('step_no');
                $table->foreignId('aprv_uid')->constrained('users')->restrictOnDelete();
                $table->string('status', 24)->default('pending'); // pending | approved | rejected | skipped
                $table->text('note')->nullable();
                $table->timestamp('decided_at')->nullable();
                $table->string('via', 32)->nullable();
                $table->string('ip_addr', 45)->nullable();
                $table->timestamps();

                $table->unique(['pr_id', 'step_no']);
                $table->index(['org_id', 'aprv_uid', 'status']);
            });
        }

        if (! Schema::hasTable('magic_links')) {
            Schema::create('magic_links', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('org_id')->constrained('orgs')->cascadeOnDelete();
                $table->string('token_hash', 64)->unique();
                $table->string('act_type', 32); // pr_approval | vendor_po_portal
                $table->string('tgt_type');
                $table->unsignedBigInteger('tgt_id');
                $table->string('actor_id')->nullable();
                $table->timestamp('expires_at');
                $table->timestamp('used_at')->nullable();
                $table->timestamps();

                $table->index(['tgt_type', 'tgt_id']);
                $table->index(['org_id', 'act_type']);
            });
        }

        if (! Schema::hasTable('pos')) {
            Schema::create('pos', function (Blueprint $table): void {
                $table->id();
                $table->ulid('ulid')->unique();
                $table->foreignId('org_id')->constrained('orgs')->cascadeOnDelete();
                $table->string('po_no', 40);
                $table->foreignId('pr_id')->nullable()->constrained('prs')->nullOnDelete();
                $table->foreignId('vendor_id')->constrained('vendors')->restrictOnDelete();
                $table->foreignId('dept_id')->constrained('depts')->restrictOnDelete();
                $table->foreignId('issuer_uid')->nullable()->constrained('users')->nullOnDelete();
                $table->string('buy_type', 16)->default('goods'); // goods | service
                $table->string('currency', 3)->default('IDR');
                $table->decimal('subtotal', 18, 2)->default(0.00);
                $table->decimal('tax_pct', 5, 2)->default(0.00);
                $table->decimal('tax_amt', 18, 2)->default(0.00);
                $table->decimal('total_amt', 18, 2)->default(0.00);
                $table->unsignedSmallInteger('pay_days')->default(14);
                $table->text('ship_addr')->nullable();
                $table->text('notes')->nullable();
                $table->string('status', 32)->default('issued');
                $table->timestamp('sent_at')->nullable();
                $table->timestamp('v_conf_at')->nullable();
                $table->date('v_eta_dt')->nullable();
                $table->text('v_note')->nullable();
                $table->timestamp('svc_ok_at')->nullable();
                $table->foreignId('svc_ok_uid')->nullable()->constrained('users')->nullOnDelete();
                $table->text('svc_note')->nullable();
                $table->string('pdf_path')->nullable();
                $table->timestamps();

                $table->unique(['org_id', 'po_no']);
                $table->index(['org_id', 'status']);
                $table->index(['org_id', 'vendor_id']);
            });
        }

        if (! Schema::hasTable('po_items')) {
            Schema::create('po_items', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('po_id')->constrained('pos')->cascadeOnDelete();
                $table->foreignId('item_id')->nullable()->constrained('items')->nullOnDelete();
                $table->string('item_name');
                $table->text('desc')->nullable();
                $table->string('unit', 32)->default('pcs');
                $table->decimal('qty_ord', 14, 4);
                $table->decimal('qty_rcv', 14, 4)->default(0.0000);
                $table->decimal('unit_price', 18, 2);
                $table->decimal('line_total', 18, 2);
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('grns')) {
            Schema::create('grns', function (Blueprint $table): void {
                $table->id();
                $table->ulid('ulid')->unique();
                $table->foreignId('org_id')->constrained('orgs')->cascadeOnDelete();
                $table->string('grn_no', 40);
                $table->foreignId('po_id')->constrained('pos')->cascadeOnDelete();
                $table->foreignId('rcv_uid')->constrained('users')->restrictOnDelete();
                $table->timestamp('rcv_at');
                $table->string('sj_no', 80)->nullable();
                $table->string('file_path')->nullable();
                $table->text('notes')->nullable();
                $table->timestamps();

                $table->unique(['org_id', 'grn_no']);
                $table->index(['org_id', 'po_id']);
            });
        }

        if (! Schema::hasTable('grn_items')) {
            Schema::create('grn_items', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('grn_id')->constrained('grns')->cascadeOnDelete();
                $table->foreignId('po_item_id')->constrained('po_items')->cascadeOnDelete();
                $table->decimal('qty_rcv', 14, 4);
                $table->string('cond_note')->nullable();
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('invoices')) {
            Schema::create('invoices', function (Blueprint $table): void {
                $table->id();
                $table->ulid('ulid')->unique();
                $table->foreignId('org_id')->constrained('orgs')->cascadeOnDelete();
                $table->foreignId('po_id')->constrained('pos')->cascadeOnDelete();
                $table->foreignId('vendor_id')->constrained('vendors')->restrictOnDelete();
                $table->string('inv_no', 80);
                $table->date('inv_dt');
                $table->date('due_dt')->nullable();
                $table->string('currency', 3)->default('IDR');
                $table->decimal('subtotal', 18, 2)->default(0.00);
                $table->decimal('tax_amt', 18, 2)->default(0.00);
                $table->decimal('total_amt', 18, 2)->default(0.00);
                $table->string('file_path')->nullable();
                $table->string('src_type', 32)->default('internal');
                $table->string('match_stat', 32)->default('pending');
                $table->json('match_json')->nullable();
                $table->text('ovr_note')->nullable();
                $table->foreignId('ovr_uid')->nullable()->constrained('users')->nullOnDelete();
                $table->string('pay_stat', 24)->default('unpaid');
                $table->timestamp('paid_at')->nullable();
                $table->string('pay_file')->nullable();
                $table->timestamps();

                $table->unique(['org_id', 'vendor_id', 'inv_no'], 'inv_org_vnd_no_uq');
                $table->index(['org_id', 'match_stat']);
                $table->index(['org_id', 'pay_stat']);
            });
        }

        if (! Schema::hasTable('inv_items')) {
            Schema::create('inv_items', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('inv_id')->constrained('invoices')->cascadeOnDelete();
                $table->foreignId('po_item_id')->nullable()->constrained('po_items')->nullOnDelete();
                $table->string('item_name');
                $table->decimal('qty_bill', 14, 4);
                $table->decimal('unit_price', 18, 2);
                $table->decimal('line_total', 18, 2);
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('audit_logs')) {
            Schema::create('audit_logs', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('org_id')->constrained('orgs')->cascadeOnDelete();
                $table->foreignId('actor_uid')->nullable()->constrained('users')->nullOnDelete();
                $table->string('actor_lbl');
                $table->string('event', 64);
                $table->string('aud_type');
                $table->unsignedBigInteger('aud_id');
                $table->json('old_json')->nullable();
                $table->json('new_json')->nullable();
                $table->string('ip_addr', 45)->nullable();
                $table->timestamp('created_at')->useCurrent();

                $table->index(['org_id', 'created_at']);
                $table->index(['aud_type', 'aud_id']);
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('audit_logs');
        Schema::dropIfExists('inv_items');
        Schema::dropIfExists('invoices');
        Schema::dropIfExists('grn_items');
        Schema::dropIfExists('grns');
        Schema::dropIfExists('po_items');
        Schema::dropIfExists('pos');
        Schema::dropIfExists('magic_links');
        Schema::dropIfExists('pr_aprvs');
        Schema::dropIfExists('pr_items');
        Schema::dropIfExists('prs');
    }
};
