"use client";

import type { CSSProperties } from "react";

/*
  BlurOrbChart: overlapping soft circles whose AREA is proportional to a value
  in one unit (on the dashboard: growth % this month). Crisp glossy cores, a
  surface ring where they overlap, the softness lives in the glow. Purely
  presentational: it draws what it is given.
*/
export type Orb = {
  key: string;
  label: string;
  /** text shown inside the circle, e.g. "12,480" */
  display: string;
  /** value that sizes the circle (same unit across orbs) */
  size: number;
  /** CSS colour, e.g. "var(--color-sun)" */
  color: string;
  dark?: boolean;
};

// spots for up to three circles, biggest first
const SPOTS = [
  { left: 64, top: 50, dx: "-5px", dy: "4px", drift: "9s" },
  { left: 36, top: 60, dx: "4px", dy: "-6px", drift: "7s" },
  { left: 33, top: 26, dx: "3px", dy: "5px", drift: "8s" },
];

export default function BlurOrbChart({ orbs, maxRadius = 132, minRadius = 46 }: { orbs: Orb[]; maxRadius?: number; minRadius?: number }) {
  const max = Math.max(...orbs.map((o) => Math.abs(o.size)), 0.0001);
  const sorted = [...orbs].sort((a, b) => Math.abs(b.size) - Math.abs(a.size));
  return (
    <div className="et-orbs" role="img" aria-label={orbs.map((o) => `${o.label} ${o.display}`).join(", ")}>
      {sorted.map((o, i) => {
        const r = Math.max(minRadius, Math.sqrt(Math.abs(o.size) / max) * maxRadius);
        const spot = SPOTS[i] ?? SPOTS[SPOTS.length - 1];
        const style = {
          "--orb": o.color,
          "--dx": spot.dx,
          "--dy": spot.dy,
          "--drift": spot.drift,
          width: r * 2,
          height: r * 2,
          left: `${spot.left}%`,
          top: `${spot.top}%`,
          zIndex: i + 1,
        } as CSSProperties;
        return (
          <div key={o.key} className={`et-orb${o.dark ? " ink" : ""}`} style={style}>
            <b style={r < 75 ? { fontSize: 16 } : undefined}>{o.display}</b>
            <small>{o.label.toLowerCase()}</small>
          </div>
        );
      })}
    </div>
  );
}
