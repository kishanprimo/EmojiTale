"use client";

import { getStoryPages, type StoryType } from "@/lib/popularStoriesApi";
import { Skeleton, useLoad } from "@/screens/Analytics/parts";

/** Page by page: how many people were still reading, with the page most of them stopped on marked. */
export default function StoryPagesChart({ type, id }: { type: StoryType; id: number }) {
    const data = useLoad(`story-pages|${type}|${id}`, () => getStoryPages(type, id));
    if (!data) return <Skeleton h="h-40" />;
    const unknown = data.unknown > 0 && `${data.unknown} more opened it in an older app version that doesn't report pages.`;
    if (data.people === 0 || data.pages.length === 0)
        return <p className="text-[13.5px] text-[#6C6580]">No page-by-page data yet. {unknown}</p>;

    const worst = Math.max(...data.pages.map((p) => p.left));
    const steps = [
        ...data.pages.map((p) => ({ key: `p${p.page}`, label: `Page ${p.page}`, count: p.reached, pct: p.reached_pct, left: p.left })),
        { key: "end", label: "Finished", count: data.finished, pct: data.finished_pct, left: 0 },
    ];
    return (
        <div>
            <p className="text-[13.5px] font-medium text-[#221A30]">Where people stop reading</p>
            <p className="mb-4 text-[12.5px] text-[#6C6580]">
                {data.people} people. Each bar: how many were still reading on that page. Red: the page most people stopped on. {unknown}
            </p>
            <ol className="flex gap-2 overflow-x-auto pb-1">
                {steps.map((s) => {
                    const stop = worst > 0 && s.left === worst;
                    return (
                        <li key={s.key} className="flex min-w-[62px] flex-1 flex-col text-center text-[12px] tabular-nums">
                            <b className="font-semibold text-[#221A30]">{s.pct}%</b>
                            <div className="mt-1 flex h-28 items-end rounded-[6px] bg-[#F4F1F9]" aria-hidden>
                                <div
                                    className="w-full rounded-[6px]"
                                    style={{ height: `${s.pct}%`, background: stop ? "#D9536A" : s.key === "end" ? "#1F8A57" : "#7C4DBE" }}
                                />
                            </div>
                            <span className="mt-1.5 text-[#221A30]">{s.label}</span>
                            <span className={stop ? "font-medium text-[#A82339]" : "text-[#6C6580]"}>{s.left > 0 ? `${s.left} stopped` : `${s.count} people`}</span>
                        </li>
                    );
                })}
            </ol>
        </div>
    );
}
