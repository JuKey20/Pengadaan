<?php

namespace Database\Seeders;

use App\Enums\InvoiceMatchStatus;
use App\Enums\OrganizationRole;
use App\Enums\PaymentStatus;
use App\Enums\PurchaseOrderStatus;
use App\Enums\PurchaseRequestStatus;
use App\Enums\PurchaseType;
use App\Models\ApprovalRule;
use App\Models\ApprovalRuleStep;
use App\Models\ApprovalStep;
use App\Models\AuditLog;
use App\Models\Budget;
use App\Models\CatalogItem;
use App\Models\Department;
use App\Models\GoodsReceipt;
use App\Models\GoodsReceiptItem;
use App\Models\Organization;
use App\Models\OrganizationMember;
use App\Models\Plan;
use App\Models\PurchaseOrder;
use App\Models\PurchaseOrderItem;
use App\Models\PurchaseRequest;
use App\Models\PurchaseRequestItem;
use App\Models\Subscription;
use App\Models\User;
use App\Models\Vendor;
use App\Models\VendorInvoice;
use App\Models\VendorInvoiceItem;
use App\Support\TenantContext;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DemoOrganizationSeeder extends Seeder
{
    public function run(): void
    {
        $this->call(PlanSeeder::class);

        $owner = User::firstOrCreate(
            ['email' => 'owner@kopinusantara.demo'],
            [
                'name' => 'Budi Santoso (Owner)',
                'password' => Hash::make('password'),
                'email_verified_at' => now(),
                'locale' => 'id',
            ]
        );

        $finance = User::firstOrCreate(
            ['email' => 'finance@kopinusantara.demo'],
            [
                'name' => 'Siti Rahayu (Finance)',
                'password' => Hash::make('password'),
                'email_verified_at' => now(),
                'locale' => 'id',
            ]
        );

        $manager = User::firstOrCreate(
            ['email' => 'manager@kopinusantara.demo'],
            [
                'name' => 'Andi Pratama (Ops Manager)',
                'password' => Hash::make('password'),
                'email_verified_at' => now(),
                'locale' => 'id',
            ]
        );

        $requester = User::firstOrCreate(
            ['email' => 'staff@kopinusantara.demo'],
            [
                'name' => 'Dewi Lestari (Outlet Staff)',
                'password' => Hash::make('password'),
                'email_verified_at' => now(),
                'locale' => 'id',
            ]
        );

        $org = Organization::firstOrCreate(
            ['slug' => 'kopi-nusantara-ops'],
            [
                'name' => 'PT Kopi Nusantara Ops',
                'default_currency' => 'IDR',
                'default_locale' => 'id',
                'tax_label' => 'PPN',
                'default_tax_rate' => 11.00,
                'po_prefix' => 'PO',
                'po_next_number' => 2,
                'pr_prefix' => 'PR',
                'pr_next_number' => 3,
                'grn_prefix' => 'GRN',
                'grn_next_number' => 2,
                'budget_enforcement_mode' => 'warn',
                'invoice_tolerance_percent' => 1.00,
                'is_demo' => true,
                'trial_ends_at' => now()->addDays(14),
            ]
        );

        /** @var TenantContext $tenant */
        $tenant = app(TenantContext::class);

        $tenant->runAs($org, function () use ($org, $owner, $finance, $manager, $requester): void {
            $opsDept = Department::firstOrCreate(
                ['code' => 'OPS'],
                ['name' => 'Operasional Cabang', 'manager_user_id' => $manager->id, 'is_active' => true]
            );
            $kitchenDept = Department::firstOrCreate(
                ['code' => 'CKT'],
                ['name' => 'Central Kitchen', 'manager_user_id' => $manager->id, 'is_active' => true]
            );
            $mktDept = Department::firstOrCreate(
                ['code' => 'MKT'],
                ['name' => 'Marketing & Branding', 'manager_user_id' => $owner->id, 'is_active' => true]
            );
            $itDept = Department::firstOrCreate(
                ['code' => 'ITG'],
                ['name' => 'IT & General Affairs', 'manager_user_id' => $finance->id, 'is_active' => true]
            );

            $opsDept->managers()->syncWithoutDetaching([$manager->id => ['organization_id' => $org->id]]);
            $kitchenDept->managers()->syncWithoutDetaching([$manager->id => ['organization_id' => $org->id]]);

            $members = [
                [$owner, $opsDept, OrganizationRole::Owner, '628110000001'],
                [$finance, $itDept, OrganizationRole::Finance, '628110000002'],
                [$manager, $opsDept, OrganizationRole::Approver, '628110000003'],
                [$requester, $kitchenDept, OrganizationRole::Requester, '628110000004'],
            ];

            foreach ($members as [$user, $dept, $role, $wa]) {
                OrganizationMember::updateOrCreate(
                    ['organization_id' => $org->id, 'user_id' => $user->id],
                    [
                        'department_id' => $dept->id,
                        'role' => $role,
                        'whatsapp_number' => $wa,
                        'is_active' => true,
                    ]
                );

                if (! $user->current_organization_id) {
                    $user->forceFill(['current_organization_id' => $org->id])->save();
                }
            }

            $monthStart = now()->startOfMonth()->toDateString();
            $monthEnd = now()->endOfMonth()->toDateString();

            foreach ([[$opsDept, 45000000], [$kitchenDept, 85000000], [$mktDept, 25000000], [$itDept, 30000000]] as [$dept, $amount]) {
                Budget::firstOrCreate(
                    [
                        'department_id' => $dept->id,
                        'period_type' => 'monthly',
                        'period_start' => $monthStart,
                        'period_end' => $monthEnd,
                    ],
                    [
                        'currency' => 'IDR',
                        'allocated_amount' => $amount,
                    ]
                );
            }

            $roasterVendor = Vendor::firstOrCreate(
                ['code' => 'VND-001'],
                [
                    'name' => 'CV Gayo Roastery Mandiri',
                    'contact_name' => 'Hendra Wijaya',
                    'email' => 'order@gayoroastery.example',
                    'whatsapp_number' => '6281234567890',
                    'address' => 'Jl. Raya Kemang No. 42, Jakarta Selatan',
                    'tax_id' => '01.234.567.8-012.000',
                    'bank_name' => 'BCA',
                    'bank_account_number' => '1234567890',
                    'bank_account_holder' => 'CV Gayo Roastery Mandiri',
                    'payment_terms_days' => 14,
                ]
            );

            $packagingVendor = Vendor::firstOrCreate(
                ['code' => 'VND-002'],
                [
                    'name' => 'PT Kemas Prima Indonesia',
                    'contact_name' => 'Rina Kusuma',
                    'email' => 'sales@kemasprima.example',
                    'whatsapp_number' => '6281298765432',
                    'address' => 'Kawasan Industri Jababeka, Cikarang',
                    'payment_terms_days' => 30,
                ]
            );

            $cupCatalog = CatalogItem::firstOrCreate(
                ['sku' => 'CUP-16OZ'],
                [
                    'name' => 'Paper Cup 16oz Double Wall (Logo)',
                    'unit' => 'dus',
                    'purchase_type' => PurchaseType::Goods,
                    'default_vendor_id' => $packagingVendor->id,
                    'currency' => 'IDR',
                    'last_unit_price' => 380000,
                ]
            );

            $beanCatalog = CatalogItem::firstOrCreate(
                ['sku' => 'BEAN-GAYO-1KG'],
                [
                    'name' => 'Arabika Gayo Roasted Medium 1kg',
                    'unit' => 'kg',
                    'purchase_type' => PurchaseType::Goods,
                    'default_vendor_id' => $roasterVendor->id,
                    'currency' => 'IDR',
                    'last_unit_price' => 180000,
                ]
            );

            CatalogItem::firstOrCreate(
                ['sku' => 'SVC-AC-MAINT'],
                [
                    'name' => 'Servis & Cuci AC Berkala Outlet',
                    'unit' => 'unit',
                    'purchase_type' => PurchaseType::Service,
                    'currency' => 'IDR',
                    'last_unit_price' => 150000,
                ]
            );

            $ruleSmall = ApprovalRule::firstOrCreate(
                ['name' => 'Persetujuan Standar (< Rp 5 Juta)'],
                [
                    'department_id' => null,
                    'min_amount' => 0,
                    'max_amount' => 5000000,
                    'priority' => 10,
                    'is_active' => true,
                ]
            );
            ApprovalRuleStep::firstOrCreate(
                ['approval_rule_id' => $ruleSmall->id, 'step_order' => 1],
                ['approver_type' => 'department_manager']
            );

            $ruleLarge = ApprovalRule::firstOrCreate(
                ['name' => 'Persetujuan Besar (>= Rp 5 Juta)'],
                [
                    'department_id' => null,
                    'min_amount' => 5000000,
                    'max_amount' => null,
                    'priority' => 20,
                    'is_active' => true,
                ]
            );
            ApprovalRuleStep::firstOrCreate(
                ['approval_rule_id' => $ruleLarge->id, 'step_order' => 1],
                ['approver_type' => 'department_manager']
            );
            ApprovalRuleStep::firstOrCreate(
                ['approval_rule_id' => $ruleLarge->id, 'step_order' => 2],
                ['approver_type' => 'role_finance']
            );

            $prPending = PurchaseRequest::firstOrCreate(
                ['pr_number' => 'PR-2026-0001'],
                [
                    'requester_id' => $requester->id,
                    'department_id' => $kitchenDept->id,
                    'suggested_vendor_id' => $packagingVendor->id,
                    'purchase_type' => PurchaseType::Goods,
                    'title' => 'Restock Cup 16oz & Tutup Lid Cabang Selatan',
                    'justification' => 'Stok cup tinggal cukup untuk 5 hari operasional.',
                    'needed_by_date' => now()->addDays(5)->toDateString(),
                    'currency' => 'IDR',
                    'subtotal' => 7500000,
                    'tax_rate' => 11.00,
                    'tax_amount' => 825000,
                    'total_amount' => 8325000,
                    'status' => PurchaseRequestStatus::PendingApproval,
                    'submitted_at' => now()->subHours(4),
                ]
            );

            if ($prPending->items()->count() === 0) {
                PurchaseRequestItem::create([
                    'purchase_request_id' => $prPending->id,
                    'catalog_item_id' => $cupCatalog->id,
                    'item_name' => $cupCatalog->name,
                    'unit' => 'dus',
                    'quantity' => 15,
                    'estimated_unit_price' => 380000,
                    'line_total' => 5700000,
                ]);
                PurchaseRequestItem::create([
                    'purchase_request_id' => $prPending->id,
                    'item_name' => 'Flat Lid 16oz Food Grade',
                    'unit' => 'dus',
                    'quantity' => 15,
                    'estimated_unit_price' => 120000,
                    'line_total' => 1800000,
                ]);
            }

            ApprovalStep::firstOrCreate(
                ['purchase_request_id' => $prPending->id, 'step_order' => 1],
                ['approver_user_id' => $manager->id, 'status' => 'pending']
            );
            ApprovalStep::firstOrCreate(
                ['purchase_request_id' => $prPending->id, 'step_order' => 2],
                ['approver_user_id' => $finance->id, 'status' => 'pending']
            );

            $prConverted = PurchaseRequest::firstOrCreate(
                ['pr_number' => 'PR-2026-0002'],
                [
                    'requester_id' => $requester->id,
                    'department_id' => $kitchenDept->id,
                    'suggested_vendor_id' => $roasterVendor->id,
                    'purchase_type' => PurchaseType::Goods,
                    'title' => 'Pengadaan Biji Kopi Arabika Gayo Batch Bulanan',
                    'justification' => 'Kebutuhan produksi espresso semua cabang bulan ini.',
                    'needed_by_date' => now()->addDays(2)->toDateString(),
                    'currency' => 'IDR',
                    'subtotal' => 18000000,
                    'tax_rate' => 11.00,
                    'tax_amount' => 1980000,
                    'total_amount' => 19980000,
                    'status' => PurchaseRequestStatus::ConvertedToPo,
                    'submitted_at' => now()->subDays(4),
                    'approved_at' => now()->subDays(3),
                ]
            );

            $po = PurchaseOrder::firstOrCreate(
                ['po_number' => 'PO-2026-0001'],
                [
                    'purchase_request_id' => $prConverted->id,
                    'vendor_id' => $roasterVendor->id,
                    'department_id' => $kitchenDept->id,
                    'issued_by_user_id' => $finance->id,
                    'purchase_type' => PurchaseType::Goods,
                    'currency' => 'IDR',
                    'subtotal' => 18000000,
                    'tax_rate' => 11.00,
                    'tax_amount' => 1980000,
                    'total_amount' => 19980000,
                    'payment_terms_days' => 14,
                    'shipping_address' => 'Central Kitchen Jl. Kemang Timur No. 18, Jakarta',
                    'status' => PurchaseOrderStatus::PartiallyReceived,
                    'sent_at' => now()->subDays(3),
                    'vendor_confirmed_at' => now()->subDays(2),
                    'vendor_eta_date' => now()->addDay()->toDateString(),
                ]
            );

            $poItem = $po->items()->first() ?? PurchaseOrderItem::create([
                'purchase_order_id' => $po->id,
                'catalog_item_id' => $beanCatalog->id,
                'item_name' => $beanCatalog->name,
                'unit' => 'kg',
                'quantity_ordered' => 100,
                'quantity_received' => 80,
                'unit_price' => 180000,
                'line_total' => 18000000,
            ]);

            $grn = GoodsReceipt::firstOrCreate(
                ['grn_number' => 'GRN-2026-0001'],
                [
                    'purchase_order_id' => $po->id,
                    'received_by_user_id' => $requester->id,
                    'received_at' => now()->subDay(),
                    'delivery_note_number' => 'SJ-GRM-8821',
                    'notes' => 'Diterima 80kg, sisa 20kg menyusul pengiriman kedua.',
                ]
            );

            if ($grn->items()->count() === 0) {
                GoodsReceiptItem::create([
                    'goods_receipt_id' => $grn->id,
                    'purchase_order_item_id' => $poItem->id,
                    'quantity_received' => 80,
                    'condition_notes' => 'Kemasan baik dan tersegel',
                ]);
            }

            $invoice = VendorInvoice::firstOrCreate(
                ['vendor_id' => $roasterVendor->id, 'invoice_number' => 'INV-GRM-2026-041'],
                [
                    'purchase_order_id' => $po->id,
                    'invoice_date' => now()->toDateString(),
                    'due_date' => now()->addDays(14)->toDateString(),
                    'currency' => 'IDR',
                    'subtotal' => 18500000,
                    'tax_amount' => 2035000,
                    'total_amount' => 20535000,
                    'submitted_by' => 'vendor_magic_link',
                    'match_status' => InvoiceMatchStatus::VarianceDetected,
                    'match_summary_json' => [
                        'issues' => ['qty_overbilled', 'price_mismatch'],
                        'ordered_qty' => 100,
                        'received_qty' => 80,
                        'billed_qty' => 100,
                        'price_variance_percent' => 2.78,
                    ],
                    'payment_status' => PaymentStatus::Unpaid,
                ]
            );

            if ($invoice->items()->count() === 0) {
                VendorInvoiceItem::create([
                    'vendor_invoice_id' => $invoice->id,
                    'purchase_order_item_id' => $poItem->id,
                    'item_name' => $beanCatalog->name,
                    'quantity_billed' => 100,
                    'unit_price_billed' => 185000,
                    'line_total' => 18500000,
                ]);
            }

            $growthPlan = Plan::where('code', 'growth')->first();
            if ($growthPlan) {
                Subscription::firstOrCreate(
                    ['organization_id' => $org->id, 'status' => 'trialing'],
                    [
                        'plan_id' => $growthPlan->id,
                        'gateway' => 'sandbox',
                        'currency' => 'IDR',
                        'trial_ends_at' => $org->trial_ends_at,
                        'current_period_start' => now(),
                        'current_period_end' => $org->trial_ends_at,
                    ]
                );
            }

            if (AuditLog::count() === 0) {
                AuditLog::create([
                    'actor_user_id' => $requester->id,
                    'actor_label' => $requester->name,
                    'event' => 'pr.submitted',
                    'auditable_type' => PurchaseRequest::class,
                    'auditable_id' => $prPending->id,
                    'new_values_json' => ['pr_number' => $prPending->pr_number, 'total_amount' => 8325000],
                    'created_at' => now()->subHours(4),
                ]);
                AuditLog::create([
                    'actor_user_id' => null,
                    'actor_label' => $roasterVendor->name.' (Magic Link)',
                    'event' => 'invoice.variance_detected',
                    'auditable_type' => VendorInvoice::class,
                    'auditable_id' => $invoice->id,
                    'new_values_json' => ['invoice_number' => $invoice->invoice_number, 'issues' => ['qty_overbilled', 'price_mismatch']],
                    'created_at' => now()->subMinutes(45),
                ]);
            }
        });
    }
}
