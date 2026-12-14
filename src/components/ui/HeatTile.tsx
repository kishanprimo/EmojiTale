"use client";

import type { CSSProperties } from "react";
import { CalendarDays, CalendarCheck, Sparkles } from "lucide-react";
import type { GraphPeriod, GraphPoint } from "@/types/DashboardTypes/dashboardTypes";

/*
  HeatTile: a dark bento tile drawn from the SAME points as the User Growth
  chart, for whatever period is picked (no extra request). Month/year points
  become labelled tiles, day/week points become compact cells. Levels 1–4 are
  scaled min→max of the shown points so the spread is visible.
*/
const NOUN: Record<GraphPeriod, string> = { day: "day", week: "week", month: "month", year: "year" };
const ADJ: Record<GraphPeriod, string> = { day: "Daily", week: "Weekly", month: "Monthly", year: "Yearly" };

function fmt(period: GraphPeriod, label: string, long = false) {
  const d = new Date(label);
  if (isNaN(d.getTime())) return label;
  if (period === "year") return String(d.getFullYear());
  if (period === "month") return d.toLocaleDateString("en-US", long ? { month: "short", year: "numeric" } : { month: "short" });
  return d.toLocaleDateString("en-US", { month: "short", day: "2-digit" });
}

export default function HeatTile({ data, period, loading = false }: { data: GraphPoint[]; period: GraphPeriod; loading?: boolean }) {
  const counts = data.map((d) => d.count);
  const max = counts.length ? Math.max(...counts) : 0;
  const min = counts.length ? Math.min(...counts) : 0;
  const level = (v: number) => (v <= 0 ? "" : `l${Math.min(4, 1 + Math.floor(((v - min) / Math.max(1, max - min)) * 3.999))}`);
  const busiest = data.reduce<GraphPoint | null>((b, d) => (!b || d.count > b.count ? d : b), null);
  const avg = counts.length ? Math.round(counts.reduce((a, b) => a + b, 0) / counts.length) : 0;
  const dense = period === "day" || period === "week";
  const range = data.length ? `${fmt(period, data[0].label, true)} to ${fmt(period, data[data.length - 1].label, true)}` : "No data in this range";

  return (
    <article className="et-card et-card-dark et-rise flex h-full flex-col">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="et-section-title">New users by {NOUN[period]}</h2>
          <p className="et-section-sub">{range}</p>
        </div>
        <span className="et-icon-circle"><CalendarDays size={18} /></span>
      </div>

      {loading ? (
        <div className="mt-5 grid grid-cols-4 gap-2">{Array.from({ length: 12 }).map((_, i) => <span key={i} className="h-[62px] animate-pulse rounded-[14px] bg-[var(--color-ink-raised)]" />)}</div>
      ) : data.length === 0 ? (
        <p className="mt-6 text-[13.5px] text-[var(--color-on-ink-muted)]">Nothing in this range yet.</p>
      ) : (
        <div className={`et-heat mt-5 ${dense ? "dense" : "months"}`}>
          {data.map((d, i) => (
            <span
              key={d.label + i}
              className={`h ${level(d.count)}${i === data.length - 1 ? " now" : ""}`}
              style={{ ["--k" as string]: Math.min(i, 40) } as CSSProperties}
              title={`${fmt(period, d.label, true)}: ${d.count.toLocaleString()} new users`}
            >
              {dense ? (
                period === "day" ? new Date(d.label).getDate() || "" : ""
              ) : (
                <>
                  {fmt(period, d.label)}
                  <b>{d.count.toLocaleString()}</b>
                </>
              )}
            </span>
          ))}
        </div>
      )}

      <div className="et-cal-legend mt-4">
        <span><i style={{ background: "#fff4cc" }} />Fewer</span>
        <span><i style={{ background: "#ffc61a" }} />More</span>
        <span><i style={{ boxShadow: "0 0 0 1.5px var(--color-on-ink)" }} />Latest</span>
      </div>

      {busiest && !loading ? (
        <div className="mt-auto flex flex-col gap-2 pt-4">
          <div className="et-tile-row">
            <span className="et-icon-circle"><Sparkles size={17} /></span>
            <span><b className="block text-[14px]">Busiest {NOUN[period]}</b><span className="text-[12.5px] text-[var(--color-on-ink-muted)]">{fmt(period, busiest.label, true)}</span></span>
            <b className="text-[28px] font-bold tabular-nums tracking-[-0.03em] text-[var(--color-sun)]">{busiest.count.toLocaleString()}</b>
          </div>
          <div className="et-tile-row">
            <span className="et-icon-circle"><CalendarCheck size={17} /></span>
            <span><b className="block text-[14px]">{ADJ[period]} average</b><span className="text-[12.5px] text-[var(--color-on-ink-muted)]">This range</span></span>
            <b className="text-[28px] font-bold tabular-nums tracking-[-0.03em]">{avg.toLocaleString()}</b>
          </div>
        </div>
      ) : null}
    </article>
  );
}
