"use client";

import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Plus, Pencil, Trash2, Upload, X } from "lucide-react";
import TogglableSwitch from "@/components/common/TogglableSwitch";
import Button from "@/components/common/Button";
import { accessorySrc, apiError, PetAccessory, PetEvent, PetSlot, petsApi, PetSpecies, poseSrc, RARITY_STYLE, Rarity } from "@/lib/petsApi";
import { BUILTIN_ANCHORS, HORNED } from "@/lib/petBuiltinAnchors";
import PetPreview from "./PetPreview";

type Draft = { id: number | null; key: string; name: string; slot: PetSlot; scale: number; dy: number; side: boolean; rarity: Rarity; event_id: string; file: File | null; preview: string | null; builtin: boolean };

const empty: Draft = { id: null, key: "", name: "", slot: "head", scale: 1, dy: 0.1, side: false, rarity: "common", event_id: "", file: null, preview: null, builtin: false };

export default function AccessoriesTab() {
    const [rows, setRows] = useState<PetAccessory[] | null>(null);
    const [events, setEvents] = useState<PetEvent[]>([]);
    const [species, setSpecies] = useState<PetSpecies[]>([]);
    const [draft, setDraft] = useState<Draft | null>(null);
    const [saving, setSaving] = useState(false);

    const load = () => petsApi.listAccessories().then(setRows).catch((e) => toast.error(apiError(e)));
    useEffect(() => {
        load();
        petsApi.listEvents().then(setEvents).catch(() => {});
        petsApi.listSpecies().then(setSpecies).catch(() => {});
    }, []);

    const edit = (a: PetAccessory) =>
        setDraft({ id: a.accessory_id, key: a.key, name: a.name, slot: a.slot, scale: a.fit?.scale ?? 1, dy: a.fit?.dy ?? 0, side: !!a.fit?.side, rarity: a.rarity, event_id: a.event_id ? String(a.event_id) : "", file: null, preview: accessorySrc(a), builtin: a.is_builtin });

    const save = async () => {
        if (!draft) return;
        if (!draft.name.trim()) return toast.error("Give it a name");
        if (!draft.id && !/^[a-z][a-z0-9_]{1,38}$/.test(draft.key)) return toast.error("Key: lowercase letters, numbers or _ (e.g. diya_hat)");
        if (!draft.id && !draft.file) return toast.error("Upload the accessory image");
        const form = new FormData();
        if (!draft.id) form.append("accessory_key", draft.key);
        form.append("name", draft.name.trim());
        form.append("slot", draft.slot);
        form.append("rarity", draft.rarity);
        form.append("fit", JSON.stringify({ scale: draft.scale, dy: draft.dy, side: draft.side }));
        form.append("event_id", draft.event_id);
        if (draft.file) form.append("image", draft.file);
        setSaving(true);
        try {
            await petsApi.saveAccessory(draft.id, form);
            toast.success(draft.id ? "Accessory updated" : "Accessory added");
            setDraft(null);
            load();
        } catch (e) {
            toast.error(apiError(e));
        } finally {
            setSaving(false);
        }
    };

    const toggle = async (a: PetAccessory) => {
        try {
            await petsApi.toggleAccessory(a.accessory_id);
            load();
        } catch (e) {
            toast.error(apiError(e));
        }
    };

    const remove = async (a: PetAccessory) => {
        if (!confirm(`Delete ${a.name}?`)) return;
        try {
            await petsApi.deleteAccessory(a.accessory_id);
            toast.success("Deleted");
            load();
        } catch (e) {
            toast.error(apiError(e));
        }
    };

    return (
        <div>
            <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
                <div>
                    <h2 className="et-section-title">Accessories</h2>
                    <p className="et-section-sub max-w-[64ch]">Daily surprises give children something new from this list (event items first while their event runs).</p>
                </div>
                <button onClick={() => setDraft({ ...empty })} className="et-btn et-btn-primary">
                    <Plus size={18} /> Add accessory
                </button>
            </div>

            <div className="et-panel overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="et-table min-w-[860px]">
                        <thead>
                            <tr>
                                <th>Accessory</th>
                                <th>Rarity</th>
                                <th>Worn on</th>
                                <th>Event</th>
                                <th>Unlocked by</th>
                                <th>Wearing now</th>
                                <th>Active</th>
                                <th>
                                    <span className="sr-only">Actions</span>
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {!rows
                                ? Array.from({ length: 4 }).map((_, i) => (
                                      <tr key={i}>
                                          <td colSpan={8}>
                                              <div className="h-12 animate-pulse rounded-[12px] bg-[#EFEBF5]" />
                                          </td>
                                      </tr>
                                  ))
                                : rows.map((a) => (
                                      <tr key={a.accessory_id}>
                                          <td>
                                              <div className="flex items-center gap-3.5">
                                                  <div className="et-well flex h-11 w-11 shrink-0 items-center justify-center rounded-[8px] p-1">
                                                      {accessorySrc(a) ? (
                                                          // eslint-disable-next-line @next/next/no-img-element
                                                          <img src={accessorySrc(a)!} alt="" className="h-full w-full object-contain" />
                                                      ) : null}
                                                  </div>
                                                  <div className="min-w-0">
                                                      <p className="font-medium text-[#221A30]">{a.name}</p>
                                                      <p className="mt-0.5 text-[12.5px] text-[#8A8399]">
                                                          <span className="font-mono">{a.key}</span>
                                                          {a.is_builtin ? " · built-in" : ""}
                                                      </p>
                                                  </div>
                                              </div>
                                          </td>
                                          <td>
                                              <span className={`et-chip capitalize ${RARITY_STYLE[a.rarity]}`}>{a.rarity}</span>
                                          </td>
                                          <td className="capitalize text-[#544C66]">{a.slot}</td>
                                          <td className="text-[#544C66]">{a.event ?? "—"}</td>
                                          <td className="tabular-nums text-[#544C66]">{a.unlocked_by}</td>
                                          <td className="tabular-nums text-[#544C66]">{a.worn_by}</td>
                                          <td>
                                              <TogglableSwitch isActive={a.is_active} onToggle={() => toggle(a)} showLabel={false} />
                                          </td>
                                          <td>
                                              <div className="flex justify-end gap-1">
                                                  <button onClick={() => edit(a)} className="et-icon-btn" aria-label={`Edit ${a.name}`}>
                                                      <Pencil size={16} />
                                                  </button>
                                                  {!a.is_builtin && (
                                                      <button onClick={() => remove(a)} className="et-icon-btn danger" aria-label={`Delete ${a.name}`}>
                                                          <Trash2 size={16} />
                                                      </button>
                                                  )}
                                              </div>
                                          </td>
                                      </tr>
                                  ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {draft && (
                <div className="et-backdrop" onClick={() => setDraft(null)}>
                    <div className="et-modal flex max-h-[92vh] max-w-3xl flex-col overflow-hidden" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-between border-b border-[#EFEBF4] px-6 py-4">
                            <h3 className="et-section-title text-[18px]">{draft.id ? "Edit accessory" : "Add accessory"}</h3>
                            <button onClick={() => setDraft(null)} className="et-icon-btn" aria-label="Close">
                                <X size={20} />
                            </button>
                        </div>
                        <div className="grid flex-1 grid-cols-1 gap-6 overflow-y-auto px-6 py-5 sm:grid-cols-[1fr_272px]">
                            <div className="space-y-4">
                                <label className="block">
                                    <span className="et-label">Name</span>
                                    <input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="Name (e.g. Diya Hat)" className="et-input" />
                                </label>
                                <label className="block">
                                    <span className="et-label">Key</span>
                                    <input value={draft.key} disabled={!!draft.id} onChange={(e) => setDraft({ ...draft, key: e.target.value.toLowerCase() })} placeholder="Key (e.g. diya_hat)" className="et-input font-mono text-[14px]" />
                                </label>
                                <div className="grid grid-cols-2 gap-3">
                                    <label className="block">
                                        <span className="et-label">Rarity</span>
                                        <select value={draft.rarity} onChange={(e) => setDraft({ ...draft, rarity: e.target.value as Rarity })} className="et-select">
                                            <option value="common">Common (70%)</option>
                                            <option value="rare">Rare (25%)</option>
                                            <option value="golden">Golden (5%)</option>
                                        </select>
                                    </label>
                                    <label className="block">
                                        <span className="et-label">Worn on</span>
                                        <select value={draft.slot} onChange={(e) => setDraft({ ...draft, slot: e.target.value as PetSlot, dy: e.target.value === "head" ? 0.1 : 0 })} className="et-select">
                                            <option value="head">On the head</option>
                                            <option value="eyes">On the eyes</option>
                                            <option value="toy">Toy beside the pet</option>
                                        </select>
                                    </label>
                                </div>
                                <div className="et-well space-y-3 p-4">
                                    <label className="block text-[13px] text-[#544C66]">
                                        <span className="flex justify-between">
                                            <span className="font-medium">Size</span>
                                            <span className="tabular-nums text-[#8A8399]">{draft.scale.toFixed(2)}</span>
                                        </span>
                                        <input type="range" aria-label="Size" min={0.3} max={2} step={0.05} value={draft.scale} onChange={(e) => setDraft({ ...draft, scale: Number(e.target.value) })} className="mt-1 w-full accent-[#6A3DB0]" />
                                    </label>
                                    {draft.slot !== "toy" && (
                                        <label className="block text-[13px] text-[#544C66]">
                                            <span className="flex justify-between">
                                                <span className="font-medium">Move down / up</span>
                                                <span className="tabular-nums text-[#8A8399]">{draft.dy.toFixed(2)}</span>
                                            </span>
                                            <input type="range" aria-label="Move down or up" min={-0.5} max={0.6} step={0.01} value={draft.dy} onChange={(e) => setDraft({ ...draft, dy: Number(e.target.value) })} className="mt-1 w-full accent-[#6A3DB0]" />
                                        </label>
                                    )}
                                    {draft.slot === "head" && (
                                        <label className="flex items-center gap-2 text-[13px] text-[#544C66]">
                                            <input type="checkbox" checked={draft.side} onChange={(e) => setDraft({ ...draft, side: e.target.checked })} className="accent-[#6A3DB0]" />
                                            Small item: wear it beside the horn on horned pets
                                        </label>
                                    )}
                                </div>
                                <label className="block">
                                    <span className="et-label">When it drops</span>
                                    <select value={draft.event_id} onChange={(e) => setDraft({ ...draft, event_id: e.target.value })} className="et-select">
                                        <option value="">Always available</option>
                                        {events.map((ev) => (
                                            <option key={ev.event_id} value={ev.event_id}>
                                                Only during: {ev.name} ({ev.status})
                                            </option>
                                        ))}
                                    </select>
                                </label>
                                <label className="et-dropzone flex-row gap-3 px-4 py-3.5">
                                    {draft.preview ? (
                                        // eslint-disable-next-line @next/next/no-img-element
                                        <img src={draft.preview} alt="" className="h-12 w-12 rounded-[10px] bg-white object-contain p-1" />
                                    ) : (
                                        <Upload size={20} className="text-[#6A3DB0]" />
                                    )}
                                    <span className="text-[14px] font-medium text-[#552F92]">{draft.preview ? "Replace image" : "Upload image (transparent PNG/WebP)"}</span>
                                    <input
                                        type="file"
                                        accept="image/png,image/webp"
                                        className="hidden"
                                        onChange={(e) => {
                                            const f = e.target.files?.[0];
                                            if (f) setDraft({ ...draft, file: f, preview: URL.createObjectURL(f) });
                                        }}
                                    />
                                </label>
                            </div>
                            <div>
                                <p className="et-label">Fit on each pet</p>
                                <div className="et-well grid grid-cols-2 gap-2 p-2">
                                    {species.slice(0, 4).map((sp) => (
                                        <PetPreview
                                            key={sp.species_id}
                                            src={poseSrc(sp, "kid")}
                                            anchor={sp.anchors?.kid ?? (sp.is_builtin ? BUILTIN_ANCHORS[sp.key]?.kid : null)}
                                            items={draft.preview ? [{ src: draft.preview, slot: draft.slot, fit: { scale: draft.scale, dy: draft.dy, side: draft.side } }] : []}
                                            horns={sp.is_builtin && !sp.images?.kid && HORNED.has(sp.key) ? `/pets/${sp.key}_kid_horns.webp` : null}
                                            size={122}
                                        />
                                    ))}
                                </div>
                                <p className="et-help">Check the fit on every pet before saving.</p>
                            </div>
                        </div>
                        <div className="et-panel-foot rounded-none">
                            <button type="button" onClick={() => setDraft(null)} className="et-btn et-btn-secondary">
                                Cancel
                            </button>
                            <Button onClick={save} loading={saving} className="!w-auto px-6">
                                {draft.id ? "Save" : "Add accessory"}
                            </Button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
