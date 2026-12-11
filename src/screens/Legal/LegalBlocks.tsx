"use client";

import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";

/* Small helpers for the legal page editor's top fields. */

const move = <T,>(list: T[], from: number, to: number): T[] => {
    const next = [...list];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    return next;
};

const replaceAt = <T,>(list: T[], index: number, value: T): T[] => list.map((item, i) => (i === index ? value : item));

const removeAt = <T,>(list: T[], index: number): T[] => list.filter((_, i) => i !== index);

/** A list of short texts, one row each (the summary points), with move/delete. */
export function TextListEditor({
    items,
    onChange,
    addLabel,
}: {
    items: string[];
    onChange: (items: string[]) => void;
    addLabel: string;
}) {
    return (
        <div className="space-y-2">
            {items.map((item, i) => (
                <div key={i} className="flex items-start gap-2">
                    <textarea className="et-textarea min-h-[52px]" value={item} onChange={(e) => onChange(replaceAt(items, i, e.target.value))} />
                    <div className="flex shrink-0 items-center gap-1">
                        <button type="button" className="et-icon-btn" aria-label="Move point up" disabled={i === 0} onClick={() => onChange(move(items, i, i - 1))}>
                            <ArrowUp className="h-4 w-4" />
                        </button>
                        <button type="button" className="et-icon-btn" aria-label="Move point down" disabled={i === items.length - 1} onClick={() => onChange(move(items, i, i + 1))}>
                            <ArrowDown className="h-4 w-4" />
                        </button>
                        <button type="button" className="et-icon-btn danger" aria-label="Delete point" onClick={() => onChange(removeAt(items, i))}>
                            <Trash2 className="h-4 w-4" />
                        </button>
                    </div>
                </div>
            ))}
            <button type="button" className="et-btn et-btn-soft et-btn-sm" onClick={() => onChange([...items, ""])}>
                <Plus className="h-3.5 w-3.5" /> {addLabel}
            </button>
        </div>
    );
}
