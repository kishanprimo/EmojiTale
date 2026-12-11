"use client";

import { ArrowDown, ArrowUp, Plus, Trash2, X } from "lucide-react";
import type { ReactNode } from "react";
import {
    BLOCK_LABELS,
    type LegalBlock,
    type LegalBlockType,
    type LegalListItem,
} from "@/types/legal";

/* Small building blocks for the legal page editor. */

export function MoveButtons({
    index,
    count,
    onMove,
    onRemove,
    noun,
}: {
    index: number;
    count: number;
    onMove: (to: number) => void;
    onRemove: () => void;
    noun: string;
}) {
    return (
        <div className="flex shrink-0 items-center gap-1">
            <button type="button" className="et-icon-btn" aria-label={`Move ${noun} up`} disabled={index === 0} onClick={() => onMove(index - 1)}>
                <ArrowUp className="h-4 w-4" />
            </button>
            <button type="button" className="et-icon-btn" aria-label={`Move ${noun} down`} disabled={index === count - 1} onClick={() => onMove(index + 1)}>
                <ArrowDown className="h-4 w-4" />
            </button>
            <button type="button" className="et-icon-btn danger" aria-label={`Delete ${noun}`} onClick={onRemove}>
                <Trash2 className="h-4 w-4" />
            </button>
        </div>
    );
}

export const move = <T,>(list: T[], from: number, to: number): T[] => {
    const next = [...list];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    return next;
};

export const replaceAt = <T,>(list: T[], index: number, value: T): T[] =>
    list.map((item, i) => (i === index ? value : item));

export const removeAt = <T,>(list: T[], index: number): T[] => list.filter((_, i) => i !== index);

/** A list of short texts, one row each (summary points, tags). */
export function TextListEditor({
    items,
    onChange,
    addLabel,
    multiline,
    placeholder,
}: {
    items: string[];
    onChange: (items: string[]) => void;
    addLabel: string;
    multiline?: boolean;
    placeholder?: string;
}) {
    return (
        <div className="space-y-2">
            {items.map((item, i) => (
                <div key={i} className="flex items-start gap-2">
                    {multiline ? (
                        <textarea
                            className="et-textarea min-h-[64px]"
                            value={item}
                            placeholder={placeholder}
                            onChange={(e) => onChange(replaceAt(items, i, e.target.value))}
                        />
                    ) : (
                        <input
                            className="et-input"
                            value={item}
                            placeholder={placeholder}
                            onChange={(e) => onChange(replaceAt(items, i, e.target.value))}
                        />
                    )}
                    <MoveButtons index={i} count={items.length} noun="item" onMove={(to) => onChange(move(items, i, to))} onRemove={() => onChange(removeAt(items, i))} />
                </div>
            ))}
            <button type="button" className="et-btn et-btn-soft et-btn-sm" onClick={() => onChange([...items, ""])}>
                <Plus className="h-3.5 w-3.5" /> {addLabel}
            </button>
        </div>
    );
}

function Field({ label, help, children }: { label: string; help?: string; children: ReactNode }) {
    return (
        <label className="block">
            <span className="et-label">{label}</span>
            {children}
            {help ? <span className="et-help mt-1 block">{help}</span> : null}
        </label>
    );
}

export const emptyBlock = (type: LegalBlockType): LegalBlock => {
    switch (type) {
        case "paragraph":
            return { type, text: "" };
        case "subheading":
            return { type, text: "" };
        case "list":
            return { type, items: [""] };
        case "table":
            return { type, headers: ["", ""], rows: [["", ""]] };
        case "callout":
            return { type, title: "", text: "" };
        case "badges":
            return { type, items: [""] };
    }
};

/** Fields for one block of text, by type. */
export function BlockFields({ block, onChange }: { block: LegalBlock; onChange: (b: LegalBlock) => void }) {
    switch (block.type) {
        case "paragraph":
            return (
                <div className="space-y-3">
                    <textarea
                        className="et-textarea min-h-[110px]"
                        value={block.text}
                        onChange={(e) => onChange({ ...block, text: e.target.value })}
                    />
                    {block.link ? (
                        <div className="et-well grid gap-3 p-3 md:grid-cols-[1fr_1.4fr_auto] md:items-end">
                            <Field label="Link text">
                                <input className="et-input" value={block.link.label} onChange={(e) => onChange({ ...block, link: { ...block.link!, label: e.target.value } })} />
                            </Field>
                            <Field label="Link address" help="https://…, mailto:… or a site path like /contact">
                                <input className="et-input" value={block.link.href} onChange={(e) => onChange({ ...block, link: { ...block.link!, href: e.target.value } })} />
                            </Field>
                            <button type="button" className="et-icon-btn danger mb-1" aria-label="Remove link" onClick={() => onChange({ type: "paragraph", text: block.text })}>
                                <X className="h-4 w-4" />
                            </button>
                        </div>
                    ) : (
                        <button type="button" className="et-btn et-btn-soft et-btn-sm" onClick={() => onChange({ ...block, link: { label: "", href: "" } })}>
                            <Plus className="h-3.5 w-3.5" /> Add a link after this paragraph
                        </button>
                    )}
                </div>
            );
        case "subheading":
            return <input className="et-input" value={block.text} onChange={(e) => onChange({ ...block, text: e.target.value })} />;
        case "callout":
            return (
                <div className="grid gap-3">
                    <Field label="Title">
                        <input className="et-input" value={block.title} onChange={(e) => onChange({ ...block, title: e.target.value })} />
                    </Field>
                    <Field label="Text">
                        <textarea className="et-textarea min-h-[80px]" value={block.text} onChange={(e) => onChange({ ...block, text: e.target.value })} />
                    </Field>
                </div>
            );
        case "badges":
            return <TextListEditor items={block.items} onChange={(items) => onChange({ ...block, items })} addLabel="Add tag" />;
        case "list":
            return <ListItemsEditor items={block.items} onChange={(items) => onChange({ ...block, items })} />;
        case "table":
            return <TableEditor headers={block.headers} rows={block.rows} onChange={(headers, rows) => onChange({ ...block, headers, rows })} />;
    }
}

