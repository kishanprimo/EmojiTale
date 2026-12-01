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
            <div className="mb-5 flex items-center justify-between">
                <p className="text-sm text-gray-500">Pets children can pick when they adopt an egg. Hidden pets stay with children who already have them.</p>
                <Link href="/pets/species/new" className="flex items-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#1D4ED8]">
                    <Plus size={18} /> Add pet
                </Link>
            </div>

            {!rows ? (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    {Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-64 animate-pulse rounded-2xl bg-gray-100" />)}
                </div>
            ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    {rows.map((s) => (
                        <div key={s.species_id} className={`rounded-2xl border border-gray-100 bg-white p-4 shadow-sm ${s.is_active ? "" : "opacity-60"}`}>
                            <div className="flex items-end justify-center gap-2 rounded-xl bg-[#F8F5FE] py-3">
                                {(["egg", "baby", "hero"] as const).map((p) => {
                                    const src = poseSrc(s, p);
                                    return src ? (
                                        // eslint-disable-next-line @next/next/no-img-element
                                        <img key={p} src={src} alt={p} className="h-20 w-20 object-contain" />
                                    ) : (
                                        <div key={p} className="h-20 w-20 rounded-lg bg-gray-100" />
                                    );
                                })}
                            </div>
                            <div className="mt-3 flex items-start justify-between">
                                <div>
                                    <p className="font-bold text-gray-900">{s.name}</p>
                                    <p className="text-xs text-gray-500">
                                        {s.key} · {s.is_builtin ? "Built-in" : "Custom"} · {s.pets ?? 0} {s.pets === 1 ? "child" : "children"}
                                    </p>
                                </div>
                                <TogglableSwitch isActive={s.is_active} onToggle={() => toggle(s)} showLabel={false} />
                            </div>
                            <p className="mt-2 truncate text-xs text-gray-500">Names: {s.name_suggestions.join(", ") || "—"}</p>
                            <div className="mt-3 flex gap-2">
                                <Link href={`/pets/species/${s.species_id}`} className="flex flex-1 items-center justify-center gap-1 rounded-lg border border-gray-200 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50">
                                    <Pencil size={15} /> Edit
                                </Link>
                                {!s.is_builtin && (
                                    <button onClick={() => remove(s)} className="flex items-center justify-center rounded-lg border border-red-100 px-3 text-red-500 hover:bg-red-50" aria-label="Delete">
                                        <Trash2 size={15} />
                                    </button>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
