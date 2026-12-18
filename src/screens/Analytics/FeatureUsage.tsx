"use client";

import { analyticsApi, type Range, type UsageRow } from "@/lib/analyticsApi";
import { Meter, Note, Skeleton, TEAL, Table, n, useLoad } from "./parts";

const Change = ({ row }: { row: UsageRow }) => {
    if (row.previous_reach_pct === null) return <span className="text-[#8A8399]">—</span>;
    const diff = Math.round((row.reach_pct - row.previous_reach_pct) * 10) / 10;
    const color = diff > 0 ? "text-[#1F8A57]" : diff < 0 ? "text-[#C8324A]" : "text-[#8A8399]";
    return (
        <span className={color}>
            {diff > 0 ? "+" : ""}
            {diff} pts
        </span>
    );
};

const usageRows = (rows: UsageRow[], color?: string) =>
    rows.map((f, i) => [
        <span key="r" className="text-[#8A8399]">
            {i + 1}
        </span>,
        <span key="t" className="font-medium">
            {f.title}
        </span>,
        <div key="m" className="flex min-w-[180px] items-center gap-3">
            <Meter pct={f.reach_pct} color={color} />
            <span className="w-[52px] shrink-0 text-right tabular-nums">{f.reach_pct}%</span>
        </div>,
        n(f.people),
        `${f.free_pct}%`,
        // Bold when paying people use it clearly more: worth showing on the paywall.
        <span key="p" className={f.paid_pct - f.free_pct >= 10 ? "font-semibold text-[#552F92]" : ""}>
            {f.paid_pct}%
        </span>,
        n(f.sessions),
        n(f.times),
        <Change key="c" row={f} />,
    ]);

/** Which features are used most, ranked by how many people used them in the range. */
export default function FeatureUsage({ range, rangeKey }: { range: Range; rangeKey: string }) {
    const data = useLoad(`usage|${rangeKey}`, () => analyticsApi.usage(range));
    if (!data) return <Skeleton />;
    if (data.active === 0) return <Note>Nobody opened the app in this range, so there is no feature use to show.</Note>;

    const align = [3, 4, 5, 6, 7, 8];
    const head = (what: string) => ["#", what, "Share of active people", "People", "Free", "Paid", "Sessions", "Times", "Change"];
    return (
        <>
            <Table
                title="Most used features"
                sub={
                    <>
                        Ranked by how many of the {n(data.active)} active people used each one, so one very keen person can&apos;t push a feature up.{" "}
                        <b>Free</b> and <b>Paid</b>: share of the {n(data.active_free)} free and {n(data.active_paid)} paying or trial people (plan as of today) who used
                        it; purple = paying people use it clearly more.{" "}
                        <b>Sessions</b>: app visits in which it was used. <b>Times</b>: every single use. <b>Change</b>: against the same number of days before
                        (— when tracking wasn&apos;t running for all of them).
                    </>
                }
                head={head("Feature")}
                align={align}
                rows={usageRows(data.features.filter((f) => f.group === "feature"))}
            />
            <Table
                title="Most visited places"
                sub="Screens people open, counted the same way. Home is left out because everyone lands there."
                head={head("Screen")}
                align={align}
                rows={usageRows(data.features.filter((f) => f.group === "place"), TEAL)}
            />
        </>
    );
}
