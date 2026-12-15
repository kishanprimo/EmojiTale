"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { analyticsApi, screenLabel, type TimelineRow } from "@/lib/analyticsApi";

const BAD = new Set(["app_error", "api_error", "story_generation_failed", "story_generation_failed_server", "purchase_failed", "tts_playback_error"]);
const SHOWN = 40;

const when = (iso: string) => new Date(iso).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });

/** What this account did in the app: sessions, where each one ended, and the errors they hit. */
export default function UserActivity({ userId }: { userId: number }) {
    const [rows, setRows] = useState<TimelineRow[] | null>(null);
    const [failed, setFailed] = useState(false);
    const [all, setAll] = useState(false);

    useEffect(() => {
        let alive = true;
        setRows(null);
        setFailed(false);
        analyticsApi
            .timeline({ user_id: userId }, 300)
            .then((r) => alive && setRows(r))
            .catch(() => alive && setFailed(true));
        return () => {
            alive = false;
        };
    }, [userId]);

    const summary = useMemo(() => {
        if (!rows?.length) return null;
        const bySession = new Map<string, TimelineRow[]>();
        rows.forEach((r) => {
            const k = r.session_id ?? `none-${r.occurred_at.slice(0, 10)}`;
            bySession.set(k, [...(bySession.get(k) ?? []), r]);
        });
        const sessions = [...bySession.values()].map((list) => {
            // rows are newest first
            const lastScreen = list.find((r) => r.screen)?.screen ?? null;
            return { start: list[list.length - 1].occurred_at, end: list[0].occurred_at, count: list.length, lastScreen, errors: list.filter((r) => BAD.has(r.name)).length };
        });
        return { sessions: sessions.slice(0, 5), errors: rows.filter((r) => BAD.has(r.name)), last: rows[0], device: [rows[0].platform, rows[0].app_version].filter(Boolean).join(" ") };
    }, [rows]);

    return (
        <div className="mt-10">
            <div className="mb-3.5 flex items-end justify-between gap-3">
                <div>
                    <h2 className="et-section-title">Activity</h2>
                    <p className="et-section-sub">Where this user went in the app, where each visit ended, and what went wrong</p>
                </div>
                <Link href={`/analytics?tab=people&user_id=${userId}`} className="et-btn et-btn-secondary">
                    Full timeline
                </Link>
            </div>

            {failed ? (
                <div className="et-panel p-[22px] text-sm text-[#6C6580]">Could not load activity.</div>
            ) : !rows ? (
                <div className="et-panel p-[22px] text-sm text-[#8A8399]">Loading…</div>
            ) : !summary ? (
                <div className="et-panel p-[22px] text-sm text-[#6C6580]">
                    No activity recorded yet. Activity only arrives from app builds that include the new tracking, and not from debug builds.
                </div>
            ) : (
                <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
                    <div className="space-y-4">
                        <div className="et-panel p-[22px]">
                            <p className="text-xs font-medium text-[#8A8399]">Last seen</p>
                            <p className="mt-1 text-[15px] font-semibold text-[#221A30]">{when(summary.last.occurred_at)}</p>
                            <p className="mt-0.5 text-[12.5px] text-[#8A8399]">
                                {[summary.device, summary.last.screen ? `on ${screenLabel(summary.last.screen)}` : ""].filter(Boolean).join(" · ")}
                            </p>
                        </div>

                        <div className="et-panel p-[22px]">
                            <p className="mb-2 text-xs font-medium text-[#8A8399]">Recent visits (last screen = where they left)</p>
                            <ul className="space-y-2">
                                {summary.sessions.map((s, i) => (
                                    <li key={i} className="flex flex-wrap items-baseline gap-x-3 text-[13px]">
                                        <span className="tabular-nums text-[#221A30]">{when(s.start)}</span>
                                        <span className="text-[#6C6580]">left on {screenLabel(s.lastScreen)}</span>
                                        <span className="text-[12px] text-[#8A8399]">{s.count} events</span>
                                        {s.errors > 0 && <span className="rounded-full bg-[#FDECEF] px-2 py-0.5 text-[11.5px] font-medium text-[#C8324A]">{s.errors} error{s.errors > 1 ? "s" : ""}</span>}
                                    </li>
                                ))}
                            </ul>
                        </div>

                        <div className="et-panel p-[22px]">
                            <p className="mb-2 text-xs font-medium text-[#8A8399]">Problems ({summary.errors.length})</p>
                            {summary.errors.length === 0 ? (
                                <p className="text-[13px] text-[#6C6580]">No errors recorded.</p>
                            ) : (
                                <ul className="space-y-1.5">
                                    {summary.errors.slice(0, 8).map((e, i) => (
                                        <li key={i} className="text-[13px]">
                                            <code className="font-semibold text-[#C8324A]">{e.name}</code>
                                            {e.screen && <span className="text-[#6C6580]"> on {screenLabel(e.screen)}</span>}
                                            <span className="ml-2 text-[12px] text-[#8A8399]">{when(e.occurred_at)}</span>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>
                    </div>

                    <div className="et-panel p-[22px]">
                        <p className="mb-2 text-xs font-medium text-[#8A8399]">Latest events</p>
                        <ol className="space-y-1">
                            {rows.slice(0, all ? rows.length : SHOWN).map((r, i) => {
                                const bad = BAD.has(r.name);
                                return (
                                    <li key={i} className={`flex flex-wrap items-baseline gap-x-3 rounded-[10px] px-3 py-1.5 ${bad ? "bg-[#FDECEF]" : "hover:bg-[#FAF8FC]"}`}>
                                        <span className="w-[110px] shrink-0 tabular-nums text-[12px] text-[#8A8399]">{when(r.occurred_at)}</span>
                                        <code className={`text-[13px] ${bad ? "font-semibold text-[#C8324A]" : "text-[#221A30]"}`}>{r.name}</code>
                                        {r.screen && <span className="text-[12.5px] text-[#6C6580]">on {screenLabel(r.screen)}</span>}
                                    </li>
                                );
                            })}
                        </ol>
                        {rows.length > SHOWN && (
                            <button className="et-btn et-btn-secondary mt-3" onClick={() => setAll((v) => !v)}>
                                {all ? "Show fewer" : `Show all ${rows.length}`}
                            </button>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
