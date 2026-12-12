<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('purchase_requests', function (Blueprint $table): void {
            $table->id();
            $table->ulid('ulid')->unique();
            $table->foreignId('organization_id')->constrained()->cascadeOnDelete();
            $table->string('pr_number', 40);
            $table->foreignId('requester_id')->constrained('users')->restrictOnDelete();
            $table->foreignId('department_id')->constrained()->restrictOnDelete();
            $table->foreignId('suggested_vendor_id')->nullable()->constrained('vendors')->nullOnDelete();
            $table->string('purchase_type', 16)->default('goods'); // goods | service
            $table->string('title');
            $table->text('justification')->nullable();
            $table->date('needed_by_date')->nullable();
            $table->string('currency', 3)->default('IDR');
            $table->decimal('subtotal', 18, 2)->default(0.00);
            $table->decimal('tax_rate', 5, 2)->default(0.00);
            $table->decimal('tax_amount', 18, 2)->default(0.00);
            $table->decimal('total_amount', 18, 2)->default(0.00);
            $table->string('status', 32)->default('draft'); // draft | pending_approval | approved | rejected | cancelled | converted_to_po
            $table->boolean('over_budget_flagged')->default(false);
            $table->timestamp('submitted_at')->nullable();
            $table->timestamp('approved_at')->nullable();
            $table->timestamp('rejected_at')->nullable();
            $table->text('rejection_reason')->nullable();
            $table->timestamps();

            $table->unique(['organization_id', 'pr_number']);
            $table->index(['organization_id', 'status']);
            $table->index(['organization_id', 'department_id', 'status']);
        });

        Schema::create('purchase_request_items', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('purchase_request_id')->constrained()->cascadeOnDelete();
            $table->foreignId('catalog_item_id')->nullable()->constrained('catalog_items')->nullOnDelete();
            $table->string('item_name');
            $table->text('description')->nullable();
            $table->string('unit', 32)->default('pcs');
            $table->decimal('quantity', 14, 4);
            $table->decimal('estimated_unit_price', 18, 2);
            $table->decimal('line_total', 18, 2);
            $table->timestamps();
        });

        Schema::create('approval_steps', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('organization_id')->constrained()->cascadeOnDelete();
            $table->foreignId('purchase_request_id')->constrained()->cascadeOnDelete();
            $table->unsignedSmallInteger('step_order');
            $table->foreignId('approver_user_id')->constrained('users')->restrictOnDelete();
            $table->string('status', 24)->default('pending'); // pending | approved | rejected | skipped
            $table->text('decision_note')->nullable();
            $table->timestamp('decided_at')->nullable();
            $table->string('decided_via', 32)->nullable();
            $table->string('decided_ip', 45)->nullable();
            $table->timestamps();

            $table->unique(['purchase_request_id', 'step_order']);
            $table->index(['organization_id', 'approver_user_id', 'status']);
        });

        Schema::create('magic_action_tokens', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('organization_id')->constrained()->cascadeOnDelete();
            $table->string('token_hash', 64)->unique();
            $table->string('action_type', 32); // pr_approval | vendor_po_portal
            $table->string('target_type');
            $table->unsignedBigInteger('target_id');
            $table->string('actor_identifier')->nullable();
            $table->timestamp('expires_at');
            $table->timestamp('used_at')->nullable();
            $table->timestamps();

            $table->index(['target_type', 'target_id']);
            $table->index(['organization_id', 'action_type']);
        });

        Schema::create('purchase_orders', function (Blueprint $table): void {
            $table->id();
            $table->ulid('ulid')->unique();
            $table->foreignId('organization_id')->constrained()->cascadeOnDelete();
            $table->string('po_number', 40);
            $table->foreignId('purchase_request_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('vendor_id')->constrained()->restrictOnDelete();
            $table->foreignId('department_id')->constrained()->restrictOnDelete();
            $table->foreignId('issued_by_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('purchase_type', 16)->default('goods'); // goods | service
            $table->string('currency', 3)->default('IDR');
            $table->decimal('subtotal', 18, 2)->default(0.00);
            $table->decimal('tax_rate', 5, 2)->default(0.00);
            $table->decimal('tax_amount', 18, 2)->default(0.00);
            $table->decimal('total_amount', 18, 2)->default(0.00);
            $table->unsignedSmallInteger('payment_terms_days')->default(14);
            $table->text('shipping_address')->nullable();
            $table->text('notes')->nullable();
            $table->string('status', 32)->default('issued'); // issued | sent | vendor_confirmed | partially_received | received | closed | cancelled
            $table->timestamp('sent_at')->nullable();
            $table->timestamp('vendor_confirmed_at')->nullable();
            $table->date('vendor_eta_date')->nullable();
            $table->text('vendor_note')->nullable();
            $table->timestamp('service_accepted_at')->nullable();
            $table->foreignId('service_accepted_by_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->text('service_acceptance_note')->nullable();
            $table->string('pdf_path')->nullable();
            $table->timestamps();

            $table->unique(['organization_id', 'po_number']);
            $table->index(['organization_id', 'status']);
            $table->index(['organization_id', 'vendor_id']);
        });

        Schema::create('purchase_order_items', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('purchase_order_id')->constrained()->cascadeOnDelete();
            $table->foreignId('catalog_item_id')->nullable()->constrained('catalog_items')->nullOnDelete();
            $table->string('item_name');
            $table->text('description')->nullable();
            $table->string('unit', 32)->default('pcs');
            $table->decimal('quantity_ordered', 14, 4);
            $table->decimal('quantity_received', 14, 4)->default(0.0000);
            $table->decimal('unit_price', 18, 2);
            $table->decimal('line_total', 18, 2);
            $table->timestamps();
        });

        Schema::create('goods_receipts', function (Blueprint $table): void {
            $table->id();
            $table->ulid('ulid')->unique();
            $table->foreignId('organization_id')->constrained()->cascadeOnDelete();
            $table->string('grn_number', 40);
            $table->foreignId('purchase_order_id')->constrained()->cascadeOnDelete();
            $table->foreignId('received_by_user_id')->constrained('users')->restrictOnDelete();
            $table->timestamp('received_at');
            $table->string('delivery_note_number', 80)->nullable();
            $table->string('attachment_path')->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->unique(['organization_id', 'grn_number']);
            $table->index(['organization_id', 'purchase_order_id']);
        });

        Schema::create('goods_receipt_items', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('goods_receipt_id')->constrained()->cascadeOnDelete();
            $table->foreignId('purchase_order_item_id')->constrained()->cascadeOnDelete();
            $table->decimal('quantity_received', 14, 4);
            $table->string('condition_notes')->nullable();
            $table->timestamps();
        });

        Schema::create('vendor_invoices', function (Blueprint $table): void {
            $table->id();
            $table->ulid('ulid')->unique();
            $table->foreignId('organization_id')->constrained()->cascadeOnDelete();
            $table->foreignId('purchase_order_id')->constrained()->cascadeOnDelete();
            $table->foreignId('vendor_id')->constrained()->restrictOnDelete();
            $table->string('invoice_number', 80);
            $table->date('invoice_date');
            $table->date('due_date')->nullable();
            $table->string('currency', 3)->default('IDR');
            $table->decimal('subtotal', 18, 2)->default(0.00);
            $table->decimal('tax_amount', 18, 2)->default(0.00);
            $table->decimal('total_amount', 18, 2)->default(0.00);
            $table->string('attachment_path')->nullable();
            $table->string('submitted_by', 32)->default('internal'); // internal | vendor_magic_link
            $table->string('match_status', 32)->default('pending'); // pending | matched | variance_detected | override_approved
            $table->json('match_summary_json')->nullable();
            $table->text('override_reason')->nullable();
            $table->foreignId('override_by_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('payment_status', 24)->default('unpaid'); // unpaid | scheduled | paid
            $table->timestamp('paid_at')->nullable();
            $table->string('payment_proof_path')->nullable();
            $table->timestamps();

            $table->unique(['organization_id', 'vendor_id', 'invoice_number'], 'vendor_invoices_org_vendor_inv_unique');
            $table->index(['organization_id', 'match_status']);
            $table->index(['organization_id', 'payment_status']);
        });

        Schema::create('vendor_invoice_items', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('vendor_invoice_id')->constrained()->cascadeOnDelete();
            $table->foreignId('purchase_order_item_id')->nullable()->constrained()->nullOnDelete();
            $table->string('item_name');
            $table->decimal('quantity_billed', 14, 4);
            $table->decimal('unit_price_billed', 18, 2);
            $table->decimal('line_total', 18, 2);
            $table->timestamps();
        });

        Schema::create('audit_logs', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('organization_id')->constrained()->cascadeOnDelete();
            $table->foreignId('actor_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('actor_label');
            $table->string('event', 64);
            $table->string('auditable_type');
            $table->unsignedBigInteger('auditable_id');
            $table->json('old_values_json')->nullable();
            $table->json('new_values_json')->nullable();
            $table->string('ip_address', 45)->nullable();
            $table->timestamp('created_at')->useCurrent();

            $table->index(['organization_id', 'created_at']);
            $table->index(['auditable_type', 'auditable_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('audit_logs');
        Schema::dropIfExists('vendor_invoice_items');
        Schema::dropIfExists('vendor_invoices');
        Schema::dropIfExists('goods_receipt_items');
        Schema::dropIfExists('goods_receipts');
        Schema::dropIfExists('purchase_order_items');
        Schema::dropIfExists('purchase_orders');
        Schema::dropIfExists('magic_action_tokens');
        Schema::dropIfExists('approval_steps');
        Schema::dropIfExists('purchase_request_items');
        Schema::dropIfExists('purchase_requests');
    }
};
