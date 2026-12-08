export type AiDraftStatus = "generating" | "ready" | "failed" | "used" | "discarded";

export interface AiDraftPage {
    text: string;
    /** What the illustrator should draw for this page. */
    picture: string;
}

export interface AiDraftStory {
    title: string;
    characters: { name: string; look: string }[];
    summary: { place: string; problem: string; solution: string; side_characters: string[] };
    cover_picture: string;
    pages: AiDraftPage[];
}

export interface AiDraftQuality {
    tone?: string;
    attempts?: number;
    hard?: string[];
    soft?: string[];
    /** The editor's verdict on the final text (read again after a kept revision). */
    review?: { pass: boolean; scores: Record<string, number>; problems: string[] } | "failed";
    /** What the editor found before the revision, when one was kept. */
    first_review?: { pass: boolean; scores: Record<string, number>; problems: string[] };
    revised?: number | "rejected" | null;
    /** Names from the topic the writer had to change, and the story's names instead. */
    renamed?: { from: string; reason: "overused" | "earlier_draft"; to: string[] }[];
    closest?: { title: string; score: number } | null;
    similarity_limit?: number;
    compared_with?: number;
    seconds?: number;
}

export interface AiDraft {
    draft_id: number;
    status: AiDraftStatus;
    topic: string | null;
    storycategory_id: number | null;
    age_band: string;
    page_count: number;
    title: string | null;
    story: AiDraftStory | null;
    quality: AiDraftQuality | null;
    error: string | null;
    model: string | null;
    cost_usd: number;
    adminstory_id: number | null;
    createdAt: string;
}

export interface AiTopicIdea {
    title: string;
    topic: string;
    why: string;
}

export interface AiOptions {
    age_bands: { key: string; label: string }[];
    default_age_band: string;
    tones: { key: string; label: string }[];
    pages: { min: number; max: number; default: number };
    elevenlabs: { configured: boolean; default_voice_id: string | null; model: string };
}

export interface ElevenLabsVoice {
    voice_id: string;
    name: string;
    category: string | null;
    labels: Record<string, string>;
    preview_url: string | null;
}

export interface ElevenLabsStatus {
    provider: "elevenlabs";
    configured: boolean;
    model: string;
    voice_id: string | null;
    story_provider: string;
    story_voice_id: string | null;
    voices: Record<string, string>;
    story_voices: Record<string, string> | null;
    languages: { code: string; voice_id: string; total: number; ready: number; missing_characters: number }[];
    running: boolean;
    translations_pending: number;
    total: number;
    ready: number;
    missing_characters: number;
}
