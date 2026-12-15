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
                'locale' => 'id',
            ]
        );

        $finance = User::firstOrCreate(
            ['email' => 'finance@kopinusantara.demo'],
            [
                'name' => 'Siti Rahayu (Finance)',
                'password' => Hash::make('password'),
                'locale' => 'id',
            ]
        );

        $manager = User::firstOrCreate(
            ['email' => 'manager@kopinusantara.demo'],
            [
                'name' => 'Andi Pratama (Ops Manager)',
                'password' => Hash::make('password'),
                'locale' => 'id',
            ]
        );

        $requester = User::firstOrCreate(
            ['email' => 'staff@kopinusantara.demo'],
            [
                'name' => 'Dewi Lestari (Outlet Staff)',
                'password' => Hash::make('password'),
                'locale' => 'id',
            ]
        );

        foreach ([$owner, $finance, $manager, $requester] as $demoUser) {
            if ($demoUser->email_verified_at === null) {
                $demoUser->forceFill(['email_verified_at' => now()])->save();
            }
        }

        $org = Organization::firstOrCreate(
            ['slug' => 'kopi-nusantara-ops'],
            [
                'name' => 'PT Kopi Nusantara Ops',
                'currency' => 'IDR',
                'locale' => 'id',
                'tax_lbl' => 'PPN',
                'tax_pct' => 11.00,
                'po_pfx' => 'PO',
                'po_seq' => 2,
                'pr_pfx' => 'PR',
                'pr_seq' => 3,
                'grn_pfx' => 'GRN',
                'grn_seq' => 2,
                'budget_mode' => 'warn',
                'tol_pct' => 1.00,
                'is_demo' => true,
                'trial_end' => now()->addDays(14),
            ]
        );

        /** @var TenantContext $tenant */
        $tenant = app(TenantContext::class);

        $tenant->runAs($org, function () use ($org, $owner, $finance, $manager, $requester): void {
            $opsDept = Department::firstOrCreate(
                ['code' => 'OPS'],
                ['name' => 'Operasional Cabang', 'mgr_id' => $manager->id, 'is_active' => true]
            );
            $kitchenDept = Department::firstOrCreate(
                ['code' => 'CKT'],
                ['name' => 'Central Kitchen', 'mgr_id' => $manager->id, 'is_active' => true]
            );
            $mktDept = Department::firstOrCreate(
                ['code' => 'MKT'],
                ['name' => 'Marketing & Branding', 'mgr_id' => $owner->id, 'is_active' => true]
            );
            $itDept = Department::firstOrCreate(
                ['code' => 'ITG'],
                ['name' => 'IT & General Affairs', 'mgr_id' => $finance->id, 'is_active' => true]
            );

            $opsDept->managers()->syncWithoutDetaching([$manager->id => ['org_id' => $org->id]]);
            $kitchenDept->managers()->syncWithoutDetaching([$manager->id => ['org_id' => $org->id]]);

            $members = [
                [$owner, $opsDept, OrganizationRole::Owner, '628110000001'],
                [$finance, $itDept, OrganizationRole::Finance, '628110000002'],
                [$manager, $opsDept, OrganizationRole::Approver, '628110000003'],
                [$requester, $kitchenDept, OrganizationRole::Requester, '628110000004'],
            ];

            foreach ($members as [$user, $dept, $role, $wa]) {
                OrganizationMember::updateOrCreate(
                    ['org_id' => $org->id, 'user_id' => $user->id],
                    [
                        'dept_id' => $dept->id,
                        'role' => $role,
                        'wa_phone' => $wa,
                        'is_active' => true,
                    ]
                );

                if (! $user->curr_org_id) {
                    $user->forceFill(['curr_org_id' => $org->id])->save();
                }
            }

            $monthStart = now()->startOfMonth()->toDateString();
            $monthEnd = now()->endOfMonth()->toDateString();

            foreach ([[$opsDept, 45000000], [$kitchenDept, 85000000], [$mktDept, 25000000], [$itDept, 30000000]] as [$dept, $amount]) {
                Budget::firstOrCreate(
                    [
                        'dept_id' => $dept->id,
                        'period_type' => 'monthly',
                        'start_dt' => $monthStart,
                        'end_dt' => $monthEnd,
                    ],
                    [
                        'currency' => 'IDR',
                        'alloc_amt' => $amount,
                    ]
                );
            }

            $roasterVendor = Vendor::firstOrCreate(
                ['code' => 'VND-001'],
                [
                    'name' => 'CV Gayo Roastery Mandiri',
                    'pic_name' => 'Hendra Wijaya',
                    'email' => 'order@gayoroastery.example',
                    'wa_phone' => '6281234567890',
                    'address' => 'Jl. Raya Kemang No. 42, Jakarta Selatan',
                    'tax_id' => '01.234.567.8-012.000',
                    'bank_name' => 'BCA',
                    'bank_acct' => '1234567890',
                    'bank_hold' => 'CV Gayo Roastery Mandiri',
                    'pay_days' => 14,
                ]
            );

            $packagingVendor = Vendor::firstOrCreate(
                ['code' => 'VND-002'],
                [
                    'name' => 'PT Kemas Prima Indonesia',
                    'pic_name' => 'Rina Kusuma',
                    'email' => 'sales@kemasprima.example',
                    'wa_phone' => '6281298765432',
                    'address' => 'Kawasan Industri Jababeka, Cikarang',
                    'pay_days' => 30,
                ]
            );

            $cupCatalog = CatalogItem::firstOrCreate(
                ['sku' => 'CUP-16OZ'],
                [
                    'name' => 'Paper Cup 16oz Double Wall (Logo)',
                    'unit' => 'dus',
                    'buy_type' => PurchaseType::Goods,
                    'vendor_id' => $packagingVendor->id,
                    'currency' => 'IDR',
                    'last_price' => 380000,
                ]
            );

            $beanCatalog = CatalogItem::firstOrCreate(
                ['sku' => 'BEAN-GAYO-1KG'],
                [
                    'name' => 'Arabika Gayo Roasted Medium 1kg',
                    'unit' => 'kg',
                    'buy_type' => PurchaseType::Goods,
                    'vendor_id' => $roasterVendor->id,
                    'currency' => 'IDR',
                    'last_price' => 180000,
                ]
            );

            CatalogItem::firstOrCreate(
                ['sku' => 'SVC-AC-MAINT'],
                [
                    'name' => 'Servis & Cuci AC Berkala Outlet',
                    'unit' => 'unit',
                    'buy_type' => PurchaseType::Service,
                    'currency' => 'IDR',
                    'last_price' => 150000,
                ]
            );

            $ruleSmall = ApprovalRule::firstOrCreate(
                ['name' => 'Persetujuan Standar (< Rp 5 Juta)'],
                [
                    'dept_id' => null,
                    'min_amt' => 0,
                    'max_amt' => 5000000,
                    'priority' => 10,
                    'is_active' => true,
                ]
            );
            ApprovalRuleStep::firstOrCreate(
                ['rule_id' => $ruleSmall->id, 'step_no' => 1],
                ['aprv_type' => 'department_manager']
            );

            $ruleLarge = ApprovalRule::firstOrCreate(
                ['name' => 'Persetujuan Besar (>= Rp 5 Juta)'],
                [
                    'dept_id' => null,
                    'min_amt' => 5000000,
                    'max_amt' => null,
                    'priority' => 20,
                    'is_active' => true,
                ]
            );
            ApprovalRuleStep::firstOrCreate(
                ['rule_id' => $ruleLarge->id, 'step_no' => 1],
                ['aprv_type' => 'department_manager']
            );
            ApprovalRuleStep::firstOrCreate(
                ['rule_id' => $ruleLarge->id, 'step_no' => 2],
                ['aprv_type' => 'role_finance']
            );

            $prPending = PurchaseRequest::firstOrCreate(
                ['pr_no' => 'PR-2026-0001'],
                [
                    'req_uid' => $requester->id,
                    'dept_id' => $kitchenDept->id,
                    'vendor_id' => $packagingVendor->id,
                    'buy_type' => PurchaseType::Goods,
                    'title' => 'Restock Cup 16oz & Tutup Lid Cabang Selatan',
                    'reason' => 'Stok cup tinggal cukup untuk 5 hari operasional.',
                    'need_dt' => now()->addDays(5)->toDateString(),
                    'currency' => 'IDR',
                    'subtotal' => 7500000,
                    'tax_pct' => 11.00,
                    'tax_amt' => 825000,
                    'total_amt' => 8325000,
                    'status' => PurchaseRequestStatus::PendingApproval,
                    'submit_at' => now()->subHours(4),
                ]
            );

            if ($prPending->items()->count() === 0) {
                PurchaseRequestItem::create([
                    'pr_id' => $prPending->id,
                    'item_id' => $cupCatalog->id,
                    'item_name' => $cupCatalog->name,
                    'unit' => 'dus',
                    'qty' => 15,
                    'unit_price' => 380000,
                    'line_total' => 5700000,
                ]);
                PurchaseRequestItem::create([
                    'pr_id' => $prPending->id,
                    'item_name' => 'Flat Lid 16oz Food Grade',
                    'unit' => 'dus',
                    'qty' => 15,
                    'unit_price' => 120000,
                    'line_total' => 1800000,
                ]);
            }

            ApprovalStep::firstOrCreate(
                ['pr_id' => $prPending->id, 'step_no' => 1],
                ['aprv_uid' => $manager->id, 'status' => 'pending']
            );
            ApprovalStep::firstOrCreate(
                ['pr_id' => $prPending->id, 'step_no' => 2],
                ['aprv_uid' => $finance->id, 'status' => 'pending']
            );

            $prConverted = PurchaseRequest::firstOrCreate(
                ['pr_no' => 'PR-2026-0002'],
                [
                    'req_uid' => $requester->id,
                    'dept_id' => $kitchenDept->id,
                    'vendor_id' => $roasterVendor->id,
                    'buy_type' => PurchaseType::Goods,
                    'title' => 'Pengadaan Biji Kopi Arabika Gayo Batch Bulanan',
                    'reason' => 'Kebutuhan produksi espresso semua cabang bulan ini.',
                    'need_dt' => now()->addDays(2)->toDateString(),
                    'currency' => 'IDR',
                    'subtotal' => 18000000,
                    'tax_pct' => 11.00,
                    'tax_amt' => 1980000,
                    'total_amt' => 19980000,
                    'status' => PurchaseRequestStatus::ConvertedToPo,
                    'submit_at' => now()->subDays(4),
                    'aprv_at' => now()->subDays(3),
                ]
            );

            $po = PurchaseOrder::firstOrCreate(
                ['po_no' => 'PO-2026-0001'],
                [
                    'pr_id' => $prConverted->id,
                    'vendor_id' => $roasterVendor->id,
                    'dept_id' => $kitchenDept->id,
                    'issuer_uid' => $finance->id,
                    'buy_type' => PurchaseType::Goods,
                    'currency' => 'IDR',
                    'subtotal' => 18000000,
                    'tax_pct' => 11.00,
                    'tax_amt' => 1980000,
                    'total_amt' => 19980000,
                    'pay_days' => 14,
                    'ship_addr' => 'Central Kitchen Jl. Kemang Timur No. 18, Jakarta',
                    'status' => PurchaseOrderStatus::PartiallyReceived,
                    'sent_at' => now()->subDays(3),
                    'v_conf_at' => now()->subDays(2),
                    'v_eta_dt' => now()->addDay()->toDateString(),
                ]
            );

            $poItem = $po->items()->first() ?? PurchaseOrderItem::create([
                'po_id' => $po->id,
                'item_id' => $beanCatalog->id,
                'item_name' => $beanCatalog->name,
                'unit' => 'kg',
                'qty_ord' => 100,
                'qty_rcv' => 80,
                'unit_price' => 180000,
                'line_total' => 18000000,
            ]);

            $grn = GoodsReceipt::firstOrCreate(
                ['grn_no' => 'GRN-2026-0001'],
                [
                    'po_id' => $po->id,
                    'rcv_uid' => $requester->id,
                    'rcv_at' => now()->subDay(),
                    'sj_no' => 'SJ-GRM-8821',
                    'notes' => 'Diterima 80kg, sisa 20kg menyusul pengiriman kedua.',
                ]
            );

            if ($grn->items()->count() === 0) {
                GoodsReceiptItem::create([
                    'grn_id' => $grn->id,
                    'po_item_id' => $poItem->id,
                    'qty_rcv' => 80,
                    'cond_note' => 'Kemasan baik dan tersegel',
                ]);
            }

            $invoice = VendorInvoice::firstOrCreate(
                ['vendor_id' => $roasterVendor->id, 'inv_no' => 'INV-GRM-2026-041'],
                [
                    'po_id' => $po->id,
                    'inv_dt' => now()->toDateString(),
                    'due_dt' => now()->addDays(14)->toDateString(),
                    'currency' => 'IDR',
                    'subtotal' => 18500000,
                    'tax_amt' => 2035000,
                    'total_amt' => 20535000,
                    'src_type' => 'vendor_magic_link',
                    'match_stat' => InvoiceMatchStatus::VarianceDetected,
                    'match_json' => [
                        'issues' => ['qty_overbilled', 'price_mismatch'],
                        'ordered_qty' => 100,
                        'received_qty' => 80,
                        'billed_qty' => 100,
                        'price_variance_percent' => 2.78,
                    ],
                    'pay_stat' => PaymentStatus::Unpaid,
                ]
            );

            if ($invoice->items()->count() === 0) {
                VendorInvoiceItem::create([
                    'inv_id' => $invoice->id,
                    'po_item_id' => $poItem->id,
                    'item_name' => $beanCatalog->name,
                    'qty_bill' => 100,
                    'unit_price' => 185000,
                    'line_total' => 18500000,
                ]);
            }

            $growthPlan = Plan::where('code', 'growth')->first();
            if ($growthPlan) {
                Subscription::firstOrCreate(
                    ['org_id' => $org->id, 'status' => 'trialing'],
                    [
                        'plan_id' => $growthPlan->id,
                        'gateway' => 'sandbox',
                        'currency' => 'IDR',
                        'trial_end' => $org->trial_end,
                        'start_at' => now(),
                        'end_at' => $org->trial_end,
                    ]
                );
            }

            if (AuditLog::count() === 0) {
                AuditLog::create([
                    'actor_uid' => $requester->id,
                    'actor_lbl' => $requester->name,
                    'event' => 'pr.submitted',
                    'aud_type' => PurchaseRequest::class,
                    'aud_id' => $prPending->id,
                    'new_json' => ['pr_no' => $prPending->pr_no, 'total_amt' => 8325000],
                    'created_at' => now()->subHours(4),
                ]);
                AuditLog::create([
                    'actor_uid' => null,
                    'actor_lbl' => $roasterVendor->name.' (Magic Link)',
                    'event' => 'invoice.variance_detected',
                    'aud_type' => VendorInvoice::class,
                    'aud_id' => $invoice->id,
                    'new_json' => ['inv_no' => $invoice->inv_no, 'issues' => ['qty_overbilled', 'price_mismatch']],
                    'created_at' => now()->subMinutes(45),
                ]);
            }
        });
    }
}
