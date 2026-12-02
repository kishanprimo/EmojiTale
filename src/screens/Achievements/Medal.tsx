"use client";

import { useId } from "react";

const mix = (hex: string, other: 0 | 255, t: number) => {
    const n = parseInt(hex.slice(1), 16);
    const c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(v + (other - v) * t));
    return `rgb(${c.join(",")})`;
};

/** Pointy-top hexagon with rounded corners. */
const hexagon = (cx: number, cy: number, r: number) => {
    const pts = Array.from({ length: 6 }, (_, i) => {
        const a = -Math.PI / 2 + (i * Math.PI) / 3;
        return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
    });
    const at = (p: number[], q: number[]) => p.map((v, i) => (v + (q[i] - v) * 0.16).toFixed(2)).join(" ");
    return pts.map((p, i) => `${i ? "L" : "M"}${at(p, pts[(i + 5) % 6])}Q${p[0].toFixed(2)} ${p[1].toFixed(2)} ${at(p, pts[(i + 1) % 6])}`).join("") + "Z";
};

const star = (cx: number, cy: number, r: number) =>
    Array.from({ length: 10 }, (_, i) => {
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const k = i % 2 ? r * 0.5 : r;
        return `${(cx + Math.cos(a) * k).toFixed(2)},${(cy + Math.sin(a) * k).toFixed(2)}`;
    }).join(" ");

const CX = 42;
const CY = 44.5;
const R = 43;
const STARS = [[-0.48, -0.3, 0.085], [0.48, -0.3, 0.07], [-0.55, 0.22, 0.06], [0.55, 0.22, 0.085], [0, -0.64, 0.075], [0, 0.62, 0.07]];

/** The app's medal, drawn the same way as achievement_medal.dart. `size` is its height. */
export default function Medal({ color, art, size }: { color: string; art: string; size: number }) {
    const id = useId();
    const fill = (name: string) => `url(#${id}${name})`;
    const linear = (name: string, top: string, bottom: string) => (
        <linearGradient id={id + name} x1="0" y1="0" x2="0" y2="1">
            <stop stopColor={top} />
            <stop offset="1" stopColor={bottom} />
        </linearGradient>
    );
    return (
        <svg viewBox="0 0 84 100" width={size * 0.84} height={size} aria-hidden>
            <defs>
                {linear("tail", mix(color, 0, 0.35), mix(color, 255, 0.12))}
                {linear("rim", mix(color, 255, 0.42), mix(color, 0, 0.08))}
                {linear("bevel", mix(color, 255, 0.1), color)}
                {linear("edge", mix(color, 0, 0.5), mix(color, 255, 0.35))}
                <radialGradient id={id + "in"}>
                    <stop stopColor={mix(color, 255, 0.22)} />
                    <stop offset="1" stopColor={mix(color, 0, 0.32)} />
                </radialGradient>
            </defs>
            {[-1, 1].map((side) => (
                <path key={side} transform={`translate(${CX + side * 19} 66) rotate(${-side * 24})`} d="M-9.5 0H9.5V30L0 23L-9.5 30Z" fill={fill("tail")} />
            ))}
            <path d={hexagon(CX, CY + 2.2, R)} fill={mix(color, 0, 0.38)} />
            <path d={hexagon(CX, CY, R)} fill={fill("rim")} />
            <path d={hexagon(CX, CY, R * 0.95)} fill={fill("bevel")} />
            <path d={hexagon(CX, CY, R * 0.84)} fill={fill("edge")} />
            <path d={hexagon(CX, CY, R * 0.8)} fill={fill("in")} />
            {STARS.map(([x, y, k]) => (
                <polygon key={`${x}${y}`} points={star(CX + x * R, CY + y * R, R * k)} fill="#FFD24D" />
            ))}
            <path d="M14.8 22.3L27.6 14.9" stroke="#fff" strokeOpacity={0.7} strokeWidth={1.8} strokeLinecap="round" />
            <image href={art} x={18.5} y={20.1} width={47} height={47} />
        </svg>
    );
}
