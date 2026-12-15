export type TenantPermissions = {
    can_manage_master_data: boolean;
    can_manage_approval_rules: boolean;
    can_manage_organization: boolean;
    can_manage_billing: boolean;
    can_approve: boolean;
    can_manage_finance: boolean;
};

export type TenantInfo = {
    id: number;
    ulid: string;
    name: string;
    slug: string;
    logo_path: string | null;
    default_currency: string;
    default_locale: 'id' | 'en';
    tax_label: string;
    default_tax_rate: number;
    budget_enforcement_mode: 'warn' | 'block';
    invoice_tolerance_percent: number;
    is_demo: boolean;
    is_read_only: boolean;
    plan_code: string;
    plan_name: string;
    subscription_status: 'trialing' | 'active' | 'expired';
    trial_ends_at: string | null;
    trial_days_left: number;
    role: 'owner' | 'admin' | 'finance' | 'approver' | 'requester' | null;
    pending_approvals_count: number;
    permissions: TenantPermissions;
};

export type OrganizationOption = {
    id: number;
    ulid: string;
    name: string;
    default_currency: string;
    role: string;
};

export type FlashMessages = {
    success: string | null;
    error: string | null;
};
