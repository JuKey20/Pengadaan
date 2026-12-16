<?php

use App\Http\Controllers\AccountingExportController;
use App\Http\Controllers\ApprovalInboxController;
use App\Http\Controllers\ApprovalRuleController;
use App\Http\Controllers\AuditLogController;
use App\Http\Controllers\BillingController;
use App\Http\Controllers\BillingWebhookController;
use App\Http\Controllers\BudgetController;
use App\Http\Controllers\CatalogItemController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\DemoLoginController;
use App\Http\Controllers\DepartmentController;
use App\Http\Controllers\GoodsReceiptController;
use App\Http\Controllers\LandingController;
use App\Http\Controllers\LocaleController;
use App\Http\Controllers\MagicApprovalController;
use App\Http\Controllers\MediaController;
use App\Http\Controllers\OrganizationOnboardingController;
use App\Http\Controllers\OrganizationSwitchController;
use App\Http\Controllers\OrgSettingsController;
use App\Http\Controllers\PurchaseOrderController;
use App\Http\Controllers\PurchaseRequestController;
use App\Http\Controllers\TeamController;
use App\Http\Controllers\UserGuideController;
use App\Http\Controllers\VendorController;
use App\Http\Controllers\VendorInvoiceController;
use App\Http\Controllers\VendorPortalController;
use Illuminate\Support\Facades\Route;

Route::get('/', LandingController::class)->name('home');

Route::post('locale', [LocaleController::class, 'update'])->name('locale.update');

Route::middleware(['throttle:20,1'])->group(function (): void {
    Route::post('demo-login', [DemoLoginController::class, 'login'])->name('demo.login');

    Route::get('approve/{token}', [MagicApprovalController::class, 'show'])
        ->name('magic-approval.show');
    Route::post('approve/{token}', [MagicApprovalController::class, 'decide'])
        ->name('magic-approval.decide');

    Route::get('v/po/{token}', [VendorPortalController::class, 'show'])
        ->name('vendor-portal.show');
    Route::get('v/po/{token}/pdf', [VendorPortalController::class, 'downloadPdf'])
        ->name('vendor-portal.pdf');
    Route::post('v/po/{token}/confirm', [VendorPortalController::class, 'confirm'])
        ->name('vendor-portal.confirm');
    Route::post('v/po/{token}/invoices', [VendorPortalController::class, 'uploadInvoice'])
        ->name('vendor-portal.invoices.store');
});

Route::post('webhooks/midtrans', [BillingWebhookController::class, 'midtrans'])->name('webhooks.midtrans');
Route::post('webhooks/lemonsqueezy', [BillingWebhookController::class, 'lemonSqueezy'])->name('webhooks.lemonsqueezy');

Route::middleware(['auth'])->group(function (): void {
    Route::get('onboarding/organization', [OrganizationOnboardingController::class, 'create'])
        ->name('onboarding.organization.create');
    Route::post('onboarding/organization', [OrganizationOnboardingController::class, 'store'])
        ->name('onboarding.organization.store');

    Route::post('organizations/switch', [OrganizationSwitchController::class, 'store'])
        ->name('organizations.switch');

    Route::post('invites/{token}/accept', [TeamController::class, 'acceptInvite'])
        ->name('invites.accept');
});

