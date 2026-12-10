"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import { AlertTriangle } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { apiError, CostSummary, costsApi, EXPENSE_CATEGORIES, featureLabel, isoDay, MonthCost, SOURCE_LABELS, units, usd } from "@/lib/costsApi";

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
const SOURCE_COLORS = { app: "#7C4DBE", admin: "#2563EB", system: "#14B8A6" } as const;
const FIXED = "#A39DB3";
const CARD = "et-panel p-[22px]";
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
                <p className="text-[13.5px] tabular-nums text-[#6C6580]">{data ? `${data.from} → ${data.to} (UTC)` : " "}</p>
                <select value={range} onChange={(e) => setRange(e.target.value)} aria-label="Date range" className="et-select w-auto min-w-[180px]">
                    {RANGES.map((r) => (
                        <option key={r.key} value={r.key}>
                            {r.label}
                        </option>
                    ))}
                </select>
            </div>

            {!data ? (
                <div className="h-64 animate-pulse rounded-[20px] bg-[#EFEBF5]" />
            ) : (
                <>
                    {data.unpriced_calls > 0 && (
                        <div className="flex items-start gap-3 rounded-[14px] border border-amber-200 bg-amber-50 px-4 py-3.5 text-[14px] leading-relaxed text-amber-900">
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
                        <h3 className="et-section-title">Who spent the AI money</h3>
                        <p className="et-section-sub mb-4">Every AI call is linked to whoever caused it. Open one to see its calls.</p>
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                            {(data.by_source ?? []).map((s) => (
                                <Link
                                    key={s.source}
                                    href={`/costs?tab=log&source=${s.source}`}
                                    className="rounded-[14px] border border-[#E8E4EF] bg-[#FCFBFE] p-4 transition hover:border-[#C9BFDB] hover:bg-white"
                                >
                                    <div className="flex items-center gap-2">
                                        <span className="h-2.5 w-2.5 rounded-full" style={{ background: SOURCE_COLORS[s.source] }} />
                                        <p className="text-[14px] font-semibold text-[#221A30]">{SOURCE_LABELS[s.source].label}</p>
                                    </div>
                                    <p className="mt-2 font-[family-name:var(--font-display)] text-2xl font-semibold tabular-nums text-[#221A30]">{usd(s.cost_usd)}</p>
                                    <p className="text-[12.5px] tabular-nums text-[#6C6580]">
                                        {s.calls.toLocaleString()} calls
                                        {data.metered_usd ? ` · ${Math.round((s.cost_usd / data.metered_usd) * 100)}% of AI cost` : ""}
                                    </p>
                                    <p className="mt-1 text-[12.5px] text-[#8A8399]">{SOURCE_LABELS[s.source].hint}</p>
                                </Link>
                            ))}
                        </div>
                    </div>

                    <div className={CARD}>
                        <h3 className="et-section-title">Cost per day</h3>
                        <p className="et-section-sub mb-4">AI usage split by who caused it, with fixed costs spread across the days.</p>
                        <ResponsiveContainer width="100%" height={260}>
                            <BarChart data={data.daily}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                <XAxis dataKey="day" tick={{ fontSize: 11 }} tickFormatter={(d: string) => d.slice(5)} />
                                <YAxis tick={{ fontSize: 12 }} tickFormatter={(v: number) => `$${v}`} width={56} />
                                <Tooltip formatter={tooltipUsd} />
                                <Legend />
                                <Bar dataKey="app_usd" name="App users" stackId="c" fill={SOURCE_COLORS.app} />
                                <Bar dataKey="admin_usd" name="Admin panel" stackId="c" fill={SOURCE_COLORS.admin} />
                                <Bar dataKey="system_usd" name="Background jobs" stackId="c" fill={SOURCE_COLORS.system} />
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
                                    <Link href="/costs?tab=expenses" className="font-semibold text-[#6A3DB0]">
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

                    <Table
                        title="Admin panel usage"
                        head={["Admin", "Calls", "Cost"]}
                        rows={(data.top_admins ?? []).map((a) => [
                            <Link key="a" href={`/costs?tab=log&source=admin&admin_id=${a.admin_id}`} className="text-[#6A3DB0] hover:underline">
                                {a.name || a.email || `Admin #${a.admin_id}`}
                            </Link>,
                            a.calls.toLocaleString(),
                            usd(a.cost_usd),
                        ])}
                        empty="No AI used from the admin panel in this range."
                    />

                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                        <Table
                            title="Most expensive app users"
                            head={["User", "Calls", "Cost"]}
                            rows={data.top_users.map((u) => [
                                <Link key="u" href={`/costs?tab=log&user_id=${u.user_id}`} className="text-[#6A3DB0] hover:underline">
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
                <h3 className="et-section-title mb-4">Last 12 months</h3>
                {!months ? (
                    <div className="h-56 animate-pulse rounded-[14px] bg-[#EFEBF5]" />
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
                <p className="et-help mt-3">AI usage is counted from the day cost tracking went live; earlier months show fixed costs only.</p>
            </div>
        </div>
    );
}

function Stat({ label, value, sub, strong }: { label: string; value: string; sub?: string; strong?: boolean }) {
    return (
        <div className={`${CARD} ${strong ? "!border-[#D9CBF0] !bg-[#F6F1FD]" : ""}`}>
            <p className="text-[13px] font-medium text-[#6C6580]">{label}</p>
            <p className={`mt-1.5 font-[family-name:var(--font-display)] text-[24px] font-semibold tabular-nums leading-tight ${strong ? "text-[#552F92]" : "text-[#221A30]"}`}>{value}</p>
            {sub && <p className="mt-1 text-[12.5px] tabular-nums text-[#8A8399]">{sub}</p>}
        </div>
    );
}

function Table({ title, head, rows, empty }: { title: string; head: string[]; rows: React.ReactNode[][]; empty?: React.ReactNode }) {
    return (
        <div className={CARD}>
            <h3 className="et-section-title mb-3">{title}</h3>
            {rows.length === 0 ? (
                <p className="rounded-[14px] bg-[#FAF8FC] px-4 py-6 text-center text-[14px] text-[#6C6580]">{empty ?? "Nothing in this range yet."}</p>
            ) : (
                <div className="overflow-x-auto">
                    <table className="w-full text-[14px]">
                        <thead>
                            <tr className="border-b border-[#E8E4EF] text-left text-[12.5px] text-[#6C6580]">
                                {head.map((h, i) => (
                                    <th key={h} className={`pb-2.5 pr-3 font-medium ${i > 0 && i === head.length - 1 ? "text-right" : ""}`}>
                                        {h}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {rows.map((r, i) => (
                                <tr key={i} className="border-t border-[#F2EFF6] first:border-t-0">
                                    {r.map((c, j) => (
                                        <td key={j} className={`py-2.5 pr-3 text-[#3E3650] ${j > 0 ? "tabular-nums" : ""} ${j > 0 && j === r.length - 1 ? "text-right font-semibold text-[#221A30]" : ""}`}>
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
