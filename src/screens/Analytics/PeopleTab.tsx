"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { analyticsApi, screenLabel } from "@/lib/analyticsApi";
import { CARD, Note, Skeleton, useLoad } from "./parts";

const IMPORTANT = new Set(["app_error", "api_error", "story_generation_failed", "story_generation_failed_server", "purchase_failed", "tts_playback_error"]);

/** One person's recent events, newest first: "what happened just before it broke?" */
export default function PeopleTab() {
    const router = useRouter();
    const params = useSearchParams();
    const userId = Number(params.get("user_id")) || 0;
    const [draft, setDraft] = useState(userId ? String(userId) : "");
    const rows = useLoad(`timeline|${userId}`, () => (userId ? analyticsApi.timeline({ user_id: userId }) : Promise.resolve(null)));

    const open = (id: string) => {
        const next = new URLSearchParams(params.toString());
        next.set("tab", "people");
        if (id) next.set("user_id", id);
        else next.delete("user_id");
        router.replace(`/analytics?${next.toString()}`, { scroll: false });
    };

    const dayOf = (iso: string) => new Date(iso).toLocaleDateString();
    return (
        <div className="space-y-6">
            <form
                className={`${CARD} flex flex-wrap items-end gap-3`}
                onSubmit={(e) => {
                    e.preventDefault();
                    open(draft.trim());
                }}
            >
                <label className="w-[220px]">
                    <span className="et-label">User id</span>
                    <input className="et-input" inputMode="numeric" value={draft} onChange={(e) => setDraft(e.target.value.replace(/\D/g, ""))} placeholder="e.g. 1042" />
                </label>
                <button className="et-btn et-btn-primary" type="submit" disabled={!draft}>
                    Show timeline
                </button>
                {userId ? (
                    <Link href={`/users/view/${userId}`} className="et-btn et-btn-secondary">
                        Open user
                    </Link>
                ) : null}
                <p className="et-help w-full">The last 300 things this account did in the app, newest first. Useful when someone reports a problem.</p>
            </form>

            {!userId ? null : !rows ? (
                <Skeleton />
            ) : rows.length === 0 ? (
                <Note>No events for this user yet.</Note>
            ) : (
                <div className={CARD}>
                    <ol className="space-y-1.5">
                        {rows.map((r, i) => {
                            const when = new Date(r.occurred_at);
                            const day = dayOf(r.occurred_at);
                            const showDay = i === 0 || dayOf(rows[i - 1].occurred_at) !== day;
                            const bad = IMPORTANT.has(r.name);
                            return (
                                <li key={i}>
                                    {showDay && <p className="mb-1 mt-4 text-[12.5px] font-semibold uppercase tracking-wide text-[#8A8399] first:mt-0">{day}</p>}
                                    <div className={`flex flex-wrap items-baseline gap-x-3 gap-y-0.5 rounded-[10px] px-3 py-1.5 ${bad ? "bg-[#FDECEF]" : "hover:bg-[#FAF8FC]"}`}>
                                        <span className="w-[64px] shrink-0 tabular-nums text-[12.5px] text-[#8A8399]">{when.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                                        <code className={`text-[13px] ${bad ? "font-semibold text-[#C8324A]" : "text-[#221A30]"}`}>{r.name}</code>
                                        {r.screen && <span className="text-[12.5px] text-[#6C6580]">on {screenLabel(r.screen)}</span>}
                                        {r.member_id && <span className="text-[12px] text-[#8A8399]">child #{r.member_id}</span>}
                                        {r.props && (
                                            <span className="min-w-0 break-words text-[12px] text-[#8A8399]">
                                                {Object.entries(r.props)
                                                    .filter(([k]) => k !== "stack")
                                                    .map(([k, v]) => `${k}: ${v}`)
                                                    .join(" · ")}
                                            </span>
                                        )}
                                        <span className="ml-auto text-[11.5px] text-[#A39DB3]">
                                            {r.source === "server" ? "server" : [r.platform, r.app_version].filter(Boolean).join(" ")}
                                        </span>
                                    </div>
                                </li>
                            );
                        })}
                    </ol>
                </div>
            )}
        </div>
    );
}