Route::middleware(['auth', 'verified', 'tenant'])->group(function (): void {
    Route::get('dashboard', DashboardController::class)->name('dashboard');
    Route::get('guide', UserGuideController::class)->name('guide.index');
    Route::post('demo/switch-role', [DemoLoginController::class, 'switchRole'])->name('demo.switch-role');

    // Always readable even in post-trial Read-Only Mode (including Accounting Export & Billing)
    Route::get('purchase-requests', [PurchaseRequestController::class, 'index'])->name('purchase-requests.index');
    Route::get('purchase-requests/create', [PurchaseRequestController::class, 'create'])->name('purchase-requests.create');
    Route::get('purchase-requests/{purchaseRequest}', [PurchaseRequestController::class, 'show'])->name('purchase-requests.show');
    Route::get('purchase-requests/{purchaseRequest}/edit', [PurchaseRequestController::class, 'edit'])->name('purchase-requests.edit');

    Route::get('purchase-orders', [PurchaseOrderController::class, 'index'])->name('purchase-orders.index');
    Route::get('purchase-orders/{purchaseOrder}', [PurchaseOrderController::class, 'show'])->name('purchase-orders.show');
    Route::get('purchase-orders/{purchaseOrder}/pdf', [PurchaseOrderController::class, 'downloadPdf'])->name('purchase-orders.pdf');

    Route::get('goods-receipts', [GoodsReceiptController::class, 'index'])->name('goods-receipts.index');

    Route::get('invoices', [VendorInvoiceController::class, 'index'])->name('invoices.index');
    Route::get('invoices/{vendorInvoice}', [VendorInvoiceController::class, 'show'])->name('invoices.show');

    Route::get('approvals', [ApprovalInboxController::class, 'index'])->name('approvals.index');

    Route::get('audit-logs', [AuditLogController::class, 'index'])->name('audit-logs.index');
    Route::get('reports/export', [AccountingExportController::class, 'index'])->name('reports.export.index');
    Route::get('reports/export/download', [AccountingExportController::class, 'download'])->name('reports.export.download');

    Route::get('billing', [BillingController::class, 'index'])->name('billing.index');
    Route::post('billing/checkout', [BillingController::class, 'checkout'])->name('billing.checkout');

    Route::get('departments', [DepartmentController::class, 'index'])->name('departments.index');
    Route::get('budgets', [BudgetController::class, 'index'])->name('budgets.index');
    Route::get('vendors', [VendorController::class, 'index'])->name('vendors.index');
    Route::get('catalog-items', [CatalogItemController::class, 'index'])->name('catalog-items.index');
    Route::get('approval-rules', [ApprovalRuleController::class, 'index'])->name('approval-rules.index');
    Route::get('team', [TeamController::class, 'index'])->name('team.index');

    Route::get('org-settings', [OrgSettingsController::class, 'edit'])->name('org-settings.edit');
    Route::patch('org-settings', [OrgSettingsController::class, 'update'])->name('org-settings.update');
    Route::post('org-settings/logo', [OrgSettingsController::class, 'uploadLogo'])->name('org-settings.logo.store');
    Route::delete('org-settings/logo', [OrgSettingsController::class, 'deleteLogo'])->name('org-settings.logo.destroy');

    Route::get('media/org-logo/{orgUlid}', [MediaController::class, 'orgLogo'])->name('media.org-logo');
    Route::get('media/invoice-file/{invoiceUlid}', [MediaController::class, 'invoiceFile'])->name('media.invoice-file');
    Route::get('media/grn-file/{grnUlid}', [MediaController::class, 'grnFile'])->name('media.grn-file');
    Route::get('media/payment-proof/{invoiceUlid}', [MediaController::class, 'paymentProof'])->name('media.payment-proof');

    // Operational write routes guarded by post-trial Read-Only Mode ('writable')
    Route::middleware(['writable'])->group(function (): void {
        Route::post('purchase-requests', [PurchaseRequestController::class, 'store'])->name('purchase-requests.store');
        Route::patch('purchase-requests/{purchaseRequest}', [PurchaseRequestController::class, 'update'])->name('purchase-requests.update');
        Route::post('purchase-requests/{purchaseRequest}/submit', [PurchaseRequestController::class, 'submit'])->name('purchase-requests.submit');
        Route::post('purchase-requests/{purchaseRequest}/duplicate', [PurchaseRequestController::class, 'duplicate'])->name('purchase-requests.duplicate');
        Route::post('purchase-requests/{purchaseRequest}/cancel', [PurchaseRequestController::class, 'cancel'])->name('purchase-requests.cancel');
        Route::post('purchase-requests/{purchaseRequest}/dev-magic-link', [PurchaseRequestController::class, 'reissueDevLink'])
            ->name('purchase-requests.dev-magic-link');
        Route::post('purchase-requests/{purchaseRequest}/issue-po', [PurchaseOrderController::class, 'issueFromPr'])
            ->name('purchase-requests.issue-po');

        Route::post('purchase-orders/{purchaseOrder}/send', [PurchaseOrderController::class, 'send'])->name('purchase-orders.send');
        Route::post('purchase-orders/{purchaseOrder}/cancel', [PurchaseOrderController::class, 'cancel'])->name('purchase-orders.cancel');
        Route::post('purchase-orders/{purchaseOrder}/grns', [GoodsReceiptController::class, 'store'])->name('purchase-orders.grns.store');
        Route::post('purchase-orders/{purchaseOrder}/confirm-service', [GoodsReceiptController::class, 'confirmService'])
            ->name('purchase-orders.confirm-service');
        Route::post('purchase-orders/{purchaseOrder}/invoices/manual', [VendorInvoiceController::class, 'storeManual'])
            ->name('purchase-orders.invoices.manual');

        Route::post('invoices/{vendorInvoice}/rematch', [VendorInvoiceController::class, 'rematch'])->name('invoices.rematch');
        Route::post('invoices/{vendorInvoice}/override', [VendorInvoiceController::class, 'override'])->name('invoices.override');
        Route::post('invoices/{vendorInvoice}/payment', [VendorInvoiceController::class, 'updatePayment'])->name('invoices.payment');

        Route::post('approvals/{approvalStep}/decide', [ApprovalInboxController::class, 'decide'])->name('approvals.decide');

        Route::post('departments', [DepartmentController::class, 'store'])->name('departments.store');
        Route::patch('departments/{department}', [DepartmentController::class, 'update'])->name('departments.update');

        Route::post('budgets', [BudgetController::class, 'store'])->name('budgets.store');
        Route::post('vendors', [VendorController::class, 'store'])->name('vendors.store');
        Route::post('catalog-items', [CatalogItemController::class, 'store'])->name('catalog-items.store');
        Route::post('approval-rules', [ApprovalRuleController::class, 'store'])->name('approval-rules.store');
        Route::delete('approval-rules/{approvalRule}', [ApprovalRuleController::class, 'destroy'])->name('approval-rules.destroy');

        Route::post('team/invites', [TeamController::class, 'storeInvite'])->name('team.invites.store');
        Route::patch('team/members/{member}', [TeamController::class, 'updateRole'])->name('team.members.update');
    });
});

require __DIR__.'/settings.php';
