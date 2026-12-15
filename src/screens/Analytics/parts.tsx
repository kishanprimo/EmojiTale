"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import toast from "react-hot-toast";
import { apiError, isoDay } from "@/lib/costsApi";
import type { Range } from "@/lib/analyticsApi";

export const CARD = "et-panel p-[22px]";
export const PURPLE = "#7C4DBE";
export const RED = "#C8324A";
export const TEAL = "#14B8A6";
export const GREY = "#A39DB3";

export const RANGES = [
    { key: "7", label: "Last 7 days" },
    { key: "14", label: "Last 14 days" },
    { key: "30", label: "Last 30 days" },
    { key: "90", label: "Last 90 days" },
] as const;

const rangeDates = (days: number): Range => {
    const now = new Date();
    const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    return { from: isoDay(new Date(today.getTime() - (days - 1) * 86_400_000)), to: isoDay(today) };
};

/** The date range lives in the URL (?range=30) so every tab shares it and links keep it. */
export function useRange(): { range: Range; key: string; picker: ReactNode } {
    const router = useRouter();
    const params = useSearchParams();
    const key = RANGES.some((r) => r.key === params.get("range")) ? (params.get("range") as string) : "30";
    const set = (k: string) => {
        const next = new URLSearchParams(params.toString());
        next.set("range", k);
        router.replace(`/analytics?${next.toString()}`, { scroll: false });
    };
    const picker = (
        <select value={key} onChange={(e) => set(e.target.value)} aria-label="Date range" className="et-select w-auto min-w-[170px]">
            {RANGES.map((r) => (
                <option key={r.key} value={r.key}>
                    {r.label}
                </option>
            ))}
        </select>
    );
    return { range: rangeDates(Number(key)), key, picker };
}

/** Loads once per dependency key; keeps the last answer only for the key it belongs to. */
export function useLoad<T>(key: string, load: () => Promise<T>): T | null {
    const [result, setResult] = useState<{ key: string; value: T } | null>(null);
    useEffect(() => {
        let alive = true;
        load()
            .then((value) => alive && setResult({ key, value }))
            .catch((e) => toast.error(apiError(e)));
        return () => {
            alive = false;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [key]);
    return result?.key === key ? result.value : null;
}

export function Stat({ label, value, sub, strong, tone }: { label: string; value: string; sub?: string; strong?: boolean; tone?: "bad" | "good" }) {
    const color = tone === "bad" ? "text-[#C8324A]" : tone === "good" ? "text-[#1F8A57]" : strong ? "text-[#552F92]" : "text-[#221A30]";
    return (
        <div className={`${CARD} ${strong ? "!border-[#D9CBF0] !bg-[#F6F1FD]" : ""}`}>
            <p className="text-[13px] font-medium text-[#6C6580]">{label}</p>
            <p className={`mt-1.5 font-[family-name:var(--font-display)] text-[24px] font-semibold tabular-nums leading-tight ${color}`}>{value}</p>
            {sub && <p className="mt-1 text-[12.5px] tabular-nums text-[#8A8399]">{sub}</p>}
        </div>
    );
}

export function Table({
    title,
    sub,
    head,
    rows,
    empty,
    align,
}: {
    title?: string;
    sub?: ReactNode;
    head: string[];
    rows: ReactNode[][];
    empty?: ReactNode;
    /** Columns (by index) to right-align: numbers. */
    align?: number[];
}) {
    return (
        <div className={CARD}>
            {title && <h3 className="et-section-title">{title}</h3>}
            {sub && <p className="et-section-sub mb-3">{sub}</p>}
            {!sub && title && <div className="mb-3" />}
            {rows.length === 0 ? (
                <p className="rounded-[14px] bg-[#FAF8FC] px-4 py-6 text-center text-[14px] text-[#6C6580]">{empty ?? "Nothing in this range yet."}</p>
            ) : (
                <div className="overflow-x-auto">
                    <table className="w-full text-[14px]">
                        <thead>
                            <tr className="border-b border-[#E8E4EF] text-left text-[12.5px] text-[#6C6580]">
                                {head.map((h, i) => (
                                    <th key={`${h}${i}`} className={`pb-2.5 pr-3 font-medium ${align?.includes(i) ? "text-right" : ""}`}>
                                        {h}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {rows.map((r, ri) => (
                                <tr key={ri} className="border-b border-[#F2EFF6] align-top last:border-b-0">
                                    {r.map((c, ci) => (
                                        <td key={ci} className={`py-2.5 pr-3 ${align?.includes(ci) ? "text-right tabular-nums" : ""}`}>
                                            {c}
                                        </td>
                                    ))}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}

export const Skeleton = ({ h = "h-64" }: { h?: string }) => <div className={`${h} animate-pulse rounded-[20px] bg-[#EFEBF5]`} />;

/** Horizontal bar for a share (0–100). */
export function Meter({ pct, color = PURPLE }: { pct: number; color?: string }) {
    return (
        <div className="h-2 w-full min-w-[80px] overflow-hidden rounded-full bg-[#F1ECFA]" aria-hidden>
            <div className="h-full rounded-full" style={{ width: `${Math.max(0, Math.min(100, pct))}%`, background: color }} />
        </div>
    );
}

export const n = (v: number) => v.toLocaleString();
export const pct = (v: number) => `${v}%`;

export function Note({ children }: { children: ReactNode }) {
    return <p className="rounded-[14px] border border-[#E8E4EF] bg-[#FAF8FC] px-4 py-3 text-[13.5px] leading-relaxed text-[#5B5470]">{children}</p>;
}

/** Cell colour for a retention share: 0% almost white, 60%+ full purple. */
export const heat = (v: number) => {
    const a = Math.min(1, v / 60);
    return { background: `rgba(124, 77, 190, ${0.08 + a * 0.72})`, color: a > 0.8 ? "#fff" : "#221A30" };
};

/** "2026-12-07" → "Mon, Dec 7" (the day is already a UTC day, so it must not shift). */
export const shortDay = (day: string) =>
    new Date(`${day}T00:00:00Z`).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });
