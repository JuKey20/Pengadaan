import type { ErrorInfo, ReactNode } from 'react';
import { Component } from 'react';

type AppErrorBoundaryProps = {
    children: ReactNode;
};

type AppErrorBoundaryState = {
    hasError: boolean;
    errorMessage: string | null;
};

export class AppErrorBoundary extends Component<
    AppErrorBoundaryProps,
    AppErrorBoundaryState
> {
    constructor(props: AppErrorBoundaryProps) {
        super(props);
        this.state = {
            hasError: false,
            errorMessage: null,
        };
    }

    static getDerivedStateFromError(error: Error): AppErrorBoundaryState {
        return {
            hasError: true,
            errorMessage: error.message || 'Unexpected rendering error.',
        };
    }

    componentDidCatch(error: Error, info: ErrorInfo): void {
        if (import.meta.env.DEV) {
            console.error('[Pengadaan ErrorBoundary]', error, info);
        }
    }

    handleReload = (): void => {
        if (typeof window !== 'undefined') {
            window.location.reload();
        }
    };

    render(): ReactNode {
        if (this.state.hasError) {
            return (
                <div className="flex min-h-screen w-full items-center justify-center bg-background p-6 text-foreground">
                    <div
                        role="alert"
                        className="w-full max-w-md space-y-4 rounded-lg border border-border bg-card p-6 shadow-xs"
                    >
                        <div className="space-y-1">
                            <h1 className="text-lg font-semibold tracking-tight">
                                Terjadi Kendala Tampilan
                            </h1>
                            <p className="text-sm text-muted-foreground">
                                Halaman gagal dimuat dengan benar. Data Anda
                                tetap aman. Muat ulang halaman untuk
                                melanjutkan.
                            </p>
                        </div>
                        {this.state.errorMessage && (
                            <p className="rounded-md border border-border bg-muted/40 p-3 font-mono text-xs break-words text-muted-foreground">
                                {this.state.errorMessage}
                            </p>
                        )}
                        <button
                            type="button"
                            onClick={this.handleReload}
                            className="inline-flex min-h-11 w-full cursor-pointer items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
                        >
                            Muat Ulang Halaman
                        </button>
                    </div>
                </div>
            );
        }

        return this.props.children;
    }
}
