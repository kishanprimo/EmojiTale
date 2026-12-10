"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import { Plus, Pencil, Trash2 } from "lucide-react";
import TogglableSwitch from "@/components/common/TogglableSwitch";
import { apiError, PetSpecies, petsApi, poseSrc } from "@/lib/petsApi";

export default function SpeciesTab() {
    const [rows, setRows] = useState<PetSpecies[] | null>(null);

    const load = () => petsApi.listSpecies().then(setRows).catch((e) => toast.error(apiError(e)));
    useEffect(() => {
        load();
    }, []);

    const toggle = async (s: PetSpecies) => {
        try {
            await petsApi.toggleSpecies(s.species_id);
            load();
        } catch (e) {
            toast.error(apiError(e));
        }
    };

    const remove = async (s: PetSpecies) => {
        if (!confirm(`Delete ${s.name}? This can't be undone.`)) return;
        try {
            await petsApi.deleteSpecies(s.species_id);
            toast.success("Pet deleted");
            load();
        } catch (e) {
            toast.error(apiError(e));
        }
    };

    return (
        <div>
            <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
                <div>
                    <h2 className="et-section-title">Pets</h2>
                    <p className="et-section-sub max-w-[64ch]">Pets children can pick when they adopt an egg. Hidden pets stay with children who already have them.</p>
                </div>
                <Link href="/pets/species/new" className="et-btn et-btn-primary">
                    <Plus size={18} /> Add pet
                </Link>
            </div>

            {!rows ? (
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
                    {Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-72 animate-pulse rounded-[20px] bg-[#EFEBF5]" />)}
                </div>
            ) : (
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
                    {rows.map((s) => (
                        <div key={s.species_id} className={`et-panel flex flex-col overflow-hidden ${s.is_active ? "" : "opacity-60"}`}>
                            <div className="p-3 pb-0">
                                <div className="et-well flex items-end justify-center gap-1 px-2 pb-3 pt-5">
                                    {(["egg", "baby", "hero"] as const).map((p) => {
                                        const src = poseSrc(s, p);
                                        return src ? (
                                            // eslint-disable-next-line @next/next/no-img-element
                                            <img key={p} src={src} alt={p} className="aspect-square min-w-0 max-w-24 flex-1 object-contain" />
                                        ) : (
                                            <div key={p} className="aspect-square min-w-0 max-w-24 flex-1 rounded-[14px] border border-dashed border-[#DED8E8]" />
                                        );
                                    })}
                                </div>
                            </div>
                            <div className="flex flex-1 flex-col px-4 pb-4 pt-3.5">
                                <div className="flex items-start justify-between gap-3">
                                    <div className="min-w-0">
                                        <p className="font-[family-name:var(--font-display)] text-[16px] font-semibold text-[#221A30]">{s.name}</p>
                                        <p className="mt-0.5 text-[13px] text-[#6C6580]">
                                            <span className="font-mono text-[12px]">{s.key}</span> · {s.is_builtin ? "Built-in" : "Custom"} · {s.pets ?? 0} {s.pets === 1 ? "child" : "children"}
                                        </p>
                                    </div>
                                    <TogglableSwitch isActive={s.is_active} onToggle={() => toggle(s)} showLabel={false} />
                                </div>
                                <p className="mt-2 truncate text-[13px] text-[#7A7389]">Names: {s.name_suggestions.join(", ") || "—"}</p>
                                <div className="mt-auto flex gap-2 pt-4">
                                    <Link href={`/pets/species/${s.species_id}`} className="et-btn et-btn-secondary et-btn-sm flex-1">
                                        <Pencil size={15} /> Edit
                                    </Link>
                                    {!s.is_builtin && (
                                        <button onClick={() => remove(s)} className="et-icon-btn danger border border-[#F1C9D0]" aria-label={`Delete ${s.name}`}>
                                            <Trash2 size={15} />
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
