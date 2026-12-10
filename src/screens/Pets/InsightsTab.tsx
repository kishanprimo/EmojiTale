"use client";

import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { accessorySrc, apiError, PetInsights, petsApi, poseSrc } from "@/lib/petsApi";

const STAGES = ["egg", "baby", "kid", "big", "hero"];

export default function InsightsTab() {
    const [days, setDays] = useState(30);
    // Keyed by the range it was loaded for, so switching range shows the skeleton.
    const [result, setResult] = useState<{ days: number; data: PetInsights } | null>(null);
    const data = result?.days === days ? result.data : null;

    useEffect(() => {
        petsApi.insights(days).then((d) => setResult({ days, data: d })).catch((e) => toast.error(apiError(e)));
    }, [days]);

    if (!data) return <div className="h-64 animate-pulse rounded-[20px] bg-[#EFEBF5]" />;

    const hatched = data.total_pets - (data.by_stage.egg ?? 0);
    const stats = [
        { label: "Children with a pet", value: data.total_pets },
        { label: "Hatched", value: hatched },
        { label: "Named", value: data.named },
        { label: "Reached Hero", value: data.by_stage.hero ?? 0 },
    ];
    const topAccessories = [...data.accessories].sort((a, b) => b.unlocked_by - a.unlocked_by).slice(0, 6);

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                    <h2 className="et-section-title">Insights</h2>
                    <p className="et-section-sub">How children are getting on with their pets.</p>
                </div>
                <select value={days} onChange={(e) => setDays(Number(e.target.value))} className="et-select w-auto" aria-label="Adoption range">
                    {[7, 30, 90].map((d) => (
                        <option key={d} value={d}>
                            Adoptions: last {d} days
                        </option>
                    ))}
                </select>
            </div>
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                {stats.map((s) => (
                    <div key={s.label} className="et-panel px-5 py-4">
                        <p className="text-[13.5px] text-[#6C6580]">{s.label}</p>
                        <p className="mt-1 font-[family-name:var(--font-display)] text-[30px] font-semibold tabular-nums tracking-tight text-[#221A30]">{s.value}</p>
                    </div>
                ))}
            </div>
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <div className="et-panel p-5">
                    <h3 className="et-section-title mb-4">Pets by stage</h3>
                    <ResponsiveContainer width="100%" height={220}>
                        <BarChart data={STAGES.map((s) => ({ stage: s, pets: data.by_stage[s] ?? 0 }))}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EFEBF4" />
                            <XAxis dataKey="stage" tick={{ fontSize: 12 }} />
                            <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                            <Tooltip />
                            <Bar dataKey="pets" fill="#7C4DBE" radius={[6, 6, 0, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
                <div className="et-panel p-5">
                    <h3 className="et-section-title mb-4">New pets per day</h3>
                    <ResponsiveContainer width="100%" height={220}>
                        <LineChart data={data.adoptions}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EFEBF4" />
                            <XAxis dataKey="day" tick={{ fontSize: 11 }} />
                            <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                            <Tooltip />
                            <Line dataKey="count" stroke="#6A3DB0" strokeWidth={2} dot={false} />
                        </LineChart>
                    </ResponsiveContainer>
                </div>
            </div>
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <div className="et-panel p-5">
                    <h3 className="et-section-title mb-4">Most chosen pets</h3>
                    {[...data.species].sort((a, b) => (b.pets ?? 0) - (a.pets ?? 0)).map((s) => (
                        <div key={s.species_id} className="flex items-center gap-3 border-t border-[#F2EFF6] py-2.5 first:border-0">
                            {poseSrc(s, "baby") && (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img src={poseSrc(s, "baby")!} alt="" className="h-12 w-12 rounded-[12px] bg-[#FAF8FC] object-contain p-1" />
                            )}
                            <span className="flex-1 font-medium text-[#221A30]">{s.name}</span>
                            <span className="text-[13.5px] tabular-nums text-[#6C6580]">{s.pets ?? 0}</span>
                        </div>
                    ))}
                </div>
                <div className="et-panel p-5">
                    <h3 className="et-section-title mb-4">Most collected accessories</h3>
                    {topAccessories.map((a) => (
                        <div key={a.accessory_id} className="flex items-center gap-3 border-t border-[#F2EFF6] py-2.5 first:border-0">
                            {accessorySrc(a) && (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img src={accessorySrc(a)!} alt="" className="h-12 w-12 rounded-[12px] bg-[#FAF8FC] object-contain p-1" />
                            )}
                            <span className="flex-1 font-medium text-[#221A30]">{a.name}</span>
                            <span className="text-[13px] tabular-nums text-[#6C6580]">{a.unlocked_by} unlocked · {a.worn_by} wearing</span>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
