"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { ArrowLeft, Wand2 } from "lucide-react";
import DashboardLayout from "@/layouts/DashboardLayout";
import Button from "@/components/common/Button";
import { measureAnchor } from "@/lib/petAnchor";
import {
    accessorySrc,
    apiError,
    PET_POSES,
    PetAccessory,
    PetAnchor,
    PetPose,
    PetSpecies,
    petsApi,
    poseSrc,
    WEARING_POSES,
} from "@/lib/petsApi";
import PetPreview from "./PetPreview";

const POSE_HELP: Record<PetPose, string> = {
    egg: "The egg before hatching",
    baby: "Just hatched, small and chubby",
    kid: "A bit taller",
    big: "Teen version",
    hero: "Grown-up hero (biggest, proudest)",
    sleepy: "Curled up sleeping (no accessories)",
    eating: "Hugging a star cookie",
};

type AnchorKey = "x" | "eyes" | "span" | "hx" | "top" | "hat" | "tilt";

const ANCHOR_FIELDS: { key: AnchorKey; label: string; min: number; max: number; step?: number }[] = [
    { key: "x", label: "Eyes: left / right", min: 0, max: 1 },
    { key: "eyes", label: "Eyes: up / down", min: 0, max: 1 },
    { key: "span", label: "Distance between eyes", min: 0.05, max: 0.5 },
    { key: "hx", label: "Hat: left / right", min: 0, max: 1 },
    { key: "top", label: "Hat brim: up / down", min: -0.2, max: 1 },
    { key: "hat", label: "Hat width", min: 0.1, max: 0.8 },
    { key: "tilt", label: "Head tilt (degrees)", min: -25, max: 25, step: 1 },
];