/** Bullet points; each can start with a bold label ("Email: …"). */
function ListItemsEditor({
    items,
    onChange,
}: {
    items: (string | LegalListItem)[];
    onChange: (items: (string | LegalListItem)[]) => void;
}) {
    const set = (i: number, label: string, text: string) =>
        onChange(replaceAt(items, i, label.trim() ? { label, text } : text));
    return (
        <div className="space-y-2">
            {items.map((item, i) => {
                const label = typeof item === "string" ? "" : item.label;
                const text = typeof item === "string" ? item : item.text;
                return (
                    <div key={i} className="flex items-start gap-2">
                        <span aria-hidden="true" className="mt-3 h-1.5 w-1.5 shrink-0 rounded-full bg-[#7C4DBE]" />
                        <div className="grid flex-1 gap-2 md:grid-cols-[minmax(140px,200px)_1fr]">
                            <input className="et-input" placeholder="Bold start (optional)" value={label} onChange={(e) => set(i, e.target.value, text)} />
                            <textarea className="et-textarea min-h-[44px]" placeholder="Point text" value={text} onChange={(e) => set(i, label, e.target.value)} />
                        </div>
                        <MoveButtons index={i} count={items.length} noun="point" onMove={(to) => onChange(move(items, i, to))} onRemove={() => onChange(removeAt(items, i))} />
                    </div>
                );
            })}
            <button type="button" className="et-btn et-btn-soft et-btn-sm" onClick={() => onChange([...items, ""])}>
                <Plus className="h-3.5 w-3.5" /> Add point
            </button>
        </div>
    );
}

function TableEditor({
    headers,
    rows,
    onChange,
}: {
    headers: string[];
    rows: string[][];
    onChange: (headers: string[], rows: string[][]) => void;
}) {
    const cols = headers.length;
    const addColumn = () => onChange([...headers, ""], rows.map((r) => [...r, ""]));
    const removeColumn = (c: number) => onChange(removeAt(headers, c), rows.map((r) => removeAt(r, c)));
    return (
        <div className="space-y-2 overflow-x-auto">
            <table className="w-full border-separate border-spacing-1">
                <thead>
                    <tr>
                        {headers.map((h, c) => (
                            <th key={c} className="min-w-[150px] text-left">
                                <div className="flex items-center gap-1">
                                    <input
                                        className="et-input font-semibold"
                                        placeholder={`Column ${c + 1} heading`}
                                        value={h}
                                        onChange={(e) => onChange(replaceAt(headers, c, e.target.value), rows)}
                                    />
                                    {cols > 1 ? (
                                        <button type="button" className="et-icon-btn danger" aria-label={`Delete column ${c + 1}`} onClick={() => removeColumn(c)}>
                                            <X className="h-4 w-4" />
                                        </button>
                                    ) : null}
                                </div>
                            </th>
                        ))}
                        <th className="w-10" />
                    </tr>
                </thead>
                <tbody>
                    {rows.map((row, r) => (
                        <tr key={r}>
                            {Array.from({ length: cols }, (_, c) => (
                                <td key={c}>
                                    <textarea
                                        className="et-textarea min-h-[44px]"
                                        value={row[c] ?? ""}
                                        onChange={(e) => {
                                            const nextRow = Array.from({ length: cols }, (_, k) => (k === c ? e.target.value : row[k] ?? ""));
                                            onChange(headers, replaceAt(rows, r, nextRow));
                                        }}
                                    />
                                </td>
                            ))}
                            <td className="align-top">
                                <button type="button" className="et-icon-btn danger" aria-label={`Delete row ${r + 1}`} disabled={rows.length === 1} onClick={() => onChange(headers, removeAt(rows, r))}>
                                    <Trash2 className="h-4 w-4" />
                                </button>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
            <div className="flex gap-2">
                <button type="button" className="et-btn et-btn-soft et-btn-sm" onClick={() => onChange(headers, [...rows, Array(cols).fill("")])}>
                    <Plus className="h-3.5 w-3.5" /> Add row
                </button>
                {cols < 8 ? (
                    <button type="button" className="et-btn et-btn-soft et-btn-sm" onClick={addColumn}>
                        <Plus className="h-3.5 w-3.5" /> Add column
                    </button>
                ) : null}
            </div>
        </div>
    );
}

export function AddBlockMenu({ onAdd }: { onAdd: (type: LegalBlockType) => void }) {
    return (
        <div className="flex flex-wrap items-center gap-2">
            <span className="text-[13px] font-medium text-[#6C6580]">Add:</span>
            {(Object.keys(BLOCK_LABELS) as LegalBlockType[]).map((type) => (
                <button key={type} type="button" className="et-btn et-btn-secondary et-btn-sm" onClick={() => onAdd(type)}>
                    <Plus className="h-3.5 w-3.5" /> {BLOCK_LABELS[type]}
                </button>
            ))}
        </div>
    );
}
