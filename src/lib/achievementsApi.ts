import axios from "@/lib/axiosConfiguration";
import { proxiedImage } from "@/lib/imageProxy";

/** Achievements admin API (backend: /api/admin/badges). The panel's "Badges" screens are member levels, not these. */

export const RARITIES = ["common", "rare", "epic", "legendary"] as const;
export type AchievementRarity = (typeof RARITIES)[number];
export const RARITY_TAG = { common: "gray", rare: "blue", epic: "purple", legendary: "orange" } as const;

/** Everything the server counts per child, and the text the app writes by itself for it. */
export const CONDITIONS = {
    stories_finished: { label: "Stories finished", text: (n: number) => (n === 1 ? "Finish your first story" : `Finish ${n} stories`) },
    stories_created: { label: "Stories created", text: (n: number) => (n === 1 ? "Create your first story" : `Create ${n} stories`) },
    streak_days: { label: "Streak days", text: (n: number) => `Keep a ${n}-day streak` },
    quiz_perfect: { label: "Perfect quizzes", text: (n: number) => (n === 1 ? "Get every quiz answer right" : `Get ${n} perfect quizzes`) },
    categories_explored: { label: "Story categories read", text: (n: number) => `Read stories from ${n} categories` },
    emojis_collected: { label: "Emojis collected", text: (n: number) => `Collect ${n} emojis` },
    golden_emojis: { label: "Golden emojis found", text: (n: number) => (n === 1 ? "Find a golden emoji" : `Find ${n} golden emojis`) },
    bedtime_stories: { label: "Bedtime stories finished", text: (n: number) => `Finish ${n} bedtime stories` },
    words_learned: { label: "Words learned", text: (n: number) => `Learn ${n} new words` },
} as const;
export type AchievementCondition = keyof typeof CONDITIONS;

export interface Achievement {
    badge_id: number;
    badge_key: string;
    name: string;
    description: string;
    image_url: string | null;
    color: string | null;
    rarity: AchievementRarity;
    unlock_condition: AchievementCondition;
    requirement_value: number;
    is_active: boolean;
    is_builtin: boolean;
    earned_by: number;
}

const data = <T,>(p: Promise<{ data: { data: T } }>) => p.then((r) => r.data.data);
const multipart = { headers: { "Content-Type": "multipart/form-data" } };

export const achievementsApi = {
    list: () => data<Achievement[]>(axios.get("/admin/badges")),
    get: (id: number) => data<Achievement>(axios.get(`/admin/badges/${id}`)),
    save: (id: number | null, form: FormData) =>
        data<Achievement>(id ? axios.put(`/admin/badges/${id}`, form, multipart) : axios.post("/admin/badges", form, multipart)),
    /** Children who already reached it (and don't own it yet): they get it the next time they open the app. */
    qualifying: (condition: AchievementCondition, count: number, badgeId: number | null) =>
        data<{ children: number }>(
            axios.get("/admin/badges/qualifying", { params: { condition, count, ...(badgeId ? { badge_id: badgeId } : {}) } }),
        ),
    toggle: (id: number) => data<Achievement>(axios.patch(`/admin/badges/${id}/toggle`)),
    remove: (id: number) => data<null>(axios.delete(`/admin/badges/${id}`)),
};

/** The app's medal colours (achievement_medal.dart). */
export const MEDAL_COLORS = ["#7B3FD6", "#12A5B5", "#2B6FEA", "#45A82A", "#E63A78", "#F2A516"];
const [PURPLE, TEAL, BLUE, GREEN, PINK, GOLD] = MEDAL_COLORS;

/** What the app draws when no colour is saved. */
const BUILTIN_COLORS: Record<string, string> = {
    first_story: PURPLE, bookworm: TEAL, story_explorer: BLUE, library_legend: GREEN, story_royalty: PINK,
    warm_up: PURPLE, week_hero: TEAL, two_week_star: BLUE, month_master: PINK, unstoppable: GOLD,
    little_author: PINK, story_maker: BLUE, sharp_mind: GREEN, quiz_whiz: PURPLE, curious_cat: TEAL,
    world_wanderer: GOLD, collector: PINK, super_collector: BLUE, lucky_star: PURPLE, sleepy_owl: BLUE, word_wizard: GOLD,
};
const SVG_ART = new Set(["warm_up", "curious_cat"]);

export const defaultColor = (key?: string) => BUILTIN_COLORS[key ?? ""] ?? PURPLE;

/** The picture the app ships for an achievement, mirrored in /public/achievements. */
export const defaultArt = (key?: string) =>
    key && key in BUILTIN_COLORS ? `/achievements/${key}.${SVG_ART.has(key) ? "svg" : "webp"}` : "/achievements/default.webp";

export const achievementArt = (a: Pick<Achievement, "badge_key" | "image_url">) => proxiedImage(a.image_url) ?? defaultArt(a.badge_key);
