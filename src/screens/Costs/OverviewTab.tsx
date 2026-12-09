"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import { AlertTriangle } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { apiError, CostSummary, costsApi, EXPENSE_CATEGORIES, featureLabel, isoDay, MonthCost, units, usd } from "@/lib/costsApi";

const RANGES = [
    { key: "7", label: "Last 7 days" },
    { key: "30", label: "Last 30 days" },
    { key: "90", label: "Last 90 days" },
    { key: "this_month", label: "This month" },
    { key: "last_month", label: "Last month" },
] as const;

const rangeDates = (key: string) => {
    const now = new Date();
    const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    if (key === "this_month") return { from: isoDay(new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 1))), to: isoDay(today) };
    if (key === "last_month") {
        return {
            from: isoDay(new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - 1, 1))),
            to: isoDay(new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 0))),
        };
    }
    return { from: isoDay(new Date(today.getTime() - (Number(key) - 1) * 86_400_000)), to: isoDay(today) };
};

const AI = "#7C4DBE";
const FIXED = "#94A3B8";
const CARD = "rounded-2xl border border-gray-100 bg-white p-5 shadow-sm";
const tooltipUsd = (v: unknown) => usd(Number(v));

export default function OverviewTab() {
    const [range, setRange] = useState<string>("30");
    const [result, setResult] = useState<{ range: string; data: CostSummary } | null>(null);
    const [months, setMonths] = useState<MonthCost[] | null>(null);
    const data = result?.range === range ? result.data : null;

    useEffect(() => {
        const { from, to } = rangeDates(range);
        costsApi.summary(from, to).then((d) => setResult({ range, data: d })).catch((e) => toast.error(apiError(e)));
    }, [range]);

    useEffect(() => {
        costsApi.monthly(12).then(setMonths).catch((e) => toast.error(apiError(e)));
    }, []);

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-gray-500">{data ? `${data.from} → ${data.to} (UTC)` : " "}</p>
                <select value={range} onChange={(e) => setRange(e.target.value)} className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm">
                    {RANGES.map((r) => (
                        <option key={r.key} value={r.key}>
                            {r.label}
                        </option>
                    ))}
                </select>
            </div>

            {!data ? (
                <div className="h-64 animate-pulse rounded-2xl bg-gray-100" />
            ) : (
                <>
                    {data.unpriced_calls > 0 && (
                        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                            <AlertTriangle size={18} className="mt-0.5 shrink-0" />
                            <div>
                                <b>{data.unpriced_calls === 1 ? "1 call has" : `${data.unpriced_calls} calls have`} no price</b> and count as $0: {data.unpriced_models.join(", ")}.{" "}
                                <Link href="/costs?tab=rates" className="font-semibold underline">
                                    Add a rate
                                </Link>{" "}
                                for these models. New calls are priced from then on.
                            </div>
                        </div>
                    )}

                    <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
                        <Stat label="Total cost" value={usd(data.total_usd)} strong />
                        <Stat label="AI & API usage" value={usd(data.metered_usd)} sub={`${data.calls.toLocaleString()} calls`} />
                        <Stat label="Fixed costs" value={usd(data.fixed_usd)} sub="server, stores, tools…" />
                        <Stat label="AI cost per new story" value={usd(data.story_cost_per_story)} sub={`${data.stories_created.toLocaleString()} stories made`} />
                        <Stat label="AI cost per active user" value={usd(data.cost_per_active_user)} sub={`${data.active_users.toLocaleString()} users made calls`} />
                    </div>

                    <div className={CARD}>
                        <h3 className="mb-3 font-bold text-gray-900">Cost per day</h3>
                        <ResponsiveContainer width="100%" height={260}>
                            <BarChart data={data.daily}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                <XAxis dataKey="day" tick={{ fontSize: 11 }} tickFormatter={(d: string) => d.slice(5)} />
                                <YAxis tick={{ fontSize: 12 }} tickFormatter={(v: number) => `$${v}`} width={56} />
                                <Tooltip formatter={tooltipUsd} />
                                <Legend />
                                <Bar dataKey="metered_usd" name="AI & API usage" stackId="c" fill={AI} />
                                <Bar dataKey="fixed_usd" name="Fixed costs" stackId="c" fill={FIXED} radius={[4, 4, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>

                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                        <Table
                            title="Where the AI money goes"
                            head={["Feature", "Calls", "Cost", "Share"]}
                            rows={data.by_feature.map((f) => [
                                featureLabel(f.feature),
                                f.calls.toLocaleString(),
                                usd(f.cost_usd),
                                data.metered_usd ? `${Math.round((f.cost_usd / data.metered_usd) * 100)}%` : "—",
                            ])}
                        />
                        <Table
                            title="Fixed costs in this range"
                            head={["Expense", "Category", "Cost"]}
                            rows={data.fixed_by_expense.map((e) => [e.name, EXPENSE_CATEGORIES[e.category] ?? e.category, usd(e.cost_usd)])}
                            empty={
                                <>
                                    No fixed costs yet.{" "}
                                    <Link href="/costs?tab=expenses" className="font-semibold text-[#2563EB]">
                                        Add server, store and tool costs
                                    </Link>
                                </>
                            }
                        />
                    </div>

                    <Table
                        title="By provider and model"
                        head={["Provider", "Model", "Calls", "Used", "Cost"]}
                        rows={data.by_model.map((m) => [
                            m.provider,
                            <span key="m" className={m.unpriced ? "text-amber-700" : ""}>
                                {m.model}
                                {m.unpriced ? " (no price)" : ""}
                            </span>,
                            m.calls.toLocaleString(),
                            m.unit === "tokens" ? `${units(m.input_units, "tokens")} in · ${units(m.output_units, "tokens")} out` : units(m.input_units, m.unit),
                            usd(m.cost_usd),
                        ])}
                    />

                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                        <Table
                            title="Most expensive users"
                            head={["User", "Calls", "Cost"]}
                            rows={data.top_users.map((u) => [
                                <Link key="u" href={`/costs?tab=log&user_id=${u.user_id}`} className="text-[#2563EB] hover:underline">
                                    {u.name || u.email || `User #${u.user_id}`}
                                </Link>,
                                u.calls.toLocaleString(),
                                usd(u.cost_usd),
                            ])}
                        />
                        <Table
                            title="By API endpoint"
                            head={["Endpoint", "Calls", "Cost"]}
                            rows={data.by_endpoint.map((e) => [<code key="e" className="text-xs">{e.endpoint}</code>, e.calls.toLocaleString(), usd(e.cost_usd)])}
                        />
                    </div>
                </>
            )}

            <div className={CARD}>
                <h3 className="mb-3 font-bold text-gray-900">Last 12 months</h3>
                {!months ? (
                    <div className="h-56 animate-pulse rounded-xl bg-gray-100" />
                ) : (
                    <ResponsiveContainer width="100%" height={240}>
                        <BarChart data={months}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} />
                            <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                            <YAxis tick={{ fontSize: 12 }} tickFormatter={(v: number) => `$${v}`} width={56} />
                            <Tooltip formatter={tooltipUsd} />
                            <Legend />
                            <Bar dataKey="metered_usd" name="AI & API usage" stackId="m" fill={AI} />
                            <Bar dataKey="fixed_usd" name="Fixed costs" stackId="m" fill={FIXED} radius={[4, 4, 0, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                )}
                <p className="mt-2 text-xs text-gray-500">AI usage is counted from the day cost tracking went live; earlier months show fixed costs only.</p>
            </div>
        </div>
    );
}

function Stat({ label, value, sub, strong }: { label: string; value: string; sub?: string; strong?: boolean }) {
    return (
        <div className={`${CARD} ${strong ? "border-[#7C4DBE]/30 bg-[#F7F2FD]" : ""}`}>
            <p className="text-sm text-gray-500">{label}</p>
            <p className="mt-1 text-2xl font-bold text-gray-900">{value}</p>
            {sub && <p className="mt-0.5 text-xs text-gray-500">{sub}</p>}
        </div>
    );
}

function Table({ title, head, rows, empty }: { title: string; head: string[]; rows: React.ReactNode[][]; empty?: React.ReactNode }) {
    return (
        <div className={CARD}>
            <h3 className="mb-3 font-bold text-gray-900">{title}</h3>
            {rows.length === 0 ? (
                <p className="py-6 text-center text-sm text-gray-500">{empty ?? "Nothing in this range yet."}</p>
            ) : (
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="text-left text-xs uppercase tracking-wide text-gray-500">
                                {head.map((h, i) => (
                                    <th key={h} className={`pb-2 font-semibold ${i > 0 && i === head.length - 1 ? "text-right" : ""}`}>
                                        {h}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {rows.map((r, i) => (
                                <tr key={i} className="border-t border-gray-50">
                                    {r.map((c, j) => (
                                        <td key={j} className={`py-2 pr-3 text-gray-800 ${j > 0 && j === r.length - 1 ? "text-right font-semibold" : ""}`}>
                                            {c}
                                        </td>
                                    ))}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}
