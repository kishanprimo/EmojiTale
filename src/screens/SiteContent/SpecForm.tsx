"use client";

import { useRef, useState } from "react";
import toast from "react-hot-toast";
import { ArrowDown, ArrowUp, ChevronDown, ImageUp, Plus, Trash2 } from "lucide-react";
import { apiError } from "@/lib/costsApi";
import { siteContentApi } from "@/lib/siteContentApi";
import type { SiteField, SiteValue } from "@/types/siteContent";

/* Renders an admin form from a website section's field list (see types/siteContent.ts). */

/** Starting value for a new list item / missing field. */
export function emptyValue(field: SiteField): unknown {
    switch (field.type) {
        case "number":
            return 0;
        case "boolean":
            return false;
        case "color":
            return "#7C4DBE";
        case "group":
            return Object.fromEntries(field.fields.map((f) => [f.name, emptyValue(f)]));
        case "list":
            return [];
        default:
            return "";
    }
}

const newItem = (field: Extract<SiteField, { type: "list" }>) =>
    field.of ? "" : Object.fromEntries((field.fields ?? []).map((f) => [f.name, emptyValue(f)]));

/** A short title for a collapsed list item: its first non-empty text field. */
function summaryOf(item: unknown, field: Extract<SiteField, { type: "list" }>): string {
    if (typeof item === "string") return item;
    const obj = (item ?? {}) as SiteValue;
    for (const f of field.fields ?? []) {
        const v = obj[f.name];
        if ((f.type === "text" || f.type === "textarea") && typeof v === "string" && v.trim()) return v;
        if (f.type === "list" && Array.isArray(v)) {
            const first = v.find((p) => p && typeof p === "object" && typeof (p as SiteValue).text === "string") as SiteValue | undefined;
            if (first) return String(first.text);
        }
    }
    return "";
}

export function SpecFields({ fields, value, onChange }: { fields: SiteField[]; value: SiteValue; onChange: (v: SiteValue) => void }) {
    const set = (name: string, v: unknown) => onChange({ ...value, [name]: v });
    return (
        <div className="space-y-4">
            {fields.map((f) => (
                <FieldRow key={f.name} field={f} value={value[f.name]} parent={value} onChange={(v) => set(f.name, v)} onParentChange={onChange} />
            ))}
        </div>
    );
}

function Label({ field }: { field: SiteField }) {
    return (
        <>
            <span className="et-label">{field.label}</span>
            {field.help ? <span className="et-help -mt-1 mb-1.5 block">{field.help}</span> : null}
        </>
    );
}

function FieldRow({
    field,
    value,
    parent,
    onChange,
    onParentChange,
}: {
    field: SiteField;
    value: unknown;
    parent: SiteValue;
    onChange: (v: unknown) => void;
    onParentChange: (v: SiteValue) => void;
}) {
    switch (field.type) {
        case "text":
        case "url":
            return (
                <label className="block">
                    <Label field={field} />
                    <input className="et-input" value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} />
                </label>
            );
        case "textarea":
            return (
                <label className="block">
                    <Label field={field} />
                    <textarea className="et-textarea min-h-[84px]" value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} />
                </label>
            );
        case "number":
            return (
                <label className="block max-w-[220px]">
                    <Label field={field} />
                    <input
                        type="number"
                        className="et-input"
                        value={Number.isFinite(Number(value)) ? Number(value) : ""}
                        onChange={(e) => onChange(e.target.value === "" ? 0 : Number(e.target.value))}
                    />
                </label>
            );
        case "boolean":
            return (
                <label className="flex items-center gap-2 text-[14px] font-medium text-[#221A30]">
                    <input type="checkbox" className="h-4 w-4 accent-[#7C4DBE]" checked={Boolean(value)} onChange={(e) => onChange(e.target.checked)} />
                    {field.label}
                    {field.help ? <span className="et-help ml-1">{field.help}</span> : null}
                </label>
            );
        case "color":
            return (
                <label className="block max-w-[260px]">
                    <Label field={field} />
                    <span className="flex items-center gap-2">
                        <input type="color" className="h-10 w-12 cursor-pointer rounded-lg border border-[#E7E1F0] bg-white p-1" value={String(value || "#000000").slice(0, 7)} onChange={(e) => onChange(e.target.value)} />
                        <input className="et-input" value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} />
                    </span>
                </label>
            );
        case "image":
            return <ImageField field={field} value={String(value ?? "")} parent={parent} onParentChange={onParentChange} />;
        case "group":
            return (
                <fieldset className="et-well p-4">
                    <legend className="px-1 text-[13px] font-semibold text-[#552F92]">{field.label}</legend>
                    {field.help ? <p className="et-help mb-3">{field.help}</p> : null}
                    <SpecFields fields={field.fields} value={(value ?? {}) as SiteValue} onChange={onChange} />
                </fieldset>
            );
        case "list":
            return <ListField field={field} value={Array.isArray(value) ? value : []} onChange={onChange} />;
    }
}

