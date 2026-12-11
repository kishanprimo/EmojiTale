"use client";

import Link from "next/link";
import { analyticsApi, type CountRow } from "@/lib/analyticsApi";
import { CARD, Meter, Note, RED, Skeleton, Table, TEAL, n, useLoad, useRange } from "./parts";

const RATING = { love: "😍 Loved it", ok: "🙂 It was OK", meh: "😕 Not really" } as Record<string, string>;
const RATING_COLOR = { love: TEAL, ok: "#7C4DBE", meh: RED } as Record<string, string>;
const PAYWALL = {
    too_expensive: "It's too expensive",
    try_first: "Wants to try more first",
    not_needed: "Doesn't need it right now",
    unclear: "Not sure what they get",
    other: "Something else",
    skipped: "Closed without answering",
} as Record<string, string>;
const CANCEL = {
    UNSUBSCRIBE: "Turned off auto-renew",
    BILLING_ERROR: "Payment failed",
    DEVELOPER_INITIATED: "Cancelled by us",
    PRICE_INCREASE: "Did not accept a price increase",
    CUSTOMER_SUPPORT: "Refund / support",
    UNKNOWN: "Unknown",
} as Record<string, string>;

function Bars({ title, sub, rows, labels, colors }: { title: string; sub: string; rows: CountRow[]; labels: Record<string, string>; colors?: Record<string, string> }) {
    const total = rows.reduce((s, r) => s + r.count, 0);
    return (
        <div className={CARD}>
            <h3 className="et-section-title">{title}</h3>
            <p className="et-section-sub mb-4">{sub}</p>
            {total === 0 ? (
                <Note>No answers in this range yet.</Note>
            ) : (
                <ul className="space-y-3">
                    {rows.map((r) => {
                        const share = Math.round((r.count / total) * 1000) / 10;
                        return (
                            <li key={r.value ?? "none"} className="flex items-center gap-4">
                                <span className="w-[230px] shrink-0 text-[14px]">{labels[r.value ?? ""] ?? r.value ?? "—"}</span>
                                <div className="flex-1">
                                    <Meter pct={share} color={colors?.[r.value ?? ""]} />
                                </div>
                                <span className="w-[120px] shrink-0 text-right text-[14px] tabular-nums">
                                    <b>{share}%</b> <span className="text-[#8A8399]">({n(r.count)})</span>
                                </span>
                            </li>
                        );
                    })}
                </ul>
            )}
        </div>
    );
}

export default function FeedbackTab() {
    const { range, key, picker } = useRange();
    const data = useLoad(`feedback|${key}`, () => analyticsApi.feedback(range));

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-[13.5px] text-[#6C6580]">
                    What people told us with one tap. Written feedback stays on the <Link href="/feedback" className="font-semibold text-[#7C4DBE] underline">Feedback</Link> page.
                </p>
                {picker}
            </div>
            {!data ? (
                <Skeleton />
            ) : (
                <>
                    <div className="grid gap-6 xl:grid-cols-2">
                        <Bars title="Story ratings" sub="The faces at the end of every story (library and family stories)." rows={data.ratings} labels={RATING} colors={RATING_COLOR} />
                        <Bars
                            title="Why they didn't buy"
                            sub="Asked once a week at most, right after someone closes the paywall without a plan."
                            rows={data.paywall_reasons}
                            labels={PAYWALL}
                        />
                    </div>
                    <Table
                        title="Ratings by story type"
                        head={["Story type", "Rating", "Times", "People"]}
                        align={[2, 3]}
                        rows={data.ratings_by_type.map((r) => [r.story_type === "library" ? "Library story" : r.story_type === "family" ? "Family story" : r.story_type ?? "—", RATING[r.value ?? ""] ?? r.value, n(r.count), n(r.people)])}
                    />
                    <Table
                        title="Least liked stories"
                        sub="Stories with the most 😕 answers. Library story ids match the Admin Story list."
                        head={["Story", "Type", "😕 answers", "All ratings"]}
                        align={[2, 3]}
                        rows={data.least_liked_stories.map((s) => [
                            s.story_type === "library" && s.story_id ? (
                                <Link key="l" href={`/admin-story/edit/${s.story_id}`} className="font-semibold text-[#7C4DBE] underline">
                                    #{s.story_id}
                                </Link>
                            ) : (
                                `#${s.story_id ?? "—"}`
                            ),
                            s.story_type === "library" ? "Library" : "Family",
                            n(s.meh),
                            n(s.ratings),
                        ])}
                        empty="No 😕 answers in this range."
                    />
                    <Bars
                        title="Why subscriptions were cancelled"
                        sub="From the App Store / Google Play via RevenueCat. Stores only give these broad reasons."
                        rows={data.cancel_reasons}
                        labels={CANCEL}
                    />
                </>
            )}
        </div>
    );
}
