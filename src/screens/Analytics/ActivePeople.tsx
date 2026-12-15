"use client";

import { useState } from "react";
import Link from "next/link";
import { ago, analyticsApi, type ActivePerson, type PeopleSegment, type Range } from "@/lib/analyticsApi";
import { CARD, Note, PURPLE, Skeleton, n, shortDay, useLoad } from "./parts";

const PAGE = 50;
const STRIP_DAYS = 14;

const SEGMENTS: { key: PeopleSegment; label: string; hint: string; chip: string }[] = [
    { key: "regular", label: "Regular", hint: "Opened the app on 3 or more different days in the last 7", chip: "bg-[#E6F5EC] text-[#1F8A57]" },
    { key: "returning", label: "Came back", hint: "Opened the app on at least 2 days, and was here in the last 7", chip: "bg-[#F1ECFA] text-[#552F92]" },
    { key: "quiet", label: "Gone quiet", hint: "Came back before, but not in the last 7 days", chip: "bg-[#FDF3E0] text-[#8A5A00]" },
    { key: "one_day", label: "Only one day", hint: "Opened the app on one day and has not come back", chip: "bg-[#FDECEF] text-[#C8324A]" },
    { key: "new", label: "New today", hint: "First seen today", chip: "bg-[#E8F1FB] text-[#1F5FA8]" },
];

/** The last days of the range, oldest first. */
const stripDays = (r: Range) => {
    const last = Date.parse(`${r.to}T00:00:00Z`);
    const first = Math.max(Date.parse(`${r.from}T00:00:00Z`), last - (STRIP_DAYS - 1) * 86_400_000);
    const days: string[] = [];
    for (let t = first; t <= last; t += 86_400_000) days.push(new Date(t).toISOString().slice(0, 10));
    return days;
};

function Person({ p }: { p: ActivePerson }) {
    const name = p.name || p.email || (p.user_id ? `User #${p.user_id}` : "Not signed in");
    return (
        <div className="min-w-[180px]">
            {p.user_id ? (
                <Link href={`/users/view/${p.user_id}`} className="font-medium text-[#552F92] hover:underline">
                    {name}
                </Link>
            ) : (
                <span className="font-medium text-[#6C6580]">{name}</span>
            )}
            {p.is_premium && <span className="ml-2 rounded-full bg-[#F1ECFA] px-2 py-0.5 text-[11px] font-medium text-[#552F92]">Pro</span>}
            <p className="text-[12px] text-[#8A8399]">
                {[p.name && p.email ? p.email : null, p.user_id ? null : `device ${p.install_id?.slice(0, 8)}`, p.platform, p.app_version].filter(Boolean).join(" · ")}
            </p>
        </div>
    );
}