function ImageField({
    field,
    value,
    parent,
    onParentChange,
}: {
    field: Extract<SiteField, { type: "image" }>;
    value: string;
    parent: SiteValue;
    onParentChange: (v: SiteValue) => void;
}) {
    const input = useRef<HTMLInputElement>(null);
    const [busy, setBusy] = useState(false);

    const upload = async (file: File) => {
        setBusy(true);
        try {
            const url = await siteContentApi.upload(file);
            const next: SiteValue = { ...parent, [field.name]: url };
            // Fill the sibling width/height fields from the picture itself.
            if (field.widthField || field.heightField) {
                const size = await new Promise<{ w: number; h: number } | null>((resolve) => {
                    const img = new window.Image();
                    img.onload = () => resolve({ w: img.naturalWidth, h: img.naturalHeight });
                    img.onerror = () => resolve(null);
                    img.src = URL.createObjectURL(file);
                });
                if (size) {
                    if (field.widthField) next[field.widthField] = size.w;
                    if (field.heightField) next[field.heightField] = size.h;
                }
            }
            onParentChange(next);
            toast.success("Image uploaded");
        } catch (e) {
            toast.error(apiError(e, "Upload failed"));
        } finally {
            setBusy(false);
        }
    };

    // Site-relative images (/Home/…) live on the website, not here.
    const preview = value.startsWith("/") ? `${process.env.NEXT_PUBLIC_WEBSITE_URL || "https://emotales.com"}${value}` : value;

    return (
        <div>
            <Label field={field} />
            <div className="flex flex-wrap items-start gap-3">
                <div className="flex h-24 w-32 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#E7E1F0] bg-[#FAF8FC]">
                    {value ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={preview} alt="" className="max-h-full max-w-full object-contain" />
                    ) : (
                        <span className="text-[12px] text-[#A39DB3]">No image</span>
                    )}
                </div>
                <div className="min-w-[220px] flex-1 space-y-2">
                    <input className="et-input" value={value} placeholder="https://… or /path on the website" onChange={(e) => onParentChange({ ...parent, [field.name]: e.target.value })} />
                    <input ref={input} type="file" accept="image/*" hidden onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
                    <button type="button" className="et-btn et-btn-soft et-btn-sm" disabled={busy} onClick={() => input.current?.click()}>
                        <ImageUp className="h-3.5 w-3.5" /> {busy ? "Uploading…" : "Upload new image"}
                    </button>
                </div>
            </div>
        </div>
    );
}

function ListField({ field, value, onChange }: { field: Extract<SiteField, { type: "list" }>; value: unknown[]; onChange: (v: unknown[]) => void }) {
    const [open, setOpen] = useState<number | null>(null);
    const moveItem = (from: number, to: number) => {
        const next = [...value];
        const [it] = next.splice(from, 1);
        next.splice(to, 0, it);
        onChange(next);
        setOpen(to);
    };
    const full = field.max !== undefined && value.length >= field.max;

    return (
        <div>
            <Label field={field} />
            <div className="space-y-2">
                {value.map((item, i) => {
                    const icons = (
                        <div className="flex shrink-0 items-center gap-1">
                            <button type="button" className="et-icon-btn" aria-label={`Move ${field.itemLabel} up`} disabled={i === 0} onClick={() => moveItem(i, i - 1)}>
                                <ArrowUp className="h-4 w-4" />
                            </button>
                            <button type="button" className="et-icon-btn" aria-label={`Move ${field.itemLabel} down`} disabled={i === value.length - 1} onClick={() => moveItem(i, i + 1)}>
                                <ArrowDown className="h-4 w-4" />
                            </button>
                            <button
                                type="button"
                                className="et-icon-btn danger"
                                aria-label={`Delete ${field.itemLabel}`}
                                onClick={() => {
                                    onChange(value.filter((_, k) => k !== i));
                                    setOpen(null);
                                }}
                            >
                                <Trash2 className="h-4 w-4" />
                            </button>
                        </div>
                    );
                    if (field.of) {
                        return (
                            <div key={i} className="flex items-start gap-2">
                                {field.of === "textarea" ? (
                                    <textarea className="et-textarea min-h-[52px]" value={String(item ?? "")} onChange={(e) => onChange(value.map((x, k) => (k === i ? e.target.value : x)))} />
                                ) : (
                                    <input className="et-input" value={String(item ?? "")} onChange={(e) => onChange(value.map((x, k) => (k === i ? e.target.value : x)))} />
                                )}
                                {icons}
                            </div>
                        );
                    }
                    const isOpen = open === i;
                    const summary = summaryOf(item, field);
                    return (
                        <div key={i} className="rounded-[12px] border border-[#EFEBF4] bg-white">
                            <div className="flex items-center gap-2 px-3 py-2">
                                <button type="button" className="flex min-w-0 flex-1 items-center gap-2 text-left" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : i)}>
                                    <ChevronDown className={`h-4 w-4 shrink-0 text-[#6C6580] transition-transform ${isOpen ? "" : "-rotate-90"}`} />
                                    <span className="shrink-0 text-[13px] font-semibold text-[#A39DB3]">
                                        {field.itemLabel} {i + 1}
                                    </span>
                                    <span className="truncate text-[14px] text-[#221A30]">{summary}</span>
                                </button>
                                {icons}
                            </div>
                            {isOpen ? (
                                <div className="border-t border-[#F2EFF6] p-4">
                                    <SpecFields fields={field.fields ?? []} value={(item ?? {}) as SiteValue} onChange={(v) => onChange(value.map((x, k) => (k === i ? v : x)))} />
                                </div>
                            ) : null}
                        </div>
                    );
                })}
                <button
                    type="button"
                    className="et-btn et-btn-soft et-btn-sm"
                    disabled={full}
                    onClick={() => {
                        onChange([...value, newItem(field)]);
                        setOpen(value.length);
                    }}
                >
                    <Plus className="h-3.5 w-3.5" /> Add {field.itemLabel.toLowerCase()}
                </button>
            </div>
        </div>
    );
}
