<?php

namespace App\Enums;

enum OrganizationRole: string
{
    case Owner = 'owner';
    case Admin = 'admin';
    case Finance = 'finance';
    case Approver = 'approver';
    case Requester = 'requester';

    public function hasCompanyWideVisibility(): bool
    {
        return in_array($this, [self::Owner, self::Admin, self::Finance], true);
    }

    public function canManageOrganization(): bool
    {
        return in_array($this, [self::Owner, self::Admin], true);
    }

    public function canManageBilling(): bool
    {
        return $this === self::Owner;
    }

    public function canManageMasterData(): bool
    {
        return in_array($this, [self::Owner, self::Admin, self::Finance], true);
    }

    public function canManageApprovalRules(): bool
    {
        return in_array($this, [self::Owner, self::Admin], true);
    }

    public function canApprove(): bool
    {
        return in_array($this, [self::Owner, self::Admin, self::Finance, self::Approver], true);
    }

    public function canManageFinance(): bool
    {
        return in_array($this, [self::Owner, self::Admin, self::Finance], true);
    }
}
