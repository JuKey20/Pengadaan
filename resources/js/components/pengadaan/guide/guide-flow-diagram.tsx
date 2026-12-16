import {
    ArrowDown,
    ArrowRight,
    Building2,
    CheckSquare,
    CreditCard,
    FilePlus2,
    FileSpreadsheet,
    LayoutGrid,
    PackageCheck,
    ReceiptText,
    Scale,
    Settings2,
    ShieldCheck,
    Smartphone,
    Users,
    Wallet,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type {
    GuideFlowIconKey,
    GuideFlowNode,
} from '@/data/user-guide-content';
import { pickText } from '@/data/user-guide-content';
import { useTranslation } from '@/hooks/use-translation';

const ICON_MAP: Record<GuideFlowIconKey, LucideIcon> = {
    building: Building2,
    wallet: Wallet,
    'file-plus': FilePlus2,
    'check-square': CheckSquare,
    receipt: ReceiptText,
    'package-check': PackageCheck,
    'shield-check': ShieldCheck,
    'file-spreadsheet': FileSpreadsheet,
    settings: Settings2,
    users: Users,
    'credit-card': CreditCard,
    smartphone: Smartphone,
    'layout-grid': LayoutGrid,
    scale: Scale,
};

type GuideFlowDiagramProps = {
    steps: GuideFlowNode[];
    onSelectSlide: (slideIndex: number) => void;
};

export function GuideFlowDiagram({
    steps,
    onSelectSlide,
}: GuideFlowDiagramProps) {
    const { locale, t } = useTranslation();

    return (
        <div className="space-y-4 rounded-xl border border-border bg-muted/35 p-4 sm:p-5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {steps.map((node, index) => {
                    const Icon = ICON_MAP[node.icon];
                    const isLast = index === steps.length - 1;

                    return (
                        <div
                            key={`${node.stepNumber}-${node.icon}`}
                            className="flex flex-col items-stretch gap-2 sm:flex-row sm:items-center"
                        >
                            <button
                                type="button"
                                onClick={() =>
                                    onSelectSlide(node.targetSlideIndex)
                                }
                                className="card-interactive group flex min-h-24 flex-1 cursor-pointer flex-col justify-between rounded-xl border border-border bg-card p-3.5 text-left hover:border-primary/45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                            >
                                <div className="flex items-center justify-between gap-2">
                                    <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                                        <Icon
                                            className="size-4"
                                            aria-hidden="true"
                                        />
                                    </span>
                                    <span className="font-display text-xl font-medium text-primary/80 tabular-nums">
                                        {node.stepNumber}
                                    </span>
                                </div>
                                <div className="mt-2.5 space-y-0.5">
                                    <p className="text-sm font-semibold text-foreground group-hover:text-primary">
                                        {pickText(node.label, locale)}
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        {pickText(node.caption, locale)}
                                    </p>
                                </div>
                            </button>

                            {!isLast && (
                                <div
                                    aria-hidden="true"
                                    className="flex shrink-0 items-center justify-center text-muted-foreground/60"
                                >
                                    <ArrowDown className="size-4 sm:hidden" />
                                    <ArrowRight className="hidden size-4 sm:block" />
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>

            <p className="text-center text-xs text-muted-foreground">
                {t('guide.flow_hint')}
            </p>
        </div>
    );
}
