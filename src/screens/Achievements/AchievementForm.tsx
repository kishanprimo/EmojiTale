"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { ArrowLeft, ImagePlus, Users } from "lucide-react";
import DashboardLayout from "@/layouts/DashboardLayout";
import Button from "@/components/common/Button";
import TogglableSwitch from "@/components/common/TogglableSwitch";
import { apiError } from "@/lib/petsApi";
import {
    Achievement, achievementArt, AchievementCondition, AchievementRarity, achievementsApi, CONDITIONS, defaultArt, defaultColor, MEDAL_COLORS, RARITIES,
} from "@/lib/achievementsApi";
import Medal from "./Medal";
import { PageHeader } from "@/components/ui/kit";

const INPUT = "et-input";
const LABEL = "et-label";
const HINT = "et-help";
const IMAGE_TYPES = ["image/png", "image/webp", "image/jpeg"];
const isHex = (v: string) => /^#[0-9a-fA-F]{6}$/.test(v);

export default function AchievementForm({ id }: { id: number | null }) {
    const router = useRouter();
    const [existing, setExisting] = useState<Achievement | null>(null);
    const [name, setName] = useState("");
    const [description, setDescription] = useState("");
    const [condition, setCondition] = useState<AchievementCondition>("stories_finished");
    const [count, setCount] = useState("");
    const [rarity, setRarity] = useState<AchievementRarity>("common");
    /** Empty: the app's own colour. */
    const [color, setColor] = useState("");
    const [active, setActive] = useState(true);
    const [file, setFile] = useState<File | null>(null);
    const [art, setArt] = useState(defaultArt());
    const [removeImage, setRemoveImage] = useState(false);
    const [saving, setSaving] = useState(false);
    /** Children who would get it at once, for the settings in `key`. */
    const [reach, setReach] = useState<{ key: string; children: number } | null>(null);

    useEffect(() => {
        if (id === null) return;
        achievementsApi
            .get(id)
            .then((a) => {
                setExisting(a);
                setName(a.name);
                // The text it would get anyway stays automatic, so it follows the count.
                setDescription(a.description === CONDITIONS[a.unlock_condition]?.text(a.requirement_value) ? "" : a.description);
                setCondition(a.unlock_condition);
                setCount(String(a.requirement_value));
                setRarity(a.rarity);
                setColor(a.color ?? "");
                setActive(a.is_active);
                setArt(achievementArt(a));
            })
            .catch((e) => {
                toast.error(apiError(e));
                router.push("/achievements");
            });
    }, [id, router]);

    const pickImage = (f?: File) => {
        if (!f) return;
        if (!IMAGE_TYPES.includes(f.type)) return toast.error("Choose a PNG, WebP or JPG picture");
        if (f.size > 5 * 1024 * 1024) return toast.error("The picture must be smaller than 5 MB");
        setFile(f);
        setArt(URL.createObjectURL(f));
        setRemoveImage(false);
    };

    const clearImage = () => {
        setFile(null);
        setArt(defaultArt(existing?.badge_key));
        setRemoveImage(true);
    };

    const n = Number(count);
    const validCount = Number.isInteger(n) && n >= 1;

    const reachKey = `${condition}:${n}`;
    // Null while unknown or out of date.
    const qualifying = reach?.key === reachKey ? reach.children : null;

    useEffect(() => {
        if (!validCount || (id !== null && !existing)) return;
        const timer = setTimeout(() => {
            achievementsApi
                .qualifying(condition, n, id)
                .then((r) => setReach({ key: `${condition}:${n}`, children: r.children }))
                .catch(() => {});
        }, 350);
        return () => clearTimeout(timer);
    }, [condition, n, validCount, id, existing]);
    const save = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!name.trim()) return toast.error("Give it a name");
        if (!Number.isInteger(n) || n < 1) return toast.error("Required count must be 1 or more");
        if (color && !isHex(color)) return toast.error("Colour must look like #7B3FD6");
        const form = new FormData();
        form.append("name", name.trim());
        form.append("description", description.trim());
        form.append("unlock_condition", condition);
        form.append("requirement_value", String(n));
        form.append("rarity", rarity);
        form.append("color", color);
        form.append("is_active", String(active));
        if (removeImage) form.append("remove_image", "true");
        // Short fixed name: the stored path has a length limit.
        if (file) form.append("image", file, `achievement.${file.type.split("/")[1]}`);
        setSaving(true);
        try {
            await achievementsApi.save(id, form);
            toast.success(id ? "Achievement updated" : "Achievement added");
            router.push("/achievements");
        } catch (err) {
            toast.error(apiError(err));
            setSaving(false);
        }
    };

    const loading = id !== null && !existing;
    const shownColor = isHex(color) ? color : defaultColor(existing?.badge_key);
    const autoText = CONDITIONS[condition]?.text(n || 1) ?? "";
    const text = description.trim() || autoText;

    return (
        <DashboardLayout>
            <div className="et-page">
                <PageHeader
                    back={
                        <button onClick={() => router.push("/achievements")} className="et-btn et-btn-secondary et-btn-sm">
                            <ArrowLeft size={16} />
                            Achievements
                        </button>
                    }
                    title={id ? "Edit achievement" : "Add achievement"}
                    description="Changes show in the app the next time it loads."
                />

                {loading ? (
                    <div className="h-96 animate-pulse rounded-[20px] bg-[#EFEBF5]" />
                ) : (
                    <div className="grid grid-cols-1 xl:grid-cols-[320px_1fr] gap-6">
                        <div className="et-panel h-fit xl:sticky xl:top-[90px]">
                            <div className="et-panel-head">
                                <div>
                                    <h2 className="et-section-title">Live preview</h2>
                                    <p className="et-section-sub">How a child sees it in the app.</p>
                                </div>
                            </div>
                            <div className="p-4">
                            <div className="flex flex-col items-center overflow-hidden rounded-[18px] border border-[#EFEBF4] bg-white px-4 py-5 text-center">
                                <p className="font-poppins text-[17px] font-semibold text-[#7C4DBE]">New achievement!</p>
                                <div className="relative my-2 flex w-full justify-center py-3">
                                    <div
                                        className="absolute inset-0"
                                        style={{
                                            background: `repeating-conic-gradient(${shownColor}33 0deg 13deg, transparent 13deg 25.714deg)`,
                                            maskImage: "radial-gradient(closest-side, #000 35%, transparent 100%)",
                                        }}
                                    />
                                    <div className="relative">
                                        <Medal color={shownColor} art={art} size={168} />
                                    </div>
                                </div>
                                <p className="max-w-full break-words text-base font-semibold text-[#221A30]">{name || "Name"}</p>
                                <p className="mt-0.5 max-w-full break-words text-[13px] text-[#6C6580]">{text}</p>
                            </div>
                            </div>
                        </div>

                        <form onSubmit={save} className="et-panel">
                            <div className="et-panel-head">
                                <div>
                                    <h2 className="et-section-title">Details</h2>
                                    <p className="et-section-sub">What the child has to do, and how the medal looks.</p>
                                </div>
                            </div>
                            <div className="et-panel-body grid grid-cols-1 gap-x-5 gap-y-6 sm:grid-cols-2">
                                <div>
                                    <label htmlFor="name" className={LABEL}>Name <span className="text-[#C8324A]">*</span></label>
                                    <input id="name" value={name} maxLength={100} onChange={(e) => setName(e.target.value)} placeholder="e.g. Word Star" className={INPUT} />
                                    <p className={HINT}>{existing?.is_builtin ? "If you change it, every language shows your text." : "Shown as written in every language."}</p>
                                </div>
                                <div>
                                    <label htmlFor="rarity" className={LABEL}>Rarity</label>
                                    <select id="rarity" value={rarity} onChange={(e) => setRarity(e.target.value as AchievementRarity)} className={`${INPUT} capitalize`}>
                                        {RARITIES.map((r) => (
                                            <option key={r} value={r}>{r}</option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label htmlFor="condition" className={LABEL}>Condition <span className="text-[#C8324A]">*</span></label>
                                    <select id="condition" value={condition} onChange={(e) => setCondition(e.target.value as AchievementCondition)} className={INPUT}>
                                        {Object.entries(CONDITIONS).map(([key, c]) => (
                                            <option key={key} value={key}>{c.label}</option>
                                        ))}
                                    </select>
                                    <p className={HINT}>Only things the server already counts.</p>
                                </div>
                                <div>
                                    <label htmlFor="count" className={LABEL}>Required count <span className="text-[#C8324A]">*</span></label>
                                    <input id="count" type="number" min={1} value={count} onChange={(e) => setCount(e.target.value)} placeholder="e.g. 50" className={INPUT} />
                                    <p className={HINT}>Unlocks when the child reaches this number.</p>
                                </div>
                                {validCount && qualifying !== null && (
                                    <div
                                        className={`sm:col-span-2 flex items-start gap-3 rounded-[14px] border px-4 py-3 text-[14px] ${qualifying ? "border-amber-200 bg-amber-50 text-amber-800" : "border-[#EFEBF4] bg-[#FAF8FC] text-[#544C66]"}`}
                                    >
                                        <Users size={18} className="mt-0.5 shrink-0" />
                                        <p>
                                            {qualifying
                                                ? `${qualifying} ${qualifying === 1 ? "child has" : "children have"} already reached this. ${active ? "They" : "When you turn it on, they"} get it, with the celebration popup, the next time they open the app.`
                                                : "No child has reached this yet. Children get it as soon as they do."}
                                        </p>
                                    </div>
                                )}
                                <div className="sm:col-span-2">
                                    <label htmlFor="description" className={LABEL}>Description</label>
                                    <input id="description" value={description} maxLength={200} onChange={(e) => setDescription(e.target.value)} placeholder={autoText} className={INPUT} />
                                    <p className={HINT}>Leave empty and the app writes it from the condition and count, in each child&apos;s language.</p>
                                </div>
                                <div className="sm:col-span-2">
                                    <span className={LABEL}>Medal picture</span>
                                    <div className="et-well flex items-center gap-3 px-3 py-2.5">
                                        <label className="et-btn et-btn-soft et-btn-sm shrink-0">
                                            <ImagePlus size={15} />
                                            Choose image
                                            <input
                                                type="file"
                                                accept={IMAGE_TYPES.join(",")}
                                                className="hidden"
                                                onChange={(e) => {
                                                    pickImage(e.target.files?.[0]);
                                                    e.target.value = "";
                                                }}
                                            />
                                        </label>
                                        <span className="min-w-0 flex-1 truncate text-[14px] text-[#6C6580]">
                                            {file?.name ?? (existing?.image_url && !removeImage ? "Uploaded picture" : "No file chosen")}
                                        </span>
                                        {(file || (existing?.image_url && !removeImage)) && (
                                            <button type="button" onClick={clearImage} className="et-btn et-btn-danger et-btn-sm shrink-0">
                                                Remove
                                            </button>
                                        )}
                                    </div>
                                    <p className={HINT}>Square, transparent PNG or WebP. Leave empty to use the app&apos;s own picture.</p>
                                </div>
                                <div className="sm:col-span-2">
                                    <span className={LABEL}>Medal colour</span>
                                    <div className="flex flex-wrap items-center gap-3">
                                        {MEDAL_COLORS.map((c) => (
                                            <button
                                                key={c}
                                                type="button"
                                                aria-label={`Colour ${c}`}
                                                onClick={() => setColor(c)}
                                                className={`h-9 w-9 rounded-[10px] ${shownColor.toUpperCase() === c ? "ring-2 ring-[#6A3DB0] ring-offset-2" : ""}`}
                                                style={{ background: c }}
                                            />
                                        ))}
                                        <input type="color" aria-label="Pick any colour" value={shownColor} onChange={(e) => setColor(e.target.value.toUpperCase())} className="h-9 w-12 cursor-pointer rounded-[10px] border border-[#DED8E8] bg-white p-1" />
                                        <input aria-label="Colour code" value={color} maxLength={7} onChange={(e) => setColor(e.target.value.trim())} placeholder={shownColor} className="et-input !min-h-9 w-32 py-1.5 font-mono text-[13.5px]" />
                                    </div>
                                </div>
                                <div className="sm:col-span-2">
                                    <span className={LABEL}>Status</span>
                                    <div className="flex flex-wrap items-center gap-3">
                                        <TogglableSwitch isActive={active} onToggle={() => setActive((v) => !v)} />
                                        <span className="text-[13px] text-[#6C6580]">Off hides it from children who have not earned it.</span>
                                    </div>
                                </div>
                            </div>
                            <div className="et-panel-foot">
                                <button type="button" onClick={() => router.push("/achievements")} className="et-btn et-btn-secondary">
                                    Cancel
                                </button>
                                <Button type="submit" loading={saving} disabled={saving} className="!w-auto min-w-40 px-6 text-sm">
                                    {id ? "Save achievement" : "Add achievement"}
                                </Button>
                            </div>
                        </form>
                    </div>
                )}
            </div>
        </DashboardLayout>
    );
}
