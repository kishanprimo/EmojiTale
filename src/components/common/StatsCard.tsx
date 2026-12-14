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
    /** optional: "stack" lays the cards out in one column that fills its parent (bento tiles) */
    layout?: "grid" | "stack" | "row";
}

export default function StatsCards({
    stats,
    cols,
    loading = false,
    layout = "grid",
}: StatsCardsProps) {
    const colClass =
        cols === 3
            ? "lg:grid-cols-3"
            : cols === 5
                ? "2xl:grid-cols-5"
                : cols === 6
                    ? "2xl:grid-cols-6"
                    : "2xl:grid-cols-4";

    // Bento theme: soft white tiles, icon in a grey circle (stat.bg / icon colours are
    // still accepted but the circle is neutral so the numbers lead), big tabular numerals.
    return (
        <div className={layout === "stack" ? "grid h-full grid-cols-1 gap-[14px]" : layout === "row" ? "grid h-full grid-cols-1 gap-[14px] sm:grid-cols-3" : `grid grid-cols-1 sm:grid-cols-2 ${colClass} gap-[14px] mb-[14px]`}>
            {stats.map((stat, i) => (
                <div
                    key={i}
                    className={`et-card et-lift flex min-w-0 flex-col justify-between gap-3 ${layout === "grid" ? "min-h-[124px]" : ""}`}
                    style={{ ["--i" as string]: i }}
                >
                    <div className="flex items-start justify-between gap-3">
                        <p className="truncate text-[13.5px] font-medium text-[var(--color-ink)]">
                            {stat.label}
                        </p>
                        <div className="et-icon-circle [&_svg]:h-4 [&_svg]:w-4 [&_svg]:!text-[var(--color-muted)]">
                            {stat.icon}
                        </div>
                    </div>

                    <div className="min-w-0">
                        {loading ? (
                            <div className="et-sk h-7 w-24" />
                        ) : (
                            <h3 className="et-kpi truncate">{stat.value}</h3>
                        )}

                        {stat.sub ? (
                            <p className="mt-2.5 truncate text-[12.5px] text-[var(--color-muted)]">{stat.sub}</p>
                        ) : stat.change !== undefined ? (
                            loading ? (
                                <div className="et-sk mt-3 h-5 w-28 rounded-full" />
                            ) : (
                                <div className="mt-2 flex items-center gap-2">
                                    <span className={`et-delta ${stat.change >= 0 ? "up" : "down"}`}>
                                        {stat.change >= 0 ? <TrendingUp size={13} strokeWidth={2.4} /> : <TrendingDown size={13} strokeWidth={2.4} />}
                                        {Math.abs(stat.change)}%
                                    </span>
                                    <span className="text-[12px] text-[var(--color-muted)]">this month</span>
                                </div>
                            )
                        ) : null}
                    </div>
                </div>
            ))}
        </div>
    );
}
