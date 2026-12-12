import type { Auth } from '@/types/auth';
import type {
    FlashMessages,
    OrganizationOption,
    TenantInfo,
} from '@/types/tenant';

declare module 'react' {
    interface InputHTMLAttributes<T> {
        passwordrules?: string;
    }
}

declare module '@inertiajs/core' {
    export interface InertiaConfig {
        sharedPageProps: {
            name: string;
            locale: 'id' | 'en';
            translations: Record<string, unknown>;
            auth: Auth;
            sidebarOpen: boolean;
            tenant: TenantInfo | null;
            organizations: OrganizationOption[];
            flash: FlashMessages;
            [key: string]: unknown;
        };
    }
}