/** Everyone who opened the app in the range, with a square for each day they did. */
export default function ActivePeople({
    range,
    rangeKey,
    firstDay,
    clearFirstDay,
}: {
    range: Range;
    rangeKey: string;
    firstDay: string | null;
    clearFirstDay: () => void;
}) {
    const [segment, setSegment] = useState<PeopleSegment | null>(null);
    const [draft, setDraft] = useState("");
    const [search, setSearch] = useState("");
    const [page, setPage] = useState(0);
    const data = useLoad(`people|${rangeKey}|${firstDay}|${segment}|${search}|${page}`, () =>
        analyticsApi.activePeople(range, {
            segment: segment ?? undefined,
            first_day: firstDay ?? undefined,
            search: search || undefined,
            limit: PAGE,
            offset: page * PAGE,
        })
    );
    // Counts describe the whole range, so they stay on screen while a filter loads.
    const counts = useLoad(`people-counts|${rangeKey}`, () => analyticsApi.activePeople(range, { limit: 1 }));
    const days = stripDays(range);
    const choose = (s: PeopleSegment | null) => {
        setSegment(s);
        setPage(0);
    };
    const pages = data ? Math.ceil(data.matching / PAGE) : 0;

    return (
        <div className={CARD}>
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <h3 className="et-section-title">Who opened the app</h3>
                    <p className="et-section-sub">One square per day, the last {days.length} days. Purple means they opened the app that day. Most active first.</p>
                </div>
                <form
                    className="flex gap-2"
                    onSubmit={(e) => {
                        e.preventDefault();
                        setSearch(draft.trim());
                        setPage(0);
                    }}
                >
                    <input className="et-input w-[220px]" type="search" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Name, email or user id" aria-label="Search people" />
                    <button className="et-btn et-btn-secondary" type="submit">
                        Search
                    </button>
                </form>
            </div>

            <div className="my-4 flex flex-wrap items-center gap-2">
                <button type="button" aria-pressed={!segment} onClick={() => choose(null)} className={`et-btn ${segment ? "et-btn-secondary" : "et-btn-primary"}`}>
                    Everyone {counts ? n(counts.total) : ""}
                </button>
                {SEGMENTS.map((s) => (
                    <button
                        key={s.key}
                        type="button"
                        title={s.hint}
                        aria-pressed={segment === s.key}
                        onClick={() => choose(segment === s.key ? null : s.key)}
                        className={`et-btn ${segment === s.key ? "et-btn-primary" : "et-btn-secondary"}`}
                    >
                        {s.label} {counts ? n(counts.segments[s.key]) : ""}
                    </button>
                ))}
            </div>
            {segment && <p className="et-help mb-3">{SEGMENTS.find((s) => s.key === segment)?.hint}.</p>}
            {firstDay && (
                <p className="mb-3 text-[13.5px] text-[#221A30]">
                    Only people who first opened the app on <b>{shortDay(firstDay)}</b>.{" "}
                    <button type="button" className="font-medium text-[#552F92] hover:underline" onClick={clearFirstDay}>
                        Show all days
                    </button>
                </p>
            )}

            {!data ? (
                <Skeleton />
            ) : data.people.length === 0 ? (
                <Note>Nobody matches.</Note>
            ) : (
                <div className="overflow-x-auto">
                    <table className="w-full text-[13.5px]">
                        <thead>
                            <tr className="border-b border-[#E8E4EF] text-left text-[12.5px] text-[#6C6580]">
                                <th className="pb-2.5 pr-4 font-medium">Person</th>
                                <th className="pb-2.5 pr-4 font-medium">How often</th>
                                <th className="pb-2.5 pr-4 font-medium">
                                    <span className="flex gap-1">
                                        {days.map((d) => (
                                            <span key={d} className="w-[18px] text-center text-[11px] tabular-nums" title={shortDay(d)}>
                                                {Number(d.slice(8))}
                                            </span>
                                        ))}
                                    </span>
                                </th>
                                <th className="pb-2.5 pr-4 text-right font-medium">Days opened</th>
                                <th className="pb-2.5 pr-4 text-right font-medium">Visits</th>
                                <th className="pb-2.5 pr-4 font-medium">First seen</th>
                                <th className="pb-2.5 font-medium">Last seen</th>
                            </tr>
                        </thead>
                        <tbody>
                            {data.people.map((p) => {
                                const active = new Set(p.active_days);
                                const s = SEGMENTS.find((x) => x.key === p.segment);
                                return (
                                    <tr key={p.user_id ? `u${p.user_id}` : `i${p.install_id}`} className="border-b border-[#F2EFF6] last:border-b-0">
                                        <td className="py-2.5 pr-4">
                                            <Person p={p} />
                                        </td>
                                        <td className="py-2.5 pr-4">
                                            <span title={s?.hint} className={`whitespace-nowrap rounded-full px-2.5 py-1 text-[12px] font-medium ${s?.chip}`}>
                                                {s?.label}
                                            </span>
                                        </td>
                                        <td className="py-2.5 pr-4">
                                            <span className="flex gap-1" role="img" aria-label={`Opened on ${p.active_days.map(shortDay).join("; ")}`}>
                                                {days.map((d) => (
                                                    <span
                                                        key={d}
                                                        title={`${shortDay(d)}: ${active.has(d) ? "opened the app" : "not opened"}`}
                                                        className="h-[18px] w-[18px] rounded-[4px]"
                                                        style={{ background: active.has(d) ? PURPLE : "#EFEBF5" }}
                                                    />
                                                ))}
                                            </span>
                                        </td>
                                        <td className="py-2.5 pr-4 text-right tabular-nums">{n(p.days_active)}</td>
                                        <td className="py-2.5 pr-4 text-right tabular-nums">{n(p.sessions)}</td>
                                        <td className="whitespace-nowrap py-2.5 pr-4">
                                            {shortDay(p.first_day)}
                                            {p.joined_at && p.joined_at.slice(0, 10) < p.first_day && (
                                                <span className="block text-[12px] text-[#8A8399]">joined {shortDay(p.joined_at.slice(0, 10))}</span>
                                            )}
                                        </td>
                                        <td className="whitespace-nowrap py-2.5">{ago(p.last_seen)}</td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}

            {pages > 1 && (
                <div className="mt-4 flex items-center justify-end gap-3 text-[13px] text-[#6C6580]">
                    <span className="tabular-nums">
                        {n(page * PAGE + 1)}–{n(Math.min((page + 1) * PAGE, data?.matching ?? 0))} of {n(data?.matching ?? 0)}
                    </span>
                    <button type="button" className="et-btn et-btn-secondary" disabled={page === 0} onClick={() => setPage(page - 1)}>
                        Previous
                    </button>
                    <button type="button" className="et-btn et-btn-secondary" disabled={page + 1 >= pages} onClick={() => setPage(page + 1)}>
                        Next
                    </button>
                </div>
            )}
        </div>
    );
}
