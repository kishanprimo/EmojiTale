"use client";

import { Area, AreaChart, Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { analyticsApi, duration } from "@/lib/analyticsApi";
import { CARD, GREY, Note, PURPLE, RED, Skeleton, Stat, Table, TEAL, n, pct, useLoad, useRange } from "./parts";

export default function OverviewTab() {
    const { range, key, picker } = useRange();
    const data = useLoad(`overview|${key}`, () => analyticsApi.overview(range));
    const events = useLoad(`events|${key}`, () => analyticsApi.events(range));

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-[13.5px] tabular-nums text-[#6C6580]">
                    {range.from} → {range.to} (UTC). People = signed-in accounts, or devices before sign-in.
                </p>
                {picker}
            </div>

            {!data ? (
                <Skeleton />
            ) : (
                <>
                    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                        <Stat label="Active people" value={n(data.totals.active)} sub={`${n(data.totals.sessions)} sessions`} strong />
                        <Stat label="New installs" value={n(data.totals.installs)} sub={`${n(data.totals.signups)} sign-ups`} />
                        <Stat
                            label="Crash-free sessions"
                            value={pct(data.totals.crash_free_sessions_pct)}
                            sub="sessions with no uncaught error or OS kill"
                            tone={data.totals.crash_free_sessions_pct < 99 ? "bad" : "good"}
                        />
                        <Stat label="Typical session" value={duration(data.totals.median_session_s)} sub={`average ${duration(data.totals.avg_session_s)}`} />
                        <Stat label="Daily / monthly active" value={pct(data.stickiness.dau_mau_pct)} sub={`${n(data.stickiness.dau)} today of ${n(data.stickiness.mau)} this month`} />
                        <Stat label="Stories finished" value={n(data.totals.stories_finished)} sub={`${n(data.totals.stories_created)} created`} />
                        <Stat label="Trials · paid" value={`${n(data.totals.trials)} · ${n(data.totals.paid)}`} sub={`${n(data.totals.renewals)} renewals (store data)`} />
                        <Stat label="Cancellations" value={n(data.totals.cancellations)} sub="see Feedback for reasons" tone={data.totals.cancellations > 0 ? "bad" : undefined} />
                    </div>

                    <div className={CARD}>
                        <h3 className="et-section-title">Active people per day</h3>
                        <p className="et-section-sub mb-4">Anyone who opened the app that day.</p>
                        {data.daily.length === 0 ? (
                            <Note>No events yet. Data starts arriving from the first app release that includes analytics.</Note>
                        ) : (
                            <ResponsiveContainer width="100%" height={260}>
                                <AreaChart data={data.daily} margin={{ left: -12, right: 8 }}>
                                    <CartesianGrid stroke="#F0ECF6" vertical={false} />
                                    <XAxis dataKey="day" tick={{ fontSize: 12, fill: "#8A8399" }} tickFormatter={(d: string) => d.slice(5)} />
                                    <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#8A8399" }} />
                                    <Tooltip />
                                    <Area type="monotone" dataKey="active" name="Active people" stroke={PURPLE} fill="#EDE4FA" strokeWidth={2} />
                                </AreaChart>
                            </ResponsiveContainer>
                        )}
                    </div>

                    {data.daily.length > 0 && (
                        <div className={CARD}>
                            <h3 className="et-section-title">Installs, sign-ups, purchases and crashes</h3>
                            <p className="et-section-sub mb-4">Purchases come from the store (RevenueCat), so they match real money.</p>
                            <ResponsiveContainer width="100%" height={240}>
                                <BarChart data={data.daily} margin={{ left: -12, right: 8 }}>
                                    <CartesianGrid stroke="#F0ECF6" vertical={false} />
                                    <XAxis dataKey="day" tick={{ fontSize: 12, fill: "#8A8399" }} tickFormatter={(d: string) => d.slice(5)} />
                                    <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#8A8399" }} />
                                    <Tooltip />
                                    <Legend wrapperStyle={{ fontSize: 13 }} />
                                    <Bar dataKey="installs" name="Installs" fill={GREY} radius={[4, 4, 0, 0]} />
                                    <Bar dataKey="signups" name="Sign-ups" fill={PURPLE} radius={[4, 4, 0, 0]} />
                                    <Bar dataKey="purchases" name="Purchases" fill={TEAL} radius={[4, 4, 0, 0]} />
                                    <Bar dataKey="crashes" name="Crashes" fill={RED} radius={[4, 4, 0, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    )}
                </>
            )}

            <Table
                title="All events"
                sub="Everything the app and server recorded, most frequent first. An event that never shows up here is never happening."
                head={["Event", "From", "Times", "People"]}
                align={[2, 3]}
                rows={(events ?? []).map((e) => [<code key="n" className="text-[13px]">{e.name}</code>, e.source, n(e.count), n(e.people)])}
                empty={events ? undefined : "Loading…"}
            />
        </div>
    );
}
