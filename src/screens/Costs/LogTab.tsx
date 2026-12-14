"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import toast from "react-hot-toast";
import { X } from "lucide-react";
import { apiError, CostLogRow, costsApi, CostSource, FEATURE_LABELS, featureLabel, SOURCE_LABELS, units, usd, PROVIDERS, providerLabel } from "@/lib/costsApi";

const LIMIT = 50;
const SELECT = "et-select w-auto min-w-[160px]";

export default function LogTab() {
    const router = useRouter();
    const params = useSearchParams();
    const userId = Number(params.get("user_id")) || undefined;
    const adminId = Number(params.get("admin_id")) || undefined;
    const storyId = Number(params.get("adminstory_id")) || undefined;
    const sourceParam = params.get("source");
    const source = sourceParam && sourceParam in SOURCE_LABELS ? (sourceParam as CostSource) : undefined;
    const setSource = (s: string) => router.replace(`/costs?tab=log${s ? `&source=${s}` : ""}`);
    const [feature, setFeature] = useState("");
    const [provider, setProvider] = useState(() => params.get("provider") ?? "");
    const [page, setPage] = useState(1);
    // Keyed by the query it answers, so changing a filter shows the skeleton.
    const query = JSON.stringify({ page, feature, provider, userId, adminId, source, storyId });
    const [result, setResult] = useState<{ query: string; data: { rows: CostLogRow[]; total: number; total_cost_usd?: number } } | null>(null);
    const data = result?.query === query ? result.data : null;

    useEffect(() => {
        costsApi
            .logs({ page, limit: LIMIT, feature: feature || undefined, provider: provider || undefined, user_id: userId, admin_id: adminId, source, adminstory_id: storyId })
            .then((d) => setResult({ query: JSON.stringify({ page, feature, provider, userId, adminId, source, storyId }), data: d }))
            .catch((e) => toast.error(apiError(e)));
    }, [page, feature, provider, userId, adminId, source, storyId]);

    const pages = data ? Math.max(1, Math.ceil(data.total / LIMIT)) : 1;

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
                <select aria-label="Who caused the call" className={SELECT} value={source ?? ""} onChange={(e) => (setPage(1), setSource(e.target.value))}>
                    <option value="">Everyone</option>
                    {Object.entries(SOURCE_LABELS).map(([k, v]) => (
                        <option key={k} value={k}>
                            {v.label}
                        </option>
                    ))}
                </select>
                <select aria-label="Feature" className={SELECT} value={feature} onChange={(e) => (setPage(1), setFeature(e.target.value))}>
                    <option value="">All features</option>
                    {Object.entries(FEATURE_LABELS).map(([k, v]) => (
                        <option key={k} value={k}>
                            {v}
                        </option>
                    ))}
                </select>
                <select aria-label="Provider" className={SELECT} value={provider} onChange={(e) => (setPage(1), setProvider(e.target.value))}>
                    <option value="">All providers</option>
                    {Object.keys(PROVIDERS).map((p) => (
                        <option key={p} value={p}>
                            {providerLabel(p)}
                        </option>
                    ))}
                </select>
                {adminId && (
                    <button onClick={() => router.replace("/costs?tab=log&source=admin")} aria-label={`Clear admin #${adminId} filter`} className="inline-flex items-center gap-1.5 rounded-full bg-[#F1ECFA] px-3 py-1.5 text-[13px] font-semibold text-[#552F92] transition hover:bg-[#E7DCF7]">
                        Admin #{adminId} <X size={14} aria-hidden />
                    </button>
                )}
                {storyId && (
                    <button onClick={() => router.replace("/costs?tab=log")} aria-label={`Clear story #${storyId} filter`} className="inline-flex items-center gap-1.5 rounded-full bg-[#F1ECFA] px-3 py-1.5 text-[13px] font-semibold text-[#552F92] transition hover:bg-[#E7DCF7]">
                        Story #{storyId} <X size={14} aria-hidden />
                    </button>
                )}
                {userId && (
                    <button onClick={() => router.replace("/costs?tab=log")} aria-label={`Clear user #${userId} filter`} className="inline-flex items-center gap-1.5 rounded-full bg-[#F1ECFA] px-3 py-1.5 text-[13px] font-semibold text-[#552F92] transition hover:bg-[#E7DCF7]">
                        User #{userId} <X size={14} aria-hidden />
                    </button>
                )}
                <span className="ml-auto text-[13.5px] tabular-nums text-[#6C6580]">
                    {data ? (
                        <>
                            {data.total.toLocaleString()} calls
                            {data.total_cost_usd !== undefined && (
                                <>
                                    {" · "}
                                    <b className="text-[#221A30]">{usd(data.total_cost_usd)}</b> total for this filter (all time)
                                </>
                            )}
                        </>
                    ) : (
                        ""
                    )}
                </span>
            </div>

            <div className="et-panel overflow-x-auto">
                {!data ? (
                    <div className="h-64 animate-pulse bg-[#FAF8FC]" />
                ) : data.rows.length === 0 ? (
                    <p className="et-empty text-[14px] text-[#6C6580]">No calls recorded yet. Every AI call the server makes from now on shows up here.</p>
                ) : (
                    <table className="et-table min-w-[900px]">
                        <thead>
                            <tr>
                                <th>When</th>
                                <th>Feature</th>
                                <th>Model</th>
                                <th>Used</th>
                                <th>Who</th>
                                <th className="text-right">Cost</th>
                            </tr>
                        </thead>
                        <tbody>
                            {data.rows.map((r) => (
                                <tr key={r.usage_id}>
                                    <td className="whitespace-nowrap text-[13px] tabular-nums text-[#6C6580]">{new Date(r.createdAt).toLocaleString()}</td>
                                    <td>
                                        <p className="font-medium text-[#221A30]">{featureLabel(r.feature)}</p>
                                        {r.endpoint && <code className="text-[11.5px] text-[#8A8399]">{r.endpoint}</code>}
                                    </td>
                                    <td className="text-[13px]">
                                        {providerLabel(r.provider)} · {r.model}
                                    </td>
                                    <td className="whitespace-nowrap text-[13px] tabular-nums">
                                        {r.unit === "tokens" ? `${units(r.input_units, "tokens")} in · ${units(r.output_units, "tokens")} out` : units(r.input_units, r.unit)}
                                    </td>
                                    <td className="text-[13px]">{r.admin_id ? `Admin #${r.admin_id}` : r.user_id ? `User #${r.user_id}` : "Background job"}</td>
                                    <td className={`text-right font-semibold tabular-nums ${r.unpriced ? "text-amber-700" : "text-[#221A30]"}`}>{r.unpriced ? "no price" : usd(r.cost_usd)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>

            {pages > 1 && (
                <div className="flex items-center justify-end gap-2 text-[14px]">
                    <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="et-btn et-btn-secondary et-btn-sm">
                        Previous
                    </button>
                    <span className="px-1 tabular-nums text-[#6C6580]">
                        Page {page} of {pages}
                    </span>
                    <button disabled={page >= pages} onClick={() => setPage((p) => p + 1)} className="et-btn et-btn-secondary et-btn-sm">
                        Next
                    </button>
                </div>
            )}
        </div>
    );
}
