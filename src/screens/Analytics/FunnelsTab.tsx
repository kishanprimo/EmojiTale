"use client";

import { useState } from "react";
import { analyticsApi, duration } from "@/lib/analyticsApi";
import { CARD, Meter, Note, RED, Skeleton, n, useLoad, useRange } from "./parts";

const WINDOWS = [1, 3, 7, 14, 30];

export default function FunnelsTab() {
    const { range, key, picker } = useRange();
    const defs = useLoad("funnels", () => analyticsApi.funnels());
    const [funnel, setFunnel] = useState("onboarding");
    const [windowDays, setWindowDays] = useState(7);
    const [customDraft, setCustomDraft] = useState("");
    const [custom, setCustom] = useState("");

    const isCustom = funnel === "custom";
    const ready = !isCustom || custom.split(",").filter((s) => s.trim()).length >= 2;
    const loadKey = `funnel|${key}|${funnel}|${windowDays}|${isCustom ? custom : ""}`;
    const result = useLoad(loadKey, () =>
        ready ? analyticsApi.funnel(range, isCustom ? { steps: custom, window_days: windowDays } : { key: funnel, window_days: windowDays }) : Promise.resolve(null)
    );
    const steps = result?.steps ?? [];
    const worst = steps.slice(1).reduce<number | null>((w, s, i) => (w === null || s.pct_of_previous < steps[w + 1].pct_of_previous ? i : w), null);

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="et-tabs overflow-x-auto" role="tablist" aria-label="Funnel">
                    {(defs?.funnels ?? []).map((f) => (
                        <button key={f.key} role="tab" aria-selected={funnel === f.key} data-active={funnel === f.key} onClick={() => setFunnel(f.key)} className="et-tab whitespace-nowrap">
                            {f.title}
                        </button>
                    ))}
                    <button role="tab" aria-selected={isCustom} data-active={isCustom} onClick={() => setFunnel("custom")} className="et-tab whitespace-nowrap">
                        Custom
                    </button>
                </div>
                <div className="flex items-center gap-2">
                    <select value={windowDays} onChange={(e) => setWindowDays(Number(e.target.value))} aria-label="Time allowed between steps" className="et-select w-auto">
                        {WINDOWS.map((w) => (
                            <option key={w} value={w}>
                                {w === 1 ? "Within 1 day" : `Within ${w} days`}
                            </option>
                        ))}
                    </select>
                    {picker}
                </div>
            </div>

            {isCustom && (
                <form
                    className={`${CARD} flex flex-wrap items-end gap-3`}
                    onSubmit={(e) => {
                        e.preventDefault();
                        setCustom(customDraft.replace(/\s+/g, ""));
                    }}
                >
                    <label className="min-w-[280px] flex-1">
                        <span className="et-label">Event names, in order, separated by commas</span>
                        <input
                            className="et-input"
                            placeholder="today_pick_opened,story_opened,story_completed"
                            value={customDraft}
                            onChange={(e) => setCustomDraft(e.target.value)}
                        />
                    </label>
                    <button className="et-btn et-btn-primary" type="submit">
                        Show funnel
                    </button>
                    <p className="et-help w-full">Event names are listed on the Overview tab under All events.</p>
                </form>
            )}

            {!ready ? (
                <Note>Enter at least two event names.</Note>
            ) : !result ? (
                <Skeleton />
            ) : (
                <div className={CARD}>
                    <h3 className="et-section-title">Where people drop off</h3>
                    <p className="et-section-sub mb-5">
                        People who did the first step in the range, then each next step within {windowDays === 1 ? "1 day" : `${windowDays} days`} of the one before.
                    </p>
                    {steps[0]?.count === 0 ? (
                        <Note>Nobody did the first step in this range yet.</Note>
                    ) : (
                        <ol className="space-y-4">
                            {steps.map((s, i) => {
                                const isWorst = worst !== null && i === worst + 1 && s.dropped > 0;
                                return (
                                    <li key={`${s.name}${i}`}>
                                        {i > 0 && (
                                            <p className={`mb-1.5 text-[12.5px] tabular-nums ${isWorst ? "font-semibold text-[#C8324A]" : "text-[#8A8399]"}`}>
                                                ↓ {s.pct_of_previous}% continued · {n(s.dropped)} left here
                                                {s.median_time_from_previous_s !== null ? ` · typically ${duration(s.median_time_from_previous_s)} later` : ""}
                                                {isWorst ? " · biggest drop" : ""}
                                            </p>
                                        )}
                                        <div className="flex items-center gap-4">
                                            <div className="w-[210px] shrink-0">
                                                <p className="text-[14px] font-medium text-[#221A30]">
                                                    {i + 1}. {s.step}
                                                </p>
                                                <code className="text-[11.5px] text-[#8A8399]">{s.name}</code>
                                            </div>
                                            <div className="flex-1">
                                                <Meter pct={s.pct_of_start} color={isWorst ? RED : undefined} />
                                            </div>
                                            <p className="w-[130px] shrink-0 text-right text-[14px] tabular-nums">
                                                <b>{n(s.count)}</b> <span className="text-[#8A8399]">({s.pct_of_start}%)</span>
                                            </p>
                                        </div>
                                    </li>
                                );
                            })}
                        </ol>
                    )}
                </div>
            )}
        </div>
    );
}
