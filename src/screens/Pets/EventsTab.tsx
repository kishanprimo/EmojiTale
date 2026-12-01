"use client";

import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Plus, Trash2 } from "lucide-react";
import Button from "@/components/common/Button";
import { apiError, EVENT_PALETTES, PetEvent, petsApi } from "@/lib/petsApi";

const STATUS_STYLE: Record<PetEvent["status"], string> = {
    live: "bg-emerald-50 text-emerald-700",
    upcoming: "bg-sky-50 text-sky-700",
    ended: "bg-gray-100 text-gray-500",
    off: "bg-gray-100 text-gray-400",
};

const toInput = (iso: string) => iso.slice(0, 16);

export default function EventsTab() {
    const [rows, setRows] = useState<PetEvent[] | null>(null);
    const [draft, setDraft] = useState({ name: "", starts_at: "", ends_at: "", palette: "" });
    const [saving, setSaving] = useState(false);

    const load = () => petsApi.listEvents().then(setRows).catch((e) => toast.error(apiError(e)));
    useEffect(() => {
        load();
    }, []);

    const create = async () => {
        if (!draft.name || !draft.starts_at || !draft.ends_at) return toast.error("Name, start and end are required");
        setSaving(true);
        try {
            await petsApi.saveEvent(null, {
                name: draft.name,
                starts_at: new Date(draft.starts_at).toISOString(),
                ends_at: new Date(draft.ends_at).toISOString(),
                palette: draft.palette || null,
            });
            toast.success("Event added");
            setDraft({ name: "", starts_at: "", ends_at: "", palette: "" });
            load();
        } catch (e) {
            toast.error(apiError(e));
        } finally {
            setSaving(false);
        }
    };

    const toggle = async (ev: PetEvent) => {
        try {
            await petsApi.saveEvent(ev.event_id, { is_active: !ev.is_active });
            load();
        } catch (e) {
            toast.error(apiError(e));
        }
    };

    const remove = async (ev: PetEvent) => {
        if (!confirm(`Delete ${ev.name}? Its accessories become always available.`)) return;
        try {
            await petsApi.deleteEvent(ev.event_id);
            load();
        } catch (e) {
            toast.error(apiError(e));
        }
    };

    return (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_360px]">
            <div className="space-y-3">
                <p className="text-sm text-gray-500">While an event is live its accessories drop first from daily surprises and the pet&apos;s world uses the event colours.</p>
                {!rows ? (
                    <div className="h-24 animate-pulse rounded-2xl bg-gray-100" />
                ) : rows.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-gray-200 p-8 text-center text-sm text-gray-500">No events yet. Add Diwali, Halloween or a themed week.</div>
                ) : (
                    rows.map((ev) => (
                        <div key={ev.event_id} className="flex items-center justify-between rounded-2xl border border-gray-100 bg-white p-4 shadow-sm">
                            <div>
                                <div className="flex items-center gap-2">
                                    <p className="font-bold text-gray-900">{ev.name}</p>
                                    <span className={`rounded-full px-2 py-0.5 text-xs font-semibold capitalize ${STATUS_STYLE[ev.status]}`}>{ev.status}</span>
                                </div>
                                <p className="text-xs text-gray-500">
                                    {new Date(ev.starts_at).toLocaleString()} → {new Date(ev.ends_at).toLocaleString()} · {EVENT_PALETTES.find((p) => p.value === (ev.palette ?? ""))?.label ?? ev.palette}
                                </p>
                            </div>
                            <div className="flex items-center gap-2">
                                <button onClick={() => toggle(ev)} className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50">
                                    {ev.is_active ? "Turn off" : "Turn on"}
                                </button>
                                <button onClick={() => remove(ev)} className="rounded-lg p-2 text-red-500 hover:bg-red-50" aria-label="Delete">
                                    <Trash2 size={16} />
                                </button>
                            </div>
                        </div>
                    ))
                )}
            </div>
            <div className="h-fit space-y-3 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
                <h3 className="flex items-center gap-2 font-bold text-gray-900">
                    <Plus size={18} /> New event
                </h3>
                <input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="Diwali Week" className="w-full rounded-xl border border-gray-200 px-3 py-2.5" />
                <label className="block text-xs font-semibold text-gray-600">
                    Starts
                    <input type="datetime-local" value={draft.starts_at} onChange={(e) => setDraft({ ...draft, starts_at: e.target.value })} className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm" />
                </label>
                <label className="block text-xs font-semibold text-gray-600">
                    Ends
                    <input type="datetime-local" value={draft.ends_at} min={draft.starts_at ? toInput(draft.starts_at) : undefined} onChange={(e) => setDraft({ ...draft, ends_at: e.target.value })} className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm" />
                </label>
                <select value={draft.palette} onChange={(e) => setDraft({ ...draft, palette: e.target.value })} className="w-full rounded-xl border border-gray-200 px-3 py-2.5">
                    {EVENT_PALETTES.map((p) => (
                        <option key={p.value} value={p.value}>
                            {p.label}
                        </option>
                    ))}
                </select>
                <Button onClick={create} loading={saving}>
                    Add event
                </Button>
            </div>
        </div>
    );
}
