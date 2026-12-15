<?php

use App\Http\Controllers\ApprovalRuleController;
use App\Http\Controllers\BudgetController;
use App\Http\Controllers\CatalogItemController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\DepartmentController;
use App\Http\Controllers\LocaleController;
use App\Http\Controllers\MediaController;
use App\Http\Controllers\OrganizationOnboardingController;
use App\Http\Controllers\OrganizationSwitchController;
use App\Http\Controllers\OrgSettingsController;
use App\Http\Controllers\TeamController;
use App\Http\Controllers\VendorController;
use Illuminate\Support\Facades\Route;

Route::inertia('/', 'welcome')->name('home');

Route::post('locale', [LocaleController::class, 'update'])->name('locale.update');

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

    Route::get('departments', [DepartmentController::class, 'index'])->name('departments.index');
    Route::post('departments', [DepartmentController::class, 'store'])->name('departments.store');
    Route::patch('departments/{department}', [DepartmentController::class, 'update'])->name('departments.update');

    Route::get('budgets', [BudgetController::class, 'index'])->name('budgets.index');
    Route::post('budgets', [BudgetController::class, 'store'])->name('budgets.store');

    Route::get('vendors', [VendorController::class, 'index'])->name('vendors.index');
    Route::post('vendors', [VendorController::class, 'store'])->name('vendors.store');

    Route::get('catalog-items', [CatalogItemController::class, 'index'])->name('catalog-items.index');
    Route::post('catalog-items', [CatalogItemController::class, 'store'])->name('catalog-items.store');

    Route::get('approval-rules', [ApprovalRuleController::class, 'index'])->name('approval-rules.index');
    Route::post('approval-rules', [ApprovalRuleController::class, 'store'])->name('approval-rules.store');
    Route::delete('approval-rules/{approvalRule}', [ApprovalRuleController::class, 'destroy'])->name('approval-rules.destroy');

    Route::get('team', [TeamController::class, 'index'])->name('team.index');
    Route::post('team/invites', [TeamController::class, 'storeInvite'])->name('team.invites.store');
    Route::patch('team/members/{member}', [TeamController::class, 'updateRole'])->name('team.members.update');

    Route::get('org-settings', [OrgSettingsController::class, 'edit'])->name('org-settings.edit');
    Route::patch('org-settings', [OrgSettingsController::class, 'update'])->name('org-settings.update');
    Route::post('org-settings/logo', [OrgSettingsController::class, 'uploadLogo'])->name('org-settings.logo.store');
    Route::delete('org-settings/logo', [OrgSettingsController::class, 'deleteLogo'])->name('org-settings.logo.destroy');

    Route::get('media/org-logo/{orgUlid}', [MediaController::class, 'orgLogo'])->name('media.org-logo');
});

require __DIR__.'/settings.php';
