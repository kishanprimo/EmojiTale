"use client";

import { useRef, useState } from "react";
import { analyticsApi, type Range } from "@/lib/analyticsApi";
import ActivePeople from "./ActivePeople";
import { CARD, Note, Skeleton, heat, n, shortDay, useLoad } from "./parts";

/** Day-by-day retention, and under it the people behind the numbers. Clicking a day lists who started on it. */
export default function DailyRetention({ range, rangeKey }: { range: Range; rangeKey: string }) {
    const data = useLoad(`daily|${rangeKey}`, () => analyticsApi.dailyRetention(range));
    const [picked, setPicked] = useState<{ rangeKey: string; day: string } | null>(null);
    const list = useRef<HTMLDivElement>(null);
    const firstDay = picked?.rangeKey === rangeKey ? picked.day : null;
    const pick = (day: string | null) => {
        setPicked(day ? { rangeKey, day } : null);
        if (day) list.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    };
    const cols = Math.max(0, ...(data?.cohorts ?? []).map((c) => c.days.length));

    return (
        <>
            <div className={CARD}>
                <h3 className="et-section-title">Daily retention</h3>
                <p className="et-section-sub mb-4">
                    Of the people who first opened the app on a day, the share who opened it again exactly 1, 2, 3… days later. Click a day to see who they are. Days are
                    UTC; a dashed cell is today, which isn&apos;t over yet, so the average leaves it out.
                </p>
                {!data ? (
                    <Skeleton h="h-40" />
                ) : data.cohorts.length === 0 ? (
                    <Note>No new people in this range yet.</Note>
                ) : (
                    <div className="max-h-[440px] overflow-auto">
                        <table className="text-[13px] tabular-nums">
                            <thead>
                                <tr className="text-left text-[12px] text-[#6C6580]">
                                    <th className="pb-2 pr-4 font-medium">First day</th>
                                    <th className="pb-2 pr-4 text-right font-medium">People</th>
                                    {Array.from({ length: cols }, (_, d) => (
                                        <th key={d} className="whitespace-nowrap px-1 pb-2 text-center font-medium">
                                            {d === 0 ? "Day 0" : `+${d}`}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                <tr className="font-semibold">
                                    <td className="py-1 pr-4">Average</td>
                                    <td className="py-1 pr-4 text-right">{n(data.average[0]?.size ?? 0)}</td>
                                    {data.average.slice(0, cols).map((a, d) => (
                                        <td key={d} className="p-0.5">
                                            {a ? (
                                                <div className="min-w-[52px] rounded-[6px] px-2 py-1.5 text-center" style={heat(a.pct)} title={`Based on ${n(a.size)} people`}>
                                                    {a.pct}%
                                                </div>
                                            ) : (
                                                <div className="px-2 py-1.5 text-center font-normal text-[#A39DB3]">—</div>
                                            )}
                                        </td>
                                    ))}
                                </tr>
                                {[...data.cohorts].reverse().map((c) => (
                                    <tr key={c.cohort} className={firstDay === c.cohort ? "bg-[#F6F1FD]" : ""}>
                                        <td className="py-1 pr-4">
                                            <button
                                                type="button"
                                                className="whitespace-nowrap text-[#552F92] hover:underline"
                                                aria-pressed={firstDay === c.cohort}
                                                onClick={() => pick(firstDay === c.cohort ? null : c.cohort)}
                                            >
                                                {shortDay(c.cohort)}
                                            </button>
                                        </td>
                                        <td className="py-1 pr-4 text-right">{n(c.size)}</td>
                                        {c.days.map((x, d) => (
                                            <td key={d} className="p-0.5">
                                                <div
                                                    className={`min-w-[52px] rounded-[6px] px-2 py-1.5 text-center ${x.partial && d > 0 ? "border border-dashed border-[#A39DB3] text-[#5B5470]" : ""}`}
                                                    style={x.partial && d > 0 ? undefined : heat(x.pct)}
                                                    title={`${n(x.people)} of ${n(c.size)} people${x.partial ? " so far today" : ""}`}
                                                >
                                                    {x.pct}%
                                                </div>
                                            </td>
                                        ))}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
            <div ref={list} className="scroll-mt-6">
                <ActivePeople key={`${rangeKey}|${firstDay}`} range={range} rangeKey={rangeKey} firstDay={firstDay} clearFirstDay={() => pick(null)} />
            </div>
        </>
    );
}
