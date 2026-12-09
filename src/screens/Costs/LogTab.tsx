"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import toast from "react-hot-toast";
import { apiError, CostLogRow, costsApi, FEATURE_LABELS, featureLabel, units, usd } from "@/lib/costsApi";

const LIMIT = 50;
const SELECT = "rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm";

export default function LogTab() {
    const router = useRouter();
    const params = useSearchParams();
    const userId = Number(params.get("user_id")) || undefined;
    const [feature, setFeature] = useState("");
    const [provider, setProvider] = useState("");
    const [page, setPage] = useState(1);
    // Keyed by the query it answers, so changing a filter shows the skeleton.
    const query = JSON.stringify({ page, feature, provider, userId });
    const [result, setResult] = useState<{ query: string; data: { rows: CostLogRow[]; total: number } } | null>(null);
    const data = result?.query === query ? result.data : null;

    useEffect(() => {
        costsApi
            .logs({ page, limit: LIMIT, feature: feature || undefined, provider: provider || undefined, user_id: userId })
            .then((d) => setResult({ query: JSON.stringify({ page, feature, provider, userId }), data: d }))
            .catch((e) => toast.error(apiError(e)));
    }, [page, feature, provider, userId]);

    const pages = data ? Math.max(1, Math.ceil(data.total / LIMIT)) : 1;

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
                <select className={SELECT} value={feature} onChange={(e) => (setPage(1), setFeature(e.target.value))}>
                    <option value="">All features</option>
                    {Object.entries(FEATURE_LABELS).map(([k, v]) => (
                        <option key={k} value={k}>
                            {v}
                        </option>
                    ))}
                </select>
                <select className={SELECT} value={provider} onChange={(e) => (setPage(1), setProvider(e.target.value))}>
                    <option value="">All providers</option>
                    {["openai", "groq", "elevenlabs"].map((p) => (
                        <option key={p}>{p}</option>
                    ))}
                </select>
                {userId && (
                    <button onClick={() => router.replace("/costs?tab=log")} className="rounded-full bg-[#EEF4FF] px-3 py-1.5 text-xs font-semibold text-[#2563EB]">
                        User #{userId} ✕
                    </button>
                )}
                <span className="ml-auto text-sm text-gray-500">{data ? `${data.total.toLocaleString()} calls` : ""}</span>
            </div>

            <div className="overflow-x-auto rounded-2xl border border-gray-100 bg-white shadow-sm">
                {!data ? (
                    <div className="h-64 animate-pulse bg-gray-50" />
                ) : data.rows.length === 0 ? (
                    <p className="p-10 text-center text-sm text-gray-500">No calls recorded yet. Every AI call the server makes from now on shows up here.</p>
                ) : (
                    <table className="w-full text-sm">
                        <thead className="bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500">
                            <tr>
                                <th className="px-4 py-3">When</th>
                                <th className="px-4 py-3">Feature</th>
                                <th className="px-4 py-3">Model</th>
                                <th className="px-4 py-3">Used</th>
                                <th className="px-4 py-3">Who</th>
                                <th className="px-4 py-3 text-right">Cost</th>
                            </tr>
                        </thead>
                        <tbody>
                            {data.rows.map((r) => (
                                <tr key={r.usage_id} className="border-t border-gray-50 text-gray-800">
                                    <td className="whitespace-nowrap px-4 py-2.5 text-xs text-gray-600">{new Date(r.createdAt).toLocaleString()}</td>
                                    <td className="px-4 py-2.5">
                                        <p>{featureLabel(r.feature)}</p>
                                        {r.endpoint && <code className="text-[11px] text-gray-500">{r.endpoint}</code>}
                                    </td>
                                    <td className="px-4 py-2.5 text-xs">
                                        {r.provider} · {r.model}
                                    </td>
                                    <td className="whitespace-nowrap px-4 py-2.5 text-xs">
                                        {r.unit === "tokens" ? `${units(r.input_units, "tokens")} in · ${units(r.output_units, "tokens")} out` : units(r.input_units, r.unit)}
                                    </td>
                                    <td className="px-4 py-2.5 text-xs">{r.user_id ? `User #${r.user_id}` : r.admin_id ? `Admin #${r.admin_id}` : "System"}</td>
                                    <td className={`px-4 py-2.5 text-right font-semibold ${r.unpriced ? "text-amber-700" : ""}`}>{r.unpriced ? "no price" : usd(r.cost_usd)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>

            {pages > 1 && (
                <div className="flex items-center justify-end gap-2 text-sm">
                    <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="rounded-lg border border-gray-200 px-3 py-1.5 disabled:opacity-40">
                        Previous
                    </button>
                    <span className="text-gray-600">
                        Page {page} of {pages}
                    </span>
                    <button disabled={page >= pages} onClick={() => setPage((p) => p + 1)} className="rounded-lg border border-gray-200 px-3 py-1.5 disabled:opacity-40">
                        Next
                    </button>
                </div>
            )}
        </div>
    );
}
