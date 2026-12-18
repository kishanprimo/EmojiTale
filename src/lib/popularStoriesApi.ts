import axios from "@/lib/axiosConfiguration";

/** Library and emoji stories ranked by how far people read them (backend: GET /api/admin/most-popular-stories). */

export type StoryType = "library" | "emoji";

export interface StoryLanguage {
    code: string;
    name: string;
    flag: string | null;
}

/** loved: most finish it. steady: average. weak_start: many leave at once. early: too few readers to judge. */
export type StoryVerdict = "loved" | "steady" | "weak_start" | "early";

export interface PopularStory {
    type: StoryType;
    id: number;
    title: string;
    cover_image: string | null;
    emojis: string[];
    author: string | null;
    user_id: number | null;
    /** Emoji stories only: the language it was created in. */
    written_in: StoryLanguage | null;
    languages: (StoryLanguage & { people: number; finished: number })[];
    verdict: StoryVerdict;
    /** 0-100: how far people read it on average. */
    score: number;
    /** Each person once, by their best read. */
    people: number;
    finished: number;
    partly: number;
    left_early: number;
    likes: number;
}

export interface PopularStories {
    data: { stories: PopularStory[]; languages: (StoryLanguage & { people: number })[] };
    meta: { page: number; limit: number; total: number; totalPages: number };
}

export interface StoryPages {
    people: number;
    /** Opened it in an app version that doesn't say how far they read. */
    unknown: number;
    finished: number;
    finished_pct: number;
    pages: { page: number; reached: number; reached_pct: number; left: number }[];
}

export const getStoryPages = (type: StoryType, id: number) =>
    axios.get<{ data: StoryPages }>(`/admin/most-popular-stories/${type}/${id}/pages`).then((r) => r.data.data);

export const getPopularStories = (params: { page: number; limit: number; type?: StoryType; language?: string }) =>
    axios.get<PopularStories>("/admin/most-popular-stories", { params }).then((r) => r.data);
