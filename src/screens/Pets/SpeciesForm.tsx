"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { ArrowLeft, Wand2 } from "lucide-react";
import DashboardLayout from "@/layouts/DashboardLayout";
import Button from "@/components/common/Button";
import { PageHeader } from "@/components/ui/kit";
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
            <div className="et-page">
                <PageHeader
                    back={
                        <button onClick={() => router.push("/pets?tab=species")} className="et-btn et-btn-secondary et-btn-sm">
                            <ArrowLeft size={16} /> Pets
                        </button>
                    }
                    title={id ? `Edit ${existing?.name ?? "pet"}` : "Add a pet"}
                    description="Upload every pose of the character, then check how accessories sit on it."
                />

                <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_380px]">
                    <div className="space-y-6">
                        <section className="et-panel">
                            <div className="et-panel-head">
                                <h2 className="et-section-title">Details</h2>
                            </div>
                            <div className="et-panel-body grid grid-cols-1 gap-5 sm:grid-cols-2">
                                <label className="block">
                                    <span className="et-label">Name</span>
                                    <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Baby Fox" className="et-input" />
                                </label>
                                <label className="block">
                                    <span className="et-label">Key {id && <span className="font-normal text-[#8A8399]">(can&apos;t change)</span>}</span>
                                    <input value={key} disabled={!!id} onChange={(e) => setKey(e.target.value.toLowerCase())} placeholder="fox" className="et-input font-mono text-[14px]" />
                                </label>
                                <label className="block sm:col-span-2">
                                    <span className="et-label">Name ideas shown after hatching</span>
                                    <input value={suggestions} onChange={(e) => setSuggestions(e.target.value)} placeholder="Rusty, Amber, Foxy" className="et-input" />
                                    <span className="et-help block">Separate names with commas.</span>
                                </label>
                            </div>
                        </section>

                        <section className="et-panel">
                            <div className="et-panel-head">
                                <div>
                                    <h2 className="et-section-title">Poses</h2>
                                    <p className="et-section-sub">
                                        Transparent PNG/WebP, same character in every pose. {existing?.is_builtin && "Leave empty to keep the art built into the app."}
                                    </p>
                                </div>
                            </div>
                            <div className="et-panel-body grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
                                {PET_POSES.map((pose) => (
                                    <div
                                        key={pose}
                                        onClick={() => setActivePose(pose)}
                                        className={`flex cursor-pointer flex-col rounded-[16px] border p-2.5 transition-colors ${activePose === pose ? "border-[#6A3DB0] bg-[#F6F2FC] ring-1 ring-[#6A3DB0]" : "border-[#EFEBF4] bg-[#FAF8FC] hover:border-[#C9BFDB]"}`}
                                    >
                                        <div className="flex h-32 items-end justify-center rounded-[12px] bg-white">
                                            {src(pose) ? (
                                                // eslint-disable-next-line @next/next/no-img-element
                                                <img src={src(pose)!} alt={pose} className="h-28 w-28 object-contain object-bottom" />
                                            ) : (
                                                <span className="pb-12 text-[12.5px] text-[#A6A0B5]">No image</span>
                                            )}
                                        </div>
                                        <p className="mt-2 text-center font-[family-name:var(--font-display)] text-[14px] font-semibold capitalize text-[#221A30]">{pose}</p>
                                        <p className="flex-1 text-center text-[12px] leading-snug text-[#7A7389]">{POSE_HELP[pose]}</p>
                                        <label className="et-btn et-btn-soft et-btn-sm mt-2.5 w-full">
                                            {src(pose) ? "Replace" : "Upload"}
                                            <input type="file" accept="image/png,image/webp" className="hidden" onChange={(e) => onFile(pose, e.target.files?.[0])} />
                                        </label>
                                    </div>
                                ))}
                            </div>
                        </section>
                    </div>

                    <aside className="et-panel h-fit lg:sticky lg:top-6">
                        <div className="et-panel-head">
                            <div>
                                <h2 className="et-section-title">Try-on preview</h2>
                                <p className="et-section-sub">
                                    Exactly how the app places accessories on the <b className="font-semibold capitalize text-[#3E3650]">{activePose}</b> pose.
                                </p>
                            </div>
                        </div>
                        <div className="et-panel-body">
                            <div className="et-well flex justify-center p-3">
                                <PetPreview
                                    src={src(activePose)}
                                    anchor={wearing ? anchor : null}
                                    items={wearing && accessory && accessorySrc(accessory) ? [{ src: accessorySrc(accessory)!, slot: accessory.slot, fit: accessory.fit }] : []}
                                    size={290}
                                />
                            </div>
                            <select value={tryOn ?? ""} onChange={(e) => setTryOn(Number(e.target.value))} className="et-select mt-3" aria-label="Accessory to try on">
                                {accessories.map((a) => (
                                    <option key={a.accessory_id} value={a.accessory_id}>
                                        Try on: {a.name} ({a.slot})
                                    </option>
                                ))}
                            </select>

                            {wearing ? (
                                <div className="mt-5 space-y-3">
                                    <div className="flex items-center justify-between">
                                        <span className="et-label mb-0">Accessory position</span>
                                        <button onClick={() => remeasure(activePose)} className="et-btn et-btn-soft et-btn-sm">
                                            <Wand2 size={14} /> Auto-measure
                                        </button>
                                    </div>
                                    {anchor ? (
                                        ANCHOR_FIELDS.map((f) => (
                                            <label key={f.key} className="block">
                                                <div className="flex justify-between text-[13px] text-[#544C66]">
                                                    <span>{f.label}</span>
                                                    <span className="tabular-nums text-[#8A8399]">{(anchor[f.key] ?? 0).toFixed(f.step ? 0 : 2)}</span>
                                                </div>
                                                <input
                                                    type="range"
                                                    min={f.min}
                                                    max={f.max}
                                                    step={f.step ?? 0.005}
                                                    value={anchor[f.key] ?? 0}
                                                    onChange={(e) => setAnchors((prev) => ({ ...prev, [activePose]: { ...anchor, [f.key]: Number(e.target.value) } }))}
                                                    className="w-full accent-[#6A3DB0]"
                                                />
                                            </label>
                                        ))
                                    ) : (
                                        <p className="rounded-[12px] border border-amber-200 bg-amber-50 p-3 text-[13px] text-amber-800">
                                            {existing?.is_builtin && !previews[activePose] ? "Built-in pose: the app uses its own measured positions." : "Upload this pose to measure it."}
                                        </p>
                                    )}
                                </div>
                            ) : (
                                <p className="et-well mt-5 p-3 text-[13px] text-[#6C6580]">The {activePose} pose never wears accessories.</p>
                            )}
                        </div>
                        <div className="et-panel-foot">
                            <Button className="!w-auto px-6" onClick={save} loading={saving}>
                                {id ? "Save changes" : "Add pet"}
                            </Button>
                        </div>
                    </aside>
                </div>
            </div>
        </DashboardLayout>
    );
}
