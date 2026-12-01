"use client";

import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Plus, Pencil, Trash2, X } from "lucide-react";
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
            <div className="mb-5 flex items-center justify-between">
                <p className="text-sm text-gray-500">Daily surprises give children something new from this list (event items first while their event runs).</p>
                <button onClick={() => setDraft({ ...empty })} className="flex items-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#1D4ED8]">
                    <Plus size={18} /> Add accessory
                </button>
            </div>

            <div className="overflow-x-auto rounded-2xl border border-gray-100 bg-white shadow-sm">
                <table className="w-full text-left text-sm">
                    <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                        <tr>
                            <th className="px-4 py-3">Accessory</th>
                            <th className="px-4 py-3">Rarity</th>
                            <th className="px-4 py-3">Worn on</th>
                            <th className="px-4 py-3">Event</th>
                            <th className="px-4 py-3">Unlocked by</th>
                            <th className="px-4 py-3">Wearing now</th>
                            <th className="px-4 py-3">Active</th>
                            <th className="px-4 py-3" />
                        </tr>
                    </thead>
                    <tbody>
                        {!rows
                            ? Array.from({ length: 4 }).map((_, i) => (
                                  <tr key={i}>
                                      <td colSpan={8} className="px-4 py-3">
                                          <div className="h-10 animate-pulse rounded bg-gray-100" />
                                      </td>
                                  </tr>
                              ))
                            : rows.map((a) => (
                                  <tr key={a.accessory_id} className="border-t border-gray-50">
                                      <td className="px-4 py-3">
                                          <div className="flex items-center gap-3">
                                              {accessorySrc(a) ? (
                                                  // eslint-disable-next-line @next/next/no-img-element
                                                  <img src={accessorySrc(a)!} alt="" className="h-10 w-10 object-contain" />
                                              ) : (
                                                  <div className="h-10 w-10 rounded bg-gray-100" />
                                              )}
                                              <div>
                                                  <p className="font-semibold text-gray-900">{a.name}</p>
                                                  <p className="text-xs text-gray-400">{a.key}{a.is_builtin ? " · built-in" : ""}</p>
                                              </div>
                                          </div>
                                      </td>
                                      <td className="px-4 py-3">
                                          <span className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${RARITY_STYLE[a.rarity]}`}>{a.rarity}</span>
                                      </td>
                                      <td className="px-4 py-3 capitalize text-gray-600">{a.slot}</td>
                                      <td className="px-4 py-3 text-gray-600">{a.event ?? "—"}</td>
                                      <td className="px-4 py-3 text-gray-600">{a.unlocked_by}</td>
                                      <td className="px-4 py-3 text-gray-600">{a.worn_by}</td>
                                      <td className="px-4 py-3">
                                          <TogglableSwitch isActive={a.is_active} onToggle={() => toggle(a)} showLabel={false} />
                                      </td>
                                      <td className="px-4 py-3">
                                          <div className="flex justify-end gap-2">
                                              <button onClick={() => edit(a)} className="rounded-lg p-2 text-gray-500 hover:bg-gray-100" aria-label="Edit">
                                                  <Pencil size={16} />
                                              </button>
                                              {!a.is_builtin && (
                                                  <button onClick={() => remove(a)} className="rounded-lg p-2 text-red-500 hover:bg-red-50" aria-label="Delete">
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

            {draft && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={() => setDraft(null)}>
                    <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-6" onClick={(e) => e.stopPropagation()}>
                        <div className="mb-4 flex items-center justify-between">
                            <h3 className="text-lg font-bold">{draft.id ? "Edit accessory" : "Add accessory"}</h3>
                            <button onClick={() => setDraft(null)} aria-label="Close">
                                <X size={20} />
                            </button>
                        </div>
                        <div className="grid grid-cols-1 gap-5 sm:grid-cols-[1fr_232px]">
                            <div className="space-y-3">
                                <input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="Name (e.g. Diya Hat)" className="w-full rounded-xl border border-gray-200 px-3 py-2.5" />
                                <input value={draft.key} disabled={!!draft.id} onChange={(e) => setDraft({ ...draft, key: e.target.value.toLowerCase() })} placeholder="Key (e.g. diya_hat)" className="w-full rounded-xl border border-gray-200 px-3 py-2.5 disabled:bg-gray-50" />
                                <div className="grid grid-cols-2 gap-3">
                                    <select value={draft.rarity} onChange={(e) => setDraft({ ...draft, rarity: e.target.value as Rarity })} className="rounded-xl border border-gray-200 px-3 py-2.5">
                                        <option value="common">Common (70%)</option>
                                        <option value="rare">Rare (25%)</option>
                                        <option value="golden">Golden (5%)</option>
                                    </select>
                                    <select value={draft.slot} onChange={(e) => setDraft({ ...draft, slot: e.target.value as PetSlot, dy: e.target.value === "head" ? 0.1 : 0 })} className="rounded-xl border border-gray-200 px-3 py-2.5">
                                        <option value="head">On the head</option>
                                        <option value="eyes">On the eyes</option>
                                        <option value="toy">Toy beside the pet</option>
                                    </select>
                                </div>
                                <label className="block text-xs text-gray-500">
                                    Size ({draft.scale.toFixed(2)})
                                    <input type="range" aria-label="Size" min={0.3} max={2} step={0.05} value={draft.scale} onChange={(e) => setDraft({ ...draft, scale: Number(e.target.value) })} className="w-full" />
                                </label>
                                {draft.slot !== "toy" && (
                                    <label className="block text-xs text-gray-500">
                                        Move down / up ({draft.dy.toFixed(2)})
                                        <input type="range" aria-label="Move down or up" min={-0.5} max={0.6} step={0.01} value={draft.dy} onChange={(e) => setDraft({ ...draft, dy: Number(e.target.value) })} className="w-full" />
                                    </label>
                                )}
                                {draft.slot === "head" && (
                                    <label className="flex items-center gap-2 text-xs text-gray-600">
                                        <input type="checkbox" checked={draft.side} onChange={(e) => setDraft({ ...draft, side: e.target.checked })} />
                                        Small item: wear it beside the horn on horned pets
                                    </label>
                                )}
                                <select value={draft.event_id} onChange={(e) => setDraft({ ...draft, event_id: e.target.value })} className="w-full rounded-xl border border-gray-200 px-3 py-2.5">
                                    <option value="">Always available</option>
                                    {events.map((ev) => (
                                        <option key={ev.event_id} value={ev.event_id}>
                                            Only during: {ev.name} ({ev.status})
                                        </option>
                                    ))}
                                </select>
                                <label className="block cursor-pointer rounded-xl border-2 border-dashed border-gray-200 py-3 text-center text-sm font-semibold text-[#2563EB]">
                                    {draft.preview ? "Replace image" : "Upload image (transparent PNG/WebP)"}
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
                                <Button onClick={save} loading={saving}>
                                    {draft.id ? "Save" : "Add accessory"}
                                </Button>
                            </div>
                            <div className="flex flex-col items-center gap-2">
                                <div className="grid grid-cols-2 gap-2">
                                    {species.slice(0, 4).map((sp) => (
                                        <PetPreview
                                            key={sp.species_id}
                                            src={poseSrc(sp, "kid")}
                                            anchor={sp.anchors?.kid ?? (sp.is_builtin ? BUILTIN_ANCHORS[sp.key]?.kid : null)}
                                            items={draft.preview ? [{ src: draft.preview, slot: draft.slot, fit: { scale: draft.scale, dy: draft.dy, side: draft.side } }] : []}
                                            horns={sp.is_builtin && !sp.images?.kid && HORNED.has(sp.key) ? `/pets/${sp.key}_kid_horns.webp` : null}
                                            size={108}
                                        />
                                    ))}
                                </div>
                                <p className="text-center text-xs text-gray-500">Check the fit on every pet before saving.</p>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
