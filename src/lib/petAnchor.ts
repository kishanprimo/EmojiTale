import type { PetAnchor } from "./petsApi";

/**
 * Measures where a hat and glasses should sit on a pet drawing, the same way the
 * app's bundled art was measured. The app draws each pose in a square box,
 * bottom-centred, so positions are fractions of that square.
 *
 * Rule: within the top 12–30% of the drawing, the widest opaque row is the head;
 * the top of the head is the first row at least 35% as wide as that; eyes sit
 * half a head (≈0.8 × head width) below it.
 */
export async function measureAnchor(src: string): Promise<PetAnchor | null> {
    const img = await loadImage(src);
    const s = Math.max(img.naturalWidth, img.naturalHeight);
    if (!s) return null;
    const canvas = document.createElement("canvas");
    canvas.width = s;
    canvas.height = s;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return null;
    ctx.drawImage(img, (s - img.naturalWidth) / 2, s - img.naturalHeight);
    const { data } = ctx.getImageData(0, 0, s, s);
    const on = (x: number, y: number) => data[(y * s + x) * 4 + 3] > 40;

    let y0 = -1;
    let y1 = -1;
    for (let y = 0; y < s; y++) {
        let any = false;
        for (let x = 0; x < s; x += 2) if (on(x, y)) { any = true; break; }
        if (any) { if (y0 < 0) y0 = y; y1 = y; }
    }
    if (y0 < 0) return null;
    const bh = y1 - y0;

    let best: { x0: number; x1: number } | null = null;
    for (let f = 0.12; f <= 0.301; f += 0.02) {
        const y = Math.floor(y0 + bh * f);
        let start = -1;
        for (let x = 0; x < s; x++) {
            const o = on(x, y);
            if (o && start < 0) start = x;
            if ((!o || x === s - 1) && start >= 0) {
                if (!best || x - start > best.x1 - best.x0) best = { x0: start, x1: x };
                start = -1;
            }
        }
    }
    if (!best) return null;
    const hw = best.x1 - best.x0;
    let top = y0;
    for (let y = y0; y < y1; y++) {
        let n = 0;
        for (let x = best.x0; x < best.x1; x++) if (on(x, y)) n++;
        if (n >= 0.35 * hw) { top = y; break; }
    }
    const r = (v: number) => Math.round(v * 1000) / 1000;
    const x = r((best.x0 + best.x1) / 2 / s);
    // A starting point; the sliders and the live preview finish the fit.
    return {
        x,
        eyes: r((top + 0.4 * hw) / s),
        span: r(Math.min((hw / s) * 0.34, 0.32)),
        hx: x,
        top: r((top + 0.14 * hw) / s),
        hat: r(Math.min((hw / s) * 0.52, 0.44)),
        tilt: 0,
    };
}

function loadImage(src: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = src;
    });
}
