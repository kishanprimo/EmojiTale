"use client";

import { analyticsApi } from "@/lib/analyticsApi";
import DailyRetention from "./DailyRetention";
import FeatureUsage from "./FeatureUsage";
import { CARD, Note, Skeleton, Table, heat, n, useLoad, useRange } from "./parts";

export default function FeaturesTab() {
    const { range, key, picker } = useRange();
    const data = useLoad(`features|${key}`, () => analyticsApi.features(range));
    const retention = useLoad("retention|8", () => analyticsApi.retention(8));
    const maxWeeks = Math.max(0, ...(retention ?? []).map((r) => r.weeks.length));

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-[13.5px] text-[#6C6580]">Which features people use most, and which make them come back.</p>
                {picker}
            </div>

            <FeatureUsage range={range} rangeKey={key} />

            {!data ? (
                <Skeleton />
            ) : data.cohort === 0 ? (
                <Note>
                    Not enough history yet. This needs people who first opened the app at least 14 days ago (and inside the chosen range). Pick a longer
                    range, or check back two weeks after the release with analytics.
                </Note>
            ) : (
                <Table
                    title="Do people who use it come back?"
                    sub={
                        <>
                            {n(data.cohort)} new people; {data.cohort_return_pct}% of them came back in their second week. For each feature: did those who used it
                            in their first week come back more than those who didn&apos;t? A big plus means the feature keeps people. Near zero or minus means it
                            doesn&apos;t (or people who try it don&apos;t like it). It shows a link, not proof: keen users try more features.
                        </>
                    }
                    head={["Feature", "Used it (week 1)", "Came back: used it", "Came back: didn't", "Difference"]}
                    align={[1, 2, 3, 4]}
                    rows={data.features.map((f) => [
                        <span key="t" className="font-medium">
                            {f.title}
                        </span>,
                        `${n(f.used)} (${f.used_pct}%)`,
                        f.used ? `${f.used_return_pct}%` : "—",
                        `${f.not_used_return_pct}%`,
                        <b key="d" className={f.used < 10 ? "text-[#8A8399]" : f.lift_points > 0 ? "text-[#1F8A57]" : "text-[#C8324A]"}>
                            {f.used ? `${f.lift_points > 0 ? "+" : ""}${f.lift_points} pts` : "—"}
                            {f.used > 0 && f.used < 10 ? " (few people)" : ""}
                        </b>,
                    ])}
                />
            )}

            <DailyRetention range={range} rangeKey={key} />

            <div className={CARD}>
                <h3 className="et-section-title">Weekly retention</h3>
                <p className="et-section-sub mb-4">Of the people who first opened the app in a week, the share who opened it again in each later week.</p>
                {!retention ? (
                    <Skeleton h="h-40" />
                ) : retention.length === 0 ? (
                    <Note>No new people in the last 8 weeks yet.</Note>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="text-[13px] tabular-nums">
                            <thead>
                                <tr className="text-left text-[12px] text-[#6C6580]">
                                    <th className="pb-2 pr-4 font-medium">First week</th>
                                    <th className="pb-2 pr-4 text-right font-medium">People</th>
                                    {Array.from({ length: maxWeeks }, (_, w) => (
                                        <th key={w} className="px-1 pb-2 text-center font-medium">
                                            {w === 0 ? "Week 0" : `+${w}`}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {retention.map((r) => (
                                    <tr key={r.cohort}>
                                        <td className="py-1 pr-4">{r.cohort}</td>
                                        <td className="py-1 pr-4 text-right">{n(r.size)}</td>
                                        {Array.from({ length: maxWeeks }, (_, w) => (
                                            <td key={w} className="p-0.5">
                                                {w < r.weeks.length ? (
                                                    <div className="min-w-[52px] rounded-[6px] px-2 py-1.5 text-center" style={heat(r.weeks[w])}>
                                                        {r.weeks[w]}%
                                                    </div>
                                                ) : null}
                                            </td>
                                        ))}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}
