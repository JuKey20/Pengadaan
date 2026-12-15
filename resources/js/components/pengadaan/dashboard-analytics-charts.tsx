import {
    Bar,
    BarChart,
    CartesianGrid,
    Legend,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';
import { EmptyState } from '@/components/pengadaan/empty-state';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { useTranslation } from '@/hooks/use-translation';

export type MonthlySpendPoint = {
    month_key: string;
    month_label: string;
    committed: number;
    spent: number;
};

export type TopVendorPoint = {
    vendor_name: string;
    invoice_count: number;
    total_spend: number;
};

type DashboardAnalyticsChartsProps = {
    monthlySpend: MonthlySpendPoint[];
    topVendors: TopVendorPoint[];
    currency: string;
};

export default function DashboardAnalyticsCharts({
    monthlySpend,
    topVendors,
    currency,
}: DashboardAnalyticsChartsProps) {
    const { t, formatCurrency } = useTranslation();

    const hasMonthlySpend = monthlySpend.some(
        (row) => row.committed > 0 || row.spent > 0,
    );

    const compactCurrency = (value: number): string => {
        if (Math.abs(value) >= 1_000_000_000) {
            return `${(value / 1_000_000_000).toFixed(1)}B`;
        }
        if (Math.abs(value) >= 1_000_000) {
            return `${(value / 1_000_000).toFixed(1)}M`;
        }
        if (Math.abs(value) >= 1_000) {
            return `${(value / 1_000).toFixed(0)}K`;
        }
        return String(value);
    };

    return (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <Card className="lg:col-span-7">
                <CardHeader>
                    <CardTitle className="text-base">
                        {t('dashboard.monthly_spend_title')}
                    </CardTitle>
                    <CardDescription>
                        {t('dashboard.monthly_spend_desc')}
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    {!hasMonthlySpend ? (
                        <EmptyState message={t('dashboard.empty_chart_data')} />
                    ) : (
                        <div className="h-72 w-full min-w-0">
                            <ResponsiveContainer
                                width="100%"
                                height={288}
                                minWidth={0}
                                initialDimension={{ width: 520, height: 288 }}
                            >
                                <BarChart
                                    data={monthlySpend}
                                    margin={{
                                        top: 8,
                                        right: 12,
                                        left: 4,
                                        bottom: 4,
                                    }}
                                >
                                    <CartesianGrid
                                        strokeDasharray="3 3"
                                        vertical={false}
                                        className="stroke-border"
                                    />
                                    <XAxis
                                        dataKey="month_label"
                                        tick={{ fontSize: 12 }}
                                        tickLine={false}
                                        axisLine={false}
                                    />
                                    <YAxis
                                        tickFormatter={(v: number) =>
                                            compactCurrency(v)
                                        }
                                        tick={{ fontSize: 12 }}
                                        tickLine={false}
                                        axisLine={false}
                                        width={52}
                                    />
                                    <Tooltip
                                        formatter={(value) => {
                                            const numeric =
                                                typeof value === 'number'
                                                    ? value
                                                    : Number(value ?? 0);
                                            return formatCurrency(
                                                numeric,
                                                currency,
                                            );
                                        }}
                                        contentStyle={{
                                            borderRadius: '10px',
                                            border: '1px solid var(--border)',
                                            backgroundColor: 'var(--card)',
                                            color: 'var(--card-foreground)',
                                            boxShadow: 'var(--shadow-raised)',
                                            fontSize: '12px',
                                        }}
                                    />
                                    <Legend
                                        wrapperStyle={{ fontSize: '12px' }}
                                    />
                                    <Bar
                                        dataKey="committed"
                                        name={t('budgets.committed')}
                                        fill="var(--chart-2)"
                                        radius={[4, 4, 0, 0]}
                                    />
                                    <Bar
                                        dataKey="spent"
                                        name={t('budgets.spent')}
                                        fill="var(--chart-1)"
                                        radius={[4, 4, 0, 0]}
                                    />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    )}
                </CardContent>
            </Card>

            <Card className="lg:col-span-5">
                <CardHeader>
                    <CardTitle className="text-base">
                        {t('dashboard.top_vendors_title')}
                    </CardTitle>
                    <CardDescription>
                        {t('dashboard.top_vendors_desc')}
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    {topVendors.length === 0 ? (
                        <EmptyState message={t('dashboard.empty_chart_data')} />
                    ) : (
                        <div className="h-72 w-full min-w-0">
                            <ResponsiveContainer
                                width="100%"
                                height={288}
                                minWidth={0}
                                initialDimension={{ width: 420, height: 288 }}
                            >
                                <BarChart
                                    data={topVendors}
                                    layout="vertical"
                                    margin={{
                                        top: 4,
                                        right: 16,
                                        left: 8,
                                        bottom: 4,
                                    }}
                                >
                                    <CartesianGrid
                                        strokeDasharray="3 3"
                                        horizontal={false}
                                        className="stroke-border"
                                    />
                                    <XAxis
                                        type="number"
                                        tickFormatter={(v: number) =>
                                            compactCurrency(v)
                                        }
                                        tick={{ fontSize: 12 }}
                                        tickLine={false}
                                        axisLine={false}
                                    />
                                    <YAxis
                                        type="category"
                                        dataKey="vendor_name"
                                        tick={{ fontSize: 12 }}
                                        tickLine={false}
                                        axisLine={false}
                                        width={110}
                                    />
                                    <Tooltip
                                        formatter={(value) => {
                                            const numeric =
                                                typeof value === 'number'
                                                    ? value
                                                    : Number(value ?? 0);
                                            return formatCurrency(
                                                numeric,
                                                currency,
                                            );
                                        }}
                                        contentStyle={{
                                            borderRadius: '10px',
                                            border: '1px solid var(--border)',
                                            backgroundColor: 'var(--card)',
                                            color: 'var(--card-foreground)',
                                            boxShadow: 'var(--shadow-raised)',
                                            fontSize: '12px',
                                        }}
                                    />
                                    <Bar
                                        dataKey="total_spend"
                                        name={t('budgets.spent')}
                                        fill="var(--chart-3)"
                                        radius={[0, 4, 4, 0]}
                                    />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
