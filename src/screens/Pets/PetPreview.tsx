"use client";

import type { PetAnchor, PetFit, PetSlot } from "@/lib/petsApi";

export interface PreviewItem {
    src: string;
    slot: PetSlot;
    fit?: PetFit;
}

/**
 * A pose with items on it, positioned with exactly the app's formula: the pose
 * fills a square box (contain, bottom-centred) and the anchor is a fraction of
 * that box. Placement is relative to each item's own height.
 */
export default function PetPreview({
    src,
    anchor,
    items = [],
    horns,
    size = 180,
}: {
    src: string | null;
    anchor?: PetAnchor | null;
    items?: PreviewItem[];
    /** Horn cut-out drawn over headwear. */
    horns?: string | null;
    size?: number;
}) {
    const hasHat = items.some((i) => i.slot === "head");
    return (
        <div className="relative rounded-2xl bg-[radial-gradient(circle_at_50%_70%,#EFE7FF,#FBF8FF)]" style={{ width: size, height: size }}>
            {src ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={src} alt="" className="absolute inset-0 h-full w-full object-contain object-bottom" />
            ) : (
                <div className="absolute inset-0 flex items-center justify-center text-xs text-gray-400">No image</div>
            )}
            {src && items.map((item) => <Worn key={`${item.slot}-${item.src}`} item={item} anchor={anchor} size={size} />)}
            {src && anchor && hasHat && horns && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={horns} alt="" className="absolute inset-0 h-full w-full object-contain" />
            )}
        </div>
    );
}

function Worn({ item, anchor, size }: { item: PreviewItem; anchor?: PetAnchor | null; size: number }) {
    const scale = item.fit?.scale ?? 1;
    const dy = item.fit?.dy ?? 0;
    if (item.slot === "toy") {
        const w = size * 0.34 * scale;
        return (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={item.src} alt="" className="absolute max-w-none" style={{ left: -w * 0.55, bottom: size * 0.03, width: w }} />
        );
    }
    if (!anchor) return null;
    const eyewear = item.slot === "eyes";
    const side = !eyewear && !!item.fit?.side && anchor.sx != null;
    const w = size * (eyewear ? anchor.span * 1.6 : anchor.hat) * scale;
    const cx = size * (eyewear ? anchor.x : side ? anchor.sx! : anchor.hx);
    const y = size * (eyewear ? anchor.eyes : anchor.top);
    const shift = (dy - (eyewear ? 0.5 : 1)) * 100;
    const angle = anchor.tilt + (side ? 18 : 0);
    return (
        // eslint-disable-next-line @next/next/no-img-element
        <img
            src={item.src}
            alt=""
            className="absolute max-w-none"
            style={{
                left: cx - w / 2,
                top: y,
                width: w,
                transform: `translateY(${shift}%) rotate(${angle}deg)`,
                filter: "drop-shadow(0 3px 3px rgba(42,20,60,0.25))",
            }}
        />
    );
}
