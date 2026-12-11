"use client";

import { analyticsApi, screenLabel } from "@/lib/analyticsApi";
import { Meter, Note, RED, Skeleton, Table, n, useLoad, useRange } from "./parts";

export default function ScreensTab() {
    const { range, key, picker } = useRange();
    const rows = useLoad(`screens|${key}`, () => analyticsApi.screens(range));

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-[13.5px] text-[#6C6580]">The last screen of each session: where people put the app down.</p>
                {picker}
            </div>
            {!rows ? (
                <Skeleton />
            ) : (
                <>
                    <Table
                        title="Where people leave"
                        sub={
                            <>
                                <b>Share of exits</b>: of all sessions, how many ended here. <b>Exit rate</b>: of visits to this screen, how many were the last thing
                                in the session. A high exit rate on a screen that should lead somewhere (Create Story, the paywall, a story reader mid-way) is a problem.
                            </>
                        }
                        head={["Screen", "Share of exits", "", "Exit rate", "Visits", "People", "Typical time"]}
                        align={[1, 3, 4, 5, 6]}
                        rows={rows.map((r) => [
                            <span key="s" className="font-medium">
                                {screenLabel(r.screen)}
                            </span>,
                            `${r.exit_share_pct}%`,
                            <div key="m" className="w-[140px]">
                                <Meter pct={r.exit_share_pct * 2} />
                            </div>,
                            <span key="e" className={r.exit_rate_pct >= 50 && r.views >= 20 ? "font-semibold text-[#C8324A]" : ""}>
                                {r.views ? `${r.exit_rate_pct}%` : "—"}
                            </span>,
                            n(r.views),
                            n(r.people),
                            r.median_time_s === null ? "—" : `${r.median_time_s} s`,
                        ])}
                        empty="No screen data in this range yet."
                    />
                    <Note>
                        Home, My Stories, Explore and Settings are the four main tabs. Leaving from Home is normal (people finish and close the app);
                        leaving <span style={{ color: RED }}>mid-flow</span> is what to look at.
                    </Note>
                </>
            )}
        </div>
    );
}
