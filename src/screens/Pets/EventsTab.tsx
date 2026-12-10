"use client";

import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { CalendarDays, Plus, Trash2 } from "lucide-react";
import Button from "@/components/common/Button";
import { EmptyState } from "@/components/ui/kit";
import { apiError, EVENT_PALETTES, PetEvent, petsApi } from "@/lib/petsApi";

const STATUS_STYLE: Record<PetEvent["status"], string> = {
    live: "bg-emerald-50 text-emerald-700",
    upcoming: "bg-sky-50 text-sky-700",
    ended: "bg-[#F3F1F7] text-[#6C6580]",
    off: "bg-[#F3F1F7] text-[#8A8399]",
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
            <div>
                <div className="mb-4">
                    <h2 className="et-section-title">Events</h2>
                    <p className="et-section-sub max-w-[64ch]">While an event is live its accessories drop first from daily surprises and the pet&apos;s world uses the event colours.</p>
                </div>
                {!rows ? (
                    <div className="h-24 animate-pulse rounded-[20px] bg-[#EFEBF5]" />
                ) : rows.length === 0 ? (
                    <div className="et-panel">
                        <EmptyState icon={<CalendarDays size={24} />} title="No events yet" body="Add Diwali, Halloween or a themed week with the form on the right." />
                    </div>
                ) : (
                    <div className="et-panel divide-y divide-[#F2EFF6] overflow-hidden">
                        {rows.map((ev) => (
                            <div key={ev.event_id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                                <div className="min-w-0">
                                    <div className="flex items-center gap-2">
                                        <p className="font-[family-name:var(--font-display)] text-[15px] font-semibold text-[#221A30]">{ev.name}</p>
                                        <span className={`et-chip capitalize ${STATUS_STYLE[ev.status]}`}>{ev.status}</span>
                                    </div>
                                    <p className="mt-1 text-[13px] text-[#6C6580]">
                                        {new Date(ev.starts_at).toLocaleString()} to {new Date(ev.ends_at).toLocaleString()} · {EVENT_PALETTES.find((p) => p.value === (ev.palette ?? ""))?.label ?? ev.palette}
                                    </p>
                                </div>
                                <div className="flex items-center gap-1.5">
                                    <button onClick={() => toggle(ev)} className="et-btn et-btn-secondary et-btn-sm">
                                        {ev.is_active ? "Turn off" : "Turn on"}
                                    </button>
                                    <button onClick={() => remove(ev)} className="et-icon-btn danger" aria-label={`Delete ${ev.name}`}>
                                        <Trash2 size={16} />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
            <section className="et-panel h-fit">
                <div className="et-panel-head">
                    <h3 className="et-section-title flex items-center gap-2">
                        <Plus size={18} className="text-[#6A3DB0]" /> New event
                    </h3>
                </div>
                <div className="et-panel-body space-y-4">
                    <label className="block">
                        <span className="et-label">Name</span>
                        <input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="Diwali Week" className="et-input" />
                    </label>
                    <label className="block">
                        <span className="et-label">Starts</span>
                        <input type="datetime-local" value={draft.starts_at} onChange={(e) => setDraft({ ...draft, starts_at: e.target.value })} className="et-input" />
                    </label>
                    <label className="block">
                        <span className="et-label">Ends</span>
                        <input type="datetime-local" value={draft.ends_at} min={draft.starts_at ? toInput(draft.starts_at) : undefined} onChange={(e) => setDraft({ ...draft, ends_at: e.target.value })} className="et-input" />
                    </label>
                    <label className="block">
                        <span className="et-label">Colours</span>
                        <select value={draft.palette} onChange={(e) => setDraft({ ...draft, palette: e.target.value })} className="et-select">
                            {EVENT_PALETTES.map((p) => (
                                <option key={p.value} value={p.value}>
                                    {p.label}
                                </option>
                            ))}
                        </select>
                    </label>
                </div>
                <div className="et-panel-foot">
                    <Button onClick={create} loading={saving} className="!w-auto px-6">
                        Add event
                    </Button>
                </div>
            </section>
        </div>
    );
}
