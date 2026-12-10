import type { ReactNode } from "react";
import { TrendingUp, TrendingDown } from "lucide-react";
interface StatCardItem {
    label: string;
    value: string | number;
    change?: number;
    sub?: string;
    icon: ReactNode;
    bg: string;

    cols?: number;
}

interface StatsCardsProps {
    stats: StatCardItem[];
    cols?: number;
    loading?: boolean;
}

export default function StatsCards({
    stats,
    cols,
    loading = false,
}: StatsCardsProps) {
    const colClass =
        cols === 3
            ? "lg:grid-cols-3"
            : cols === 5
                ? "2xl:grid-cols-5"
                : cols === 6
                    ? "2xl:grid-cols-6"
                    : "2xl:grid-cols-4";

    return (
        <div className={`grid grid-cols-1 sm:grid-cols-2 ${colClass} gap-4 mb-6`}>
            {stats.map((stat, i) => (
                <div
                    key={i}
                    className="et-panel flex min-w-0 flex-col justify-between gap-4 p-5"
                >
                    <div className="flex items-start justify-between gap-3">
                        <p className="truncate font-[family-name:var(--font-display)] text-[13.5px] font-medium text-[#6C6580]">
                            {stat.label}
                        </p>
                        <div
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[11px] ${stat.bg} [&_svg]:h-[18px] [&_svg]:w-[18px]`}
                        >
                            {stat.icon}
                        </div>
                    </div>

                    <div className="min-w-0">
                        {loading ? (
                            <div className="h-8 w-24 rounded-lg bg-[#EEEAF3] animate-pulse" />
                        ) : (
                            <h3 className="truncate font-[family-name:var(--font-display)] text-[30px] font-semibold leading-none tracking-[-0.03em] text-[#221A30] tabular-nums">
                                {stat.value}
                            </h3>
                        )}

                        {stat.sub ? (
                            <p className="mt-2 truncate text-[13px] text-[#7A7389]">{stat.sub}</p>
                        ) : stat.change !== undefined ? (
                            loading ? (
                                <div className="mt-2.5 h-5 w-28 rounded-full bg-[#F5F3F8] animate-pulse" />
                            ) : (
                                <div className="mt-2.5 flex items-center gap-2">
                                    <span
                                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[12.5px] font-semibold tabular-nums ${stat.change >= 0
                                            ? "bg-[#E8F6F0] text-[#12805F]"
                                            : "bg-[#FDF1F3] text-[#C8324A]"
                                            }`}
                                    >
                                        {stat.change >= 0 ? <TrendingUp size={13} /> : <TrendingDown size={13} />}
                                        {Math.abs(stat.change)}%
                                    </span>
                                    <span className="text-[13px] text-[#8A8399]">this month</span>
                                </div>
                            )
                        ) : null}
                    </div>
                </div>
            ))}
        </div>
    );
}