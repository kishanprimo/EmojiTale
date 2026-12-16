/** Story page: story → languages (told natively by the localizer) → audio (free voice / ElevenLabs). */

export type StudioLanguageStatus = "selected" | "manual" | "translating" | "review" | "edited" | "accepted" | "failed";

export interface StudioAudio {
    status: "generating" | "ready" | "failed";
    error: string | null;
    url: string | null;
    duration_ms: number | null;
    page_offsets: number[] | null;
    characters: number;
    /** Made from the current text and voice. */
    current: boolean;
}

export interface StudioReviewProblem {
    page: number;
    severity: "major" | "minor";
    issue: string;
    line: string;
    rewrite: string;
}

/** The localizer's verdict on a language. */
export interface StudioReview {
    pass: boolean;
    scores: Record<string, number> | null;
    problems: StudioReviewProblem[];
    checks: string[];
    rounds: number;
    cost_usd: number;
    at: string;
}

export interface StudioLanguage {
    code: string;
    name: string;
    /** English: the story as written. */
    is_source: boolean;
    /** Told by the localizer (otherwise the old line-by-line translator keeps it). */
    selected: boolean;
    /** The admin writes it (missing on older servers); AI only does when asked to. */
    by_hand?: boolean;
    voice_id: string | null;
    status: StudioLanguageStatus | null;
    error: string | null;
    review: StudioReview | null;
    /** The English changed since this language was written. */
    out_of_date: boolean;
    pages_total: number;
    pages_translated: number;
    accepted_current: boolean;
    characters: number;
    free_audio: { ready: number; total: number };
    audio: StudioAudio | null;
}

export interface StudioOverview {
    adminstory_id: number;
    title: string;
    cover_image: string;
    is_active: boolean;
    pages: { storymedia_id: number; image: string; text: string }[];
    provider: "openai" | "elevenlabs";
    /** The free voice is being recorded right now (missing on older servers). */
    free_voice_running?: boolean;
    /** A free-voice recording was cut off (e.g. a restart) and waits for a new confirmation. */
    free_voice_paused?: boolean;
    configured: boolean;
    model: string;
    languages: StudioLanguage[];
    pending_audio: {
        pending: { code: string; voice_id: string; characters: number }[];
        characters: number;
        not_ready: string[];
    };
    /** Free-voice languages with pages not recorded yet: recorded only after the admin confirms. */
    pending_free_audio?: {
        pending: { code: string; pages: number; characters: number }[];
        characters: number;
        not_ready: string[];
    };
}

export interface StudioPage {
    storymedia_id: number;
    sort_order: number;
    image: string;
    source: string;
    text: string;
}