export default function SpeciesForm({ id }: { id: number | null }) {
    const router = useRouter();
    const [existing, setExisting] = useState<PetSpecies | null>(null);
    const [name, setName] = useState("");
    const [key, setKey] = useState("");
    const [suggestions, setSuggestions] = useState("");
    const [files, setFiles] = useState<Partial<Record<PetPose, File>>>({});
    const [previews, setPreviews] = useState<Partial<Record<PetPose, string>>>({});
    const [anchors, setAnchors] = useState<Partial<Record<PetPose, PetAnchor>>>({});
    const [accessories, setAccessories] = useState<PetAccessory[]>([]);
    const [tryOn, setTryOn] = useState<number | null>(null);
    const [activePose, setActivePose] = useState<PetPose>("baby");
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        petsApi.listAccessories().then((a) => {
            setAccessories(a);
            setTryOn(a.find((x) => x.slot === "head")?.accessory_id ?? a[0]?.accessory_id ?? null);
        });
        if (!id) return;
        petsApi
            .getSpecies(id)
            .then((s) => {
                setExisting(s);
                setName(s.name);
                setKey(s.key);
                setSuggestions(s.name_suggestions.join(", "));
                setAnchors(s.anchors ?? {});
            })
            .catch((e) => toast.error(apiError(e)));
    }, [id]);

    const src = (pose: PetPose) => previews[pose] ?? (existing ? poseSrc(existing, pose) : null);
    const accessory = accessories.find((a) => a.accessory_id === tryOn) ?? null;

    const onFile = async (pose: PetPose, file: File | undefined) => {
        if (!file) return;
        if (!file.type.startsWith("image/")) return toast.error("Please choose an image");
        const url = URL.createObjectURL(file);
        setFiles((f) => ({ ...f, [pose]: file }));
        setPreviews((p) => ({ ...p, [pose]: url }));
        setActivePose(pose);
        if (WEARING_POSES.includes(pose)) {
            const a = await measureAnchor(url).catch(() => null);
            if (a) setAnchors((prev) => ({ ...prev, [pose]: a }));
            else toast.error("Couldn't find the pet's head; please use a PNG/WebP with a transparent background");
        }
    };

    const remeasure = async (pose: PetPose) => {
        const s = src(pose);
        if (!s) return;
        const a = await measureAnchor(s).catch(() => null);
        if (a) setAnchors((prev) => ({ ...prev, [pose]: a }));
    };

    const missing = useMemo(
        () => (existing?.is_builtin ? [] : PET_POSES.filter((p) => !src(p))),
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [existing, previews],
    );

    const save = async () => {
        if (!name.trim()) return toast.error("Give the pet a name");
        if (!id && !/^[a-z][a-z0-9_]{1,38}$/.test(key)) return toast.error("Key: lowercase letters, numbers or _ (e.g. baby_fox)");
        if (missing.length) return toast.error(`Upload all poses: ${missing.join(", ")}`);
        const form = new FormData();
        if (!id) form.append("species_key", key);
        form.append("name", name.trim());
        form.append("name_suggestions", JSON.stringify(suggestions.split(",").map((s) => s.trim()).filter(Boolean)));
        form.append("anchors", JSON.stringify(anchors));
        for (const [pose, file] of Object.entries(files)) form.append(pose, file as File);
        setSaving(true);
        try {
            await petsApi.saveSpecies(id, form);
            toast.success(id ? "Pet updated" : "Pet added");
            router.push("/pets?tab=species");
        } catch (e) {
            toast.error(apiError(e));
        } finally {
            setSaving(false);
        }
    };

    const anchor = anchors[activePose] ?? null;
    const wearing = WEARING_POSES.includes(activePose);

    return (
        <DashboardLayout>
            <div className="mx-auto max-w-6xl">
                <button onClick={() => router.push("/pets?tab=species")} className="mb-4 flex items-center gap-2 text-sm font-semibold text-gray-500 hover:text-gray-800">
                    <ArrowLeft size={16} /> Pets
                </button>
                <h1 className="mb-6 text-2xl font-bold text-gray-900">{id ? `Edit ${existing?.name ?? "pet"}` : "Add a pet"}</h1>

                <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_380px]">
                    <div className="space-y-6">
                        <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <label className="block">
                                    <span className="text-sm font-semibold text-gray-700">Name</span>
                                    <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Baby Fox" className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2.5 outline-none focus:border-[#2563EB]" />
                                </label>
                                <label className="block">
                                    <span className="text-sm font-semibold text-gray-700">Key {id && <span className="font-normal text-gray-400">(can&apos;t change)</span>}</span>
                                    <input value={key} disabled={!!id} onChange={(e) => setKey(e.target.value.toLowerCase())} placeholder="fox" className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2.5 outline-none focus:border-[#2563EB] disabled:bg-gray-50" />
                                </label>
                                <label className="block sm:col-span-2">
                                    <span className="text-sm font-semibold text-gray-700">Name ideas shown after hatching (comma separated)</span>
                                    <input value={suggestions} onChange={(e) => setSuggestions(e.target.value)} placeholder="Rusty, Amber, Foxy" className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2.5 outline-none focus:border-[#2563EB]" />
                                </label>
                            </div>
                        </section>

                        <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
                            <h2 className="font-bold text-gray-900">Poses</h2>
                            <p className="mb-4 text-sm text-gray-500">
                                Transparent PNG/WebP, same character in every pose. {existing?.is_builtin && "Leave empty to keep the art built into the app."}
                            </p>
                            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                                {PET_POSES.map((pose) => (
                                    <div
                                        key={pose}
                                        onClick={() => setActivePose(pose)}
                                        className={`cursor-pointer rounded-xl border-2 p-2 transition ${activePose === pose ? "border-[#2563EB] bg-[#EEF4FF]" : "border-transparent bg-gray-50"}`}
                                    >
                                        <div className="mx-auto flex h-24 items-end justify-center">
                                            {src(pose) ? (
                                                // eslint-disable-next-line @next/next/no-img-element
                                                <img src={src(pose)!} alt={pose} className="h-24 w-24 object-contain object-bottom" />
                                            ) : (
                                                <span className="pb-8 text-xs text-gray-400">No image</span>
                                            )}
                                        </div>
                                        <p className="mt-1 text-center text-sm font-semibold capitalize text-gray-800">{pose}</p>
                                        <p className="text-center text-[11px] leading-tight text-gray-500">{POSE_HELP[pose]}</p>
                                        <label className="mt-2 block cursor-pointer rounded-lg bg-white py-1.5 text-center text-xs font-semibold text-[#2563EB] shadow-sm">
                                            {src(pose) ? "Replace" : "Upload"}
                                            <input type="file" accept="image/png,image/webp" className="hidden" onChange={(e) => onFile(pose, e.target.files?.[0])} />
                                        </label>
                                    </div>
                                ))}
                            </div>
                        </section>
                    </div>

                    <aside className="h-fit rounded-2xl border border-gray-100 bg-white p-5 shadow-sm lg:sticky lg:top-6">
                        <h2 className="font-bold text-gray-900">Try-on preview</h2>
                        <p className="mb-3 text-sm text-gray-500">Exactly how the app places accessories on the <b className="capitalize">{activePose}</b> pose.</p>
                        <div className="flex justify-center">
                            <PetPreview
                                src={src(activePose)}
                                anchor={wearing ? anchor : null}
                                items={wearing && accessory && accessorySrc(accessory) ? [{ src: accessorySrc(accessory)!, slot: accessory.slot, fit: accessory.fit }] : []}
                                size={260}
                            />
                        </div>
                        <select value={tryOn ?? ""} onChange={(e) => setTryOn(Number(e.target.value))} className="mt-3 w-full rounded-xl border border-gray-200 px-3 py-2 text-sm">
                            {accessories.map((a) => (
                                <option key={a.accessory_id} value={a.accessory_id}>
                                    Try on: {a.name} ({a.slot})
                                </option>
                            ))}
                        </select>

                        {wearing ? (
                            <div className="mt-4 space-y-3">
                                <div className="flex items-center justify-between">
                                    <span className="text-sm font-semibold text-gray-700">Accessory position</span>
                                    <button onClick={() => remeasure(activePose)} className="flex items-center gap-1 text-xs font-semibold text-[#2563EB]">
                                        <Wand2 size={14} /> Auto-measure
                                    </button>
                                </div>
                                {anchor ? (
                                    ANCHOR_FIELDS.map((f) => (
                                        <label key={f.key} className="block">
                                            <div className="flex justify-between text-xs text-gray-600">
                                                <span>{f.label}</span>
                                                <span>{(anchor[f.key] ?? 0).toFixed(f.step ? 0 : 2)}</span>
                                            </div>
                                            <input
                                                type="range"
                                                min={f.min}
                                                max={f.max}
                                                step={f.step ?? 0.005}
                                                value={anchor[f.key] ?? 0}
                                                onChange={(e) => setAnchors((prev) => ({ ...prev, [activePose]: { ...anchor, [f.key]: Number(e.target.value) } }))}
                                                className="w-full accent-[#2563EB]"
                                            />
                                        </label>
                                    ))
                                ) : (
                                    <p className="rounded-lg bg-amber-50 p-3 text-xs text-amber-700">
                                        {existing?.is_builtin && !previews[activePose] ? "Built-in pose: the app uses its own measured positions." : "Upload this pose to measure it."}
                                    </p>
                                )}
                            </div>
                        ) : (
                            <p className="mt-4 rounded-lg bg-gray-50 p-3 text-xs text-gray-500">The {activePose} pose never wears accessories.</p>
                        )}

                        <Button className="mt-5" onClick={save} loading={saving}>
                            {id ? "Save changes" : "Add pet"}
                        </Button>
                    </aside>
                </div>
            </div>
        </DashboardLayout>
    );
}
