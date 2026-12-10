"use client";

import { useMemo, useState } from "react";
import { ChevronDown } from "lucide-react";
import {
    AreaChart,
    Area,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
} from "recharts";

import { GraphPeriod, GraphPoint } from "@/types/DashboardTypes/dashboardTypes";

const PERIOD_OPTIONS: { value: GraphPeriod; label: string }[] = [
    { value: "day", label: "Daily" },
    { value: "week", label: "Weekly" },
    { value: "month", label: "Monthly" },
    { value: "year", label: "Yearly" },
];

function formatLabel(period: GraphPeriod, label: string) {
    const date = new Date(label);
    if (isNaN(date.getTime())) return label;

    switch (period) {
        case "day":
        case "week":
            return date.toLocaleDateString("en-US", { month: "short", day: "2-digit" });
        case "month":
            return date.toLocaleDateString("en-US", { month: "short", year: "numeric" });
        case "year":
            return String(date.getFullYear());
    }
}

interface CustomTooltipProps {
    active?: boolean;
    payload?: { value: number }[];
    label?: string;
    period: GraphPeriod;
}

function CustomTooltip({ active, payload, label, period }: CustomTooltipProps) {
    if (!active || !payload?.length || !label) return null;
    return (
        <div className="rounded-xl border border-[#E8E4EF] bg-white px-3 py-2 shadow-lg">
            <p className="text-xs text-[#6C6580]">{formatLabel(period, label)}</p>
            <p className="text-sm font-semibold text-[#221A30]">{payload[0].value}</p>
        </div>
    );
}

interface GraphCardProps {
    title: string;
    subtitle?: string;
    data: GraphPoint[];
    period: GraphPeriod;
    onPeriodChange: (period: GraphPeriod) => void;
    loading?: boolean;
    color?: string;
    dateRange?: { from: string; to: string };
    onDateRangeChange?: (range: { from: string; to: string }) => void;
}

export default function GraphCard({
    title,
    subtitle,
    data,
    period,
    onPeriodChange,
    loading = false,
    color = "#6A3DB0",
    dateRange,
    onDateRangeChange,
}: GraphCardProps) {
    const [showDateFilter, setShowDateFilter] = useState(false);

    const gradientId = useMemo(
        () => `graph-gradient-${title.replace(/\s+/g, "-").toLowerCase()}`,
        [title]
    );

    const total = data.reduce((sum, d) => sum + d.count, 0);

    return (
        <div className="et-panel p-6">
            <div className="flex flex-wrap items-start justify-between gap-3 mb-1">
                <div>
                    <h3 className="et-section-title">{title}</h3>
                    {subtitle ? (
                        <p className="et-section-sub">{subtitle}</p>
                    ) : null}
                </div>

                <div className="flex items-center gap-2">
                    {onDateRangeChange ? (
                        <button
                            type="button"
                            onClick={() => setShowDateFilter((s) => !s)}
                            className="et-btn et-btn-secondary et-btn-sm"
                            aria-pressed={showDateFilter}
                        >
                            Custom range
                        </button>
                    ) : null}

                    <div className="relative">
                        <select
                            value={period}
                            onChange={(e) => onPeriodChange(e.target.value as GraphPeriod)}
                            className="et-select !min-h-[34px] !rounded-[10px] !py-1 !pl-3 !pr-9 !text-[13px] !bg-none"
                        >
                            {PERIOD_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                </option>
                            ))}
                        </select>
                        <ChevronDown size={14} className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-500" />
                    </div>
                </div>
            </div>

            {showDateFilter && onDateRangeChange ? (
                <div className="flex flex-wrap items-center gap-2 mt-3 mb-1">
                    <input
                        type="date"
                        value={dateRange?.from ?? ""}
                        onChange={(e) => onDateRangeChange({ from: e.target.value, to: dateRange?.to ?? "" })}
                        className="et-input !min-h-[36px] !w-auto !py-1 !text-[13px]"
                    />
                    <span className="text-[13px] text-[#6C6580]">to</span>
                    <input
                        type="date"
                        value={dateRange?.to ?? ""}
                        onChange={(e) => onDateRangeChange({ from: dateRange?.from ?? "", to: e.target.value })}
                        className="et-input !min-h-[36px] !w-auto !py-1 !text-[13px]"
                    />
                </div>
            ) : null}

            <p className="mt-4 font-[family-name:var(--font-display)] text-[34px] font-semibold leading-none tracking-[-0.03em] text-[#221A30] tabular-nums">{total.toLocaleString()}</p>
            <p className="mt-1.5 mb-5 text-[13px] text-[#6C6580]">Total in this range</p>

            <div className="h-[260px] w-full">
                {loading ? (
                    <div className="h-full w-full bg-[#F5F3F8] rounded-[14px] animate-pulse" />
                ) : data.length === 0 ? (
                    <div className="h-full w-full flex items-center justify-center text-sm text-[#6C6580]">
                        Nothing in this range yet.
                    </div>
                ) : (
                    <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                            <defs>
                                <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor={color} stopOpacity={0.25} />
                                    <stop offset="95%" stopColor={color} stopOpacity={0} />
                                </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1EEF5" />
                            <XAxis
                                dataKey="label"
                                tickFormatter={(label: string) => formatLabel(period, label)}
                                tick={{ fontSize: 12, fill: "#6C6580" }}
                                axisLine={{ stroke: "#F1EEF5" }}
                                tickLine={false}
                            />
                            <YAxis
                                allowDecimals={false}
                                tick={{ fontSize: 12, fill: "#6C6580" }}
                                axisLine={false}
                                tickLine={false}
                            />
                            <Tooltip content={<CustomTooltip period={period} />} />
                            <Area
                                type="monotone"
                                dataKey="count"
                                stroke={color}
                                strokeWidth={2.25}
                                fill={`url(#${gradientId})`}
                            />
                        </AreaChart>
                    </ResponsiveContainer>
                )}
            </div>
        </div>
    );
}
