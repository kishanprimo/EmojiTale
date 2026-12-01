import axios from "@/lib/axiosConfiguration";
import { proxiedImage } from "@/lib/imageProxy";

/** Story-pet admin API (backend: /api/admin/pets/*). */

export const PET_POSES = ["egg", "baby", "kid", "big", "hero", "sleepy", "eating"] as const;
export type PetPose = (typeof PET_POSES)[number];
/** Poses that can wear accessories (egg and sleepy never do). */
export const WEARING_POSES: PetPose[] = ["baby", "kid", "big", "hero", "eating"];

/** Fractions of the pose's square box. Same fields the app and API use. */
export interface PetAnchor {
    /** Centre between the eyes, and the eye line. */
    x: number;
    eyes: number;
    /** Distance between the eye centres (glasses scale from it). */
    span: number;
    /** Where a hat's bottom rim sits, and how wide the hat is. */
    hx: number;
    top: number;
    hat: number;
    /** Head tilt in degrees, clockwise. */
    tilt: number;
    /** Spot beside a horn for bows and party hats (horned pets only). */
    sx?: number | null;
}

export type PetSlot = "head" | "eyes" | "toy";

/** Width multiplier, vertical shift (fraction of the item's height), beside-the-horn flag. */
export interface PetFit {
    scale?: number;
    dy?: number;
    side?: boolean;
}

export interface PetSpecies {
    species_id: number;
    key: string;
    name: string;
    is_builtin: boolean;
    is_active: boolean;
    sort_order: number;
    images: Partial<Record<PetPose, string>>;
    anchors: Partial<Record<PetPose, PetAnchor>>;
    name_suggestions: string[];
    pets?: number;
}

export type Rarity = "common" | "rare" | "golden";

export interface PetAccessory {
    accessory_id: number;
    key: string;
    name: string;
    image: string | null;
    slot: PetSlot;
    fit: PetFit;
    rarity: Rarity;
    is_builtin: boolean;
    is_active: boolean;
    sort_order: number;
    event: string | null;
    event_id: number | null;
    unlocked_by: number;
    worn_by: number;
}

export interface PetEvent {
    event_id: number;
    name: string;
    starts_at: string;
    ends_at: string;
    palette: string | null;
    is_active: boolean;
    status: "live" | "upcoming" | "ended" | "off";
}

export interface PetInsights {
    total_pets: number;
    named: number;
    by_stage: Record<string, number>;
    adoptions: { day: string; count: number }[];
    species: PetSpecies[];
    accessories: PetAccessory[];
}

const data = <T,>(p: Promise<{ data: { data: T } }>) => p.then((r) => r.data.data);

export const petsApi = {
    listSpecies: () => data<PetSpecies[]>(axios.get("/admin/pets/species")),
    getSpecies: (id: number) => data<PetSpecies>(axios.get(`/admin/pets/species/${id}`)),
    saveSpecies: (id: number | null, form: FormData) =>
        data<PetSpecies>(
            id
                ? axios.put(`/admin/pets/species/${id}`, form, { headers: { "Content-Type": "multipart/form-data" } })
                : axios.post("/admin/pets/species", form, { headers: { "Content-Type": "multipart/form-data" } }),
        ),
    toggleSpecies: (id: number) => data<PetSpecies>(axios.patch(`/admin/pets/species/${id}/toggle`)),
    deleteSpecies: (id: number) => data<null>(axios.delete(`/admin/pets/species/${id}`)),

    listAccessories: () => data<PetAccessory[]>(axios.get("/admin/pets/accessories")),
    saveAccessory: (id: number | null, form: FormData) =>
        data<PetAccessory>(
            id
                ? axios.put(`/admin/pets/accessories/${id}`, form, { headers: { "Content-Type": "multipart/form-data" } })
                : axios.post("/admin/pets/accessories", form, { headers: { "Content-Type": "multipart/form-data" } }),
        ),
    toggleAccessory: (id: number) => data<PetAccessory>(axios.patch(`/admin/pets/accessories/${id}/toggle`)),
    deleteAccessory: (id: number) => data<null>(axios.delete(`/admin/pets/accessories/${id}`)),

    listEvents: () => data<PetEvent[]>(axios.get("/admin/pets/events")),
    saveEvent: (id: number | null, body: Partial<PetEvent>) =>
        data<PetEvent>(id ? axios.put(`/admin/pets/events/${id}`, body) : axios.post("/admin/pets/events", body)),
    deleteEvent: (id: number) => data<null>(axios.delete(`/admin/pets/events/${id}`)),

    getSettings: () => data<{ stage_feeds: number[] }>(axios.get("/admin/pets/settings")),
    saveSettings: (stage_feeds: number[]) => data<{ stage_feeds: number[] }>(axios.put("/admin/pets/settings", { stage_feeds })),
    insights: (days = 30) => data<PetInsights>(axios.get("/admin/pets/insights", { params: { days } })),
};

/** The API's error message, for toasts. */
export const apiError = (e: unknown, fallback = "Something went wrong"): string => {
    const m = (e as { response?: { data?: { message?: unknown } } })?.response?.data?.message;
    return typeof m === "string" ? m : fallback;
};

/** Art the app ships for built-in pets, mirrored in /public/pets for previews. */
export const builtinPose = (key: string, pose: PetPose) => `/pets/${key}_${pose}.webp`;
export const builtinAccessory = (key: string) => `/pets/acc_${key}.webp`;

export const poseSrc = (s: Pick<PetSpecies, "key" | "is_builtin" | "images">, pose: PetPose): string | null =>
    // Uploaded art lives on the API origin, which blocks cross-origin <img>/canvas use: go through the proxy.
    proxiedImage(s.images?.[pose]) ?? (s.is_builtin ? builtinPose(s.key, pose) : null);

export const accessorySrc = (a: Pick<PetAccessory, "key" | "is_builtin" | "image">): string | null =>
    proxiedImage(a.image) ?? (a.is_builtin ? builtinAccessory(a.key) : null);

export const RARITY_STYLE: Record<Rarity, string> = {
    common: "bg-violet-50 text-violet-700",
    rare: "bg-sky-50 text-sky-700",
    golden: "bg-amber-50 text-amber-700",
};

/** World colour presets the app knows how to paint during an event. */
export const EVENT_PALETTES = [
    { value: "", label: "Default (day/night)" },
    { value: "diwali", label: "Diwali (golden lamps)" },
    { value: "halloween", label: "Halloween (orange & purple)" },
    { value: "winter", label: "Winter (snowy blue)" },
    { value: "spring", label: "Spring (pink blossoms)" },
] as const;
