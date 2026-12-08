"use client";

import { ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { toast } from "react-hot-toast";
import { isAxiosError } from "axios";
import {
    ArrowLeft,
    AudioLines,
    BookOpen,
    Check,
    CheckCircle2,
    ChevronDown,
    ChevronUp,
    Languages,
    Loader2,
    Pencil,
    Play,
    RotateCcw,
    Save,
    Sparkles,
    Square,
    TriangleAlert,
} from "lucide-react";
import DashboardLayout from "@/layouts/DashboardLayout";
import api from "@/lib/axiosConfiguration";
import { ElevenLabsVoice } from "@/types/AdminStoryTypes/adminStoryAiTypes";
import { StudioLanguage, StudioOverview, StudioPage } from "@/types/AdminStoryTypes/storyStudioTypes";
import { RECOMMENDED_VOICES } from "./recommendedVoices";

const errorMessage = (error: unknown, fallback: string) =>
    (isAxiosError(error) && typeof error.response?.data?.message === "string" && error.response.data.message) || fallback;

// ── Voices (ElevenLabs) ───────────────────────────────────────────────────

/** A voice made for this language (ElevenLabs labels it with the language code). */
const speaks = (v: ElevenLabsVoice, code: string) => (v.labels?.language ?? "").toLowerCase().startsWith(code);

/** Voices ElevenLabs describes as story narrators: the best fit for bedtime stories. */
const storyteller = (v: ElevenLabsVoice) => /narrative|story/i.test(`${v.labels?.use_case ?? ""} ${v.labels?.descriptive ?? ""} ${v.name}`);

/** "George - Warm, Captivating Storyteller" plus gender/age, for the picker. */
const voiceLabel = (v: ElevenLabsVoice) => {
    const tags = [v.labels?.gender, v.labels?.age?.replace("_", " ")].filter(Boolean).join(", ");
    return tags ? `${v.name} (${tags})` : v.name;
};

/** A voice from the voices page (/voices, ElevenLabs Voice Library) the admin starred. */
interface LibraryPick {
    id: string;
    name: string;
    lang: string;
    gender?: string;
    age?: string;
    preview?: string;
}

/**
 * Favourites: the recommended kids' voices (see recommendedVoices.ts) plus the
 * admin's own ★ picks on /voices (ids in localStorage, details from that page).
 */
const loadLibraryPicks = async (): Promise<LibraryPick[]> => {
    let ids: string[] = [];
    try {
        ids = JSON.parse(localStorage.getItem("ev_picks") ?? "[]");
    } catch {
        ids = [];
    }
    if (!Array.isArray(ids)) ids = [];
    if (!localStorage.getItem("ev_picks_recommended_v1")) {
        ids = [...new Set([...ids, ...RECOMMENDED_VOICES.map((v) => v.id)])];
        localStorage.setItem("ev_picks", JSON.stringify(ids));
        localStorage.setItem("ev_picks_recommended_v1", "1");
    }
    const recommended: LibraryPick[] = RECOMMENDED_VOICES.map(({ id, name, lang, gender, age, preview }) => ({ id, name, lang, gender, age, preview }));
    const extra = ids.filter((id) => !recommended.some((r) => r.id === id));
    if (!extra.length) return recommended;
    const html = await fetch("/voices/index.html")
        .then((r) => r.text())
        .catch(() => "");
    const start = html.indexOf("const V=");
    const end = html.indexOf("];", start);
    if (start < 0 || end < 0) return recommended;
    const all = JSON.parse(html.slice(start + "const V=".length, end + 1)) as LibraryPick[];
    const wanted = new Set(extra);
    return [...recommended, ...all.filter((v) => wanted.has(v.id))];
};

const recommendedDefault = (code: string) => RECOMMENDED_VOICES.find((v) => v.lang === code && v.default)?.id;
const isRecommended = (id: string) => RECOMMENDED_VOICES.some((v) => v.id === id);

/** Plays a voice preview (some are served as text/plain, so the file is fetched and played as MP3). */
const playPreview = async (url: string): Promise<HTMLAudioElement> => {
    try {
        const res = await fetch(url);
        if (!res.ok) throw new Error(String(res.status));
        const served = res.headers.get("content-type") ?? "";
        const type = served.startsWith("audio/") ? served : "audio/mpeg";
        const audio = new Audio(URL.createObjectURL(new Blob([await res.arrayBuffer()], { type })));
        await audio.play();
        return audio;
    } catch {
        const audio = new Audio(url);
        await audio.play();
        return audio;
    }
};

const formatTime = (ms: number | null | undefined) => {
    if (!ms) return "0:00";
    const s = Math.round(ms / 1000);
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

const Badge = ({ tone, children }: { tone: "gray" | "blue" | "amber" | "green" | "red"; children: ReactNode }) => {
    const style = {
        gray: "bg-gray-100 text-gray-700",
        blue: "bg-blue-50 text-blue-700",
        amber: "bg-amber-50 text-amber-800",
        green: "bg-green-50 text-green-700",
        red: "bg-red-50 text-red-700",
    }[tone];
    return <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-medium ${style}`}>{children}</span>;
};

/** Where a language stands, in a word. */
const languageState = (l: StudioLanguage) => {
    if (l.is_source) return { tone: "green" as const, label: "Original" };
    if (!l.selected) return { tone: "gray" as const, label: "Old translator" };
    if (l.status === "translating") return { tone: "blue" as const, label: "Writing…" };
    if (l.status === "failed") return { tone: "red" as const, label: "Failed" };
    if (l.status === "selected") return { tone: "gray" as const, label: "Not written yet" };
    if (l.out_of_date) return { tone: "amber" as const, label: "English changed" };
    if (l.status === "edited") return { tone: "amber" as const, label: "Edited: accept it" };
    if (l.status === "review") return { tone: "amber" as const, label: "Needs a look" };
    if (l.accepted_current) return { tone: "green" as const, label: "Ready" };
    return { tone: "amber" as const, label: "Accept again" };
};

/** Enough rows to show the whole text without scrolling (long lines wrap at about [perLine] characters). */
const rowsFor = (text: string, perLine: number) =>
    Math.max(4, text.split("\n").reduce((n, line) => n + Math.max(1, Math.ceil(line.length / perLine)), 0) + 1);

const SCORE_NAMES: Record<string, string> = { natural: "natural", age_fit: "for kids", read_aloud: "read aloud", faithful: "same story", consistency: "consistent" };

// ── Page ──────────────────────────────────────────────────────────────────

/**
 * Story page: everything about one library story, top to bottom.
 *   Story      the English story (edit it on its own screen).
 *   Languages  every chosen language is written natively (not translated line by line) and checked;
 *              one that passes is live at once, one that does not waits for you to read and accept it.
 *   Audio      the free voice is made automatically; ElevenLabs is optional and costs credits you confirm.
 */
export default function StoryStudio({ id }: { id: number }) {
    const [overview, setOverview] = useState<StudioOverview | null>(null);
    const [loadError, setLoadError] = useState<string | null>(null);

    const load = useCallback(async () => {
        try {
            const res = await api.get(`/admin-story/${id}/studio`);
            setOverview(res.data.data);
            setLoadError(null);
        } catch (error) {
            setLoadError(errorMessage(error, "Could not load the story"));
        }
    }, [id]);

    useEffect(() => {
        const first = setTimeout(load, 0);
        return () => clearTimeout(first);
    }, [load]);

    // Keep refreshing while something runs in the background (writing languages, recording, free voice).
    const busy = !!overview?.languages.some(
        (l) =>
            l.status === "translating" ||
            l.audio?.status === "generating" ||
            (overview.provider === "openai" && l.free_audio.total > 0 && l.free_audio.ready < l.free_audio.total)
    );
    useEffect(() => {
        if (!busy) return;
        const timer = setInterval(load, 4000);
        return () => clearInterval(timer);
    }, [busy, load]);

    return (
        <DashboardLayout>
            <div className="mx-auto max-w-5xl space-y-5 p-1">
                <div className="flex items-center gap-3">
                    <Link
                        href="/admin-story/all"
                        className="flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-600 hover:bg-gray-50"
                        title="All stories"
                    >
                        <ArrowLeft size={16} />
                    </Link>
                    {overview?.cover_image && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={overview.cover_image} alt="" className="h-11 w-11 rounded-lg object-cover" />
                    )}
                    <div className="mr-auto min-w-0">
                        <p className="text-xs font-medium uppercase tracking-wide text-[#667085]">Story</p>
                        <h1 className="truncate text-lg font-semibold text-[#101828]">{overview?.title ?? "Loading…"}</h1>
                    </div>
                    {overview && <Badge tone={overview.is_active ? "green" : "gray"}>{overview.is_active ? "Live in the app" : "Hidden"}</Badge>}
                </div>

                {loadError && (
                    <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                        <TriangleAlert size={16} /> {loadError}
                    </div>
                )}

                {overview && (
                    <>
                        <Summary overview={overview} />
                        <StorySection overview={overview} />
                        <LanguagesSection storyId={id} overview={overview} reload={load} />
                        <AudioSection storyId={id} overview={overview} reload={load} />
                    </>
                )}
            </div>
        </DashboardLayout>
    );
}

/** One line on what is done and what still needs you. */
function Summary({ overview }: { overview: StudioOverview }) {
    const native = overview.languages.filter((l) => l.selected && !l.is_source);
    const writing = native.filter((l) => l.status === "translating").length;
    const needs = native.filter((l) => ["review", "edited", "failed"].includes(l.status ?? "") || l.out_of_date).length;
    const ready = native.filter((l) => l.accepted_current && !l.out_of_date).length;
    const todo = [
        writing && `${writing} language${writing > 1 ? "s" : ""} being written`,
        needs && `${needs} language${needs > 1 ? "s" : ""} need${needs > 1 ? "" : "s"} you`,
    ].filter(Boolean);
    return (
        <div
            className={`flex flex-wrap items-center gap-3 rounded-xl border p-4 ${
                todo.length ? "border-blue-200 bg-[#F5F8FF]" : "border-green-200 bg-green-50"
            }`}
        >
            {writing ? (
                <Loader2 size={18} className="animate-spin text-[#2563EB]" />
            ) : todo.length ? (
                <TriangleAlert size={18} className="text-[#2563EB]" />
            ) : (
                <CheckCircle2 size={20} className="text-green-600" />
            )}
            <div className="mr-auto">
                <p className={`text-sm font-semibold ${todo.length ? "text-[#1D4ED8]" : "text-green-800"}`}>
                    {todo.length ? todo.join(" · ") : "All done: everything is saved and live, there is nothing to publish"}
                </p>
                <p className="text-xs text-[#475467]">
                    {ready} of {native.length} languages ready · audio: {overview.provider === "elevenlabs" ? "ElevenLabs (free voice where it has none)" : "free voice"}
                </p>
            </div>
        </div>
    );
}

// ── 1. Story ──────────────────────────────────────────────────────────────

function StorySection({ overview }: { overview: StudioOverview }) {
    return (
        <section className="space-y-3 rounded-xl border border-gray-200 bg-white p-4">
            <div className="flex items-center gap-2">
                <BookOpen size={18} className="text-[#2563EB]" />
                <p className="mr-auto text-sm font-semibold text-[#101828]">1. Story · {overview.pages.length} pages in English</p>
                <Link
                    href={`/admin-story/edit/${overview.adminstory_id}`}
                    className="flex items-center gap-1.5 rounded-[10px] border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-[#344054] hover:bg-gray-50"
                >
                    <Pencil size={14} /> Edit story
                </Link>
            </div>
            <div className="flex gap-3 overflow-x-auto pb-1">
                {overview.pages.map((p, i) => (
                    <div key={p.storymedia_id} className="w-44 shrink-0 space-y-1.5">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        {p.image ? <img src={p.image} alt="" className="h-28 w-44 rounded-lg object-cover" /> : <div className="h-28 w-44 rounded-lg bg-gray-100" />}
                        <p className="text-[11px] font-medium text-[#667085]">Page {i + 1}</p>
                        <p className="line-clamp-3 text-xs leading-relaxed text-[#344054]">{p.text}</p>
                    </div>
                ))}
            </div>
            <p className="text-xs text-[#667085]">
                Changing the English later marks the languages “English changed”; update them below with one click.
            </p>
        </section>
    );
}

// ── 2. Languages ──────────────────────────────────────────────────────────

function LanguagesSection({ storyId, overview, reload }: { storyId: number; overview: StudioOverview; reload: () => Promise<void> }) {
    const [open, setOpen] = useState<string | null>(null);
    const [working, setWorking] = useState(false);
    const native = overview.languages.filter((l) => l.selected && !l.is_source);
    const outOfDate = native.filter((l) => l.out_of_date && l.status !== "translating");
    const unwritten = native.filter((l) => l.status === "selected" || l.status === "failed");
    const others = overview.languages.filter((l) => !l.selected);

    const write = async (codes: string[], force = false) => {
        setWorking(true);
        try {
            await api.post(`/admin-story/${storyId}/studio/translate`, { codes, force });
            toast.success(codes.length > 1 ? `Writing ${codes.length} languages` : "Writing it again");
            await reload();
        } catch (error) {
            toast.error(errorMessage(error, "Could not start writing"));
        } finally {
            setWorking(false);
        }
    };

    const choose = async (code: string, on: boolean) => {
        const name = overview.languages.find((l) => l.code === code)?.name ?? code;
        if (!on && !window.confirm(`Stop writing ${name} natively? Its text stays until the English changes; then the old translator takes it over.`)) return;
        const codes = native.map((l) => l.code).filter((c) => c !== code);
        if (on) codes.push(code);
        setWorking(true);
        try {
            await api.put(`/admin-story/${storyId}/studio/languages`, { codes });
            toast.success(on ? `Writing ${name}` : `${name} goes back to the old translator`);
            await reload();
        } catch (error) {
            toast.error(errorMessage(error, "Could not save the languages"));
        } finally {
            setWorking(false);
        }
    };

    return (
        <section className="space-y-3 rounded-xl border border-gray-200 bg-white p-4">
            <div className="flex items-center gap-2">
                <Languages size={18} className="text-[#2563EB]" />
                <p className="text-sm font-semibold text-[#101828]">2. Languages</p>
            </div>
            <p className="text-xs text-[#667085]">
                Each language is written fresh by a native storyteller (not translated line by line), then a native editor reads it and scores it.
                A language that passes is <b>Ready</b> and live at once. One that does not says <b>Needs a look</b>: read it, fix any line, and accept it.
                Until then the app shows it anyway, so nothing is ever missing.
            </p>

            {outOfDate.length > 0 && (
                <div className="flex flex-wrap items-center gap-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
                    <TriangleAlert size={16} />
                    <p className="mr-auto">
                        The English changed after {outOfDate.length} language{outOfDate.length > 1 ? "s were" : " was"} written. Writing again replaces any hand edits
                        (about ${(0.035 * outOfDate.length).toFixed(2)}).
                    </p>
                    <button
                        type="button"
                        disabled={working}
                        onClick={() => write(outOfDate.map((l) => l.code), true)}
                        className="flex items-center gap-1.5 rounded-[10px] bg-amber-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-amber-700 disabled:opacity-50"
                    >
                        <RotateCcw size={14} /> Update {outOfDate.length}
                    </button>
                </div>
            )}
            {unwritten.length > 0 && (
                <div className="flex flex-wrap items-center gap-3 rounded-lg border border-blue-200 bg-[#F5F8FF] p-3 text-sm text-[#1D4ED8]">
                    <Sparkles size={16} />
                    <p className="mr-auto">{unwritten.length} chosen language{unwritten.length > 1 ? "s are" : " is"} not written yet.</p>
                    <button
                        type="button"
                        disabled={working}
                        onClick={() => write(unwritten.map((l) => l.code))}
                        className="flex items-center gap-1.5 rounded-[10px] bg-[#2563EB] px-3 py-1.5 text-sm font-medium text-white hover:bg-[#1D4ED8] disabled:opacity-50"
                    >
                        Write {unwritten.length}
                    </button>
                </div>
            )}

            <div className="overflow-hidden rounded-lg border border-gray-200">
                {[...overview.languages.filter((l) => l.is_source), ...native].map((l) => {
                    const state = languageState(l);
                    const isOpen = open === l.code;
                    const scores = l.review?.scores;
                    return (
                        <div key={l.code} className="border-b border-gray-100 last:border-b-0">
                            <div className="flex flex-wrap items-center gap-3 px-3 py-2.5">
                                <p className="w-28 text-sm font-medium text-[#101828]">{l.name}</p>
                                <Badge tone={state.tone}>
                                    {l.status === "translating" && <Loader2 size={11} className="animate-spin" />}
                                    {state.label}
                                </Badge>
                                <p className="mr-auto truncate text-xs text-[#667085]">
                                    {l.is_source
                                        ? "The story as written"
                                        : l.status === "failed"
                                          ? l.error
                                          : scores
                                            ? Object.entries(scores)
                                                  .map(([k, v]) => `${SCORE_NAMES[k] ?? k} ${v}/5`)
                                                  .join(" · ")
                                            : ""}
                                </p>
                                {!l.is_source && l.status !== "translating" && (
                                    <button
                                        type="button"
                                        disabled={working}
                                        onClick={() => {
                                            if (window.confirm(`Write ${l.name} again from the English? This replaces its current text, hand edits included.`)) void write([l.code], true);
                                        }}
                                        className="flex items-center gap-1 px-1.5 py-1 text-xs font-medium text-[#475467] hover:underline disabled:opacity-50"
                                    >
                                        <RotateCcw size={12} /> Write again
                                    </button>
                                )}
                                {l.status !== "translating" && (
                                    <button
                                        type="button"
                                        onClick={() => setOpen(isOpen ? null : l.code)}
                                        className="flex items-center gap-1 rounded-lg border border-gray-300 bg-white px-2.5 py-1 text-xs font-medium text-[#344054] hover:bg-gray-50"
                                    >
                                        {isOpen ? <ChevronUp size={13} /> : <ChevronDown size={13} />} {l.is_source ? "Read" : "Read & edit"}
                                    </button>
                                )}
                                {!l.is_source && (
                                    <button
                                        type="button"
                                        disabled={working}
                                        onClick={() => choose(l.code, false)}
                                        title="Back to the old translator"
                                        className="px-1 text-xs text-[#98A2B3] hover:text-red-600 disabled:opacity-50"
                                    >
                                        Remove
                                    </button>
                                )}
                            </div>
                            {isOpen && <LanguageEditor storyId={storyId} lang={l} reload={reload} />}
                        </div>
                    );
                })}
            </div>

            {others.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#667085]">
                    <span>Still on the old translator:</span>
                    {others.map((l) => (
                        <button
                            key={l.code}
                            type="button"
                            disabled={working}
                            onClick={() => choose(l.code, true)}
                            className="rounded-full border border-gray-200 bg-white px-2.5 py-1 font-medium text-[#344054] hover:border-blue-300 hover:bg-[#F5F8FF] disabled:opacity-50"
                        >
                            + {l.name}
                        </button>
                    ))}
                </div>
            )}
        </section>
    );
}

/** One language's pages, the English beside them, the editor's notes, save and accept. */
function LanguageEditor({ storyId, lang, reload }: { storyId: number; lang: StudioLanguage; reload: () => Promise<void> }) {
    const [pages, setPages] = useState<StudioPage[] | null>(null);
    const [drafts, setDrafts] = useState<Record<number, string>>({});
    const [saving, setSaving] = useState(false);
    const [accepting, setAccepting] = useState(false);
    const isSource = lang.is_source;

    const loadPages = useCallback(async () => {
        try {
            const res = await api.get(`/admin-story/${storyId}/studio/languages/${lang.code}`);
            const list: StudioPage[] = res.data.data.pages;
            setPages(list);
            setDrafts(Object.fromEntries(list.map((p) => [p.storymedia_id, p.text])));
        } catch (error) {
            toast.error(errorMessage(error, "Could not load the pages"));
        }
    }, [storyId, lang.code]);

    useEffect(() => {
        const first = setTimeout(loadPages, 0);
        return () => clearTimeout(first);
    }, [loadPages, lang.status]);

    const changed = (pages ?? []).filter((p) => (drafts[p.storymedia_id] ?? "") !== p.text);
    const pageNumber = (storymedia_id: number) => (pages ?? []).findIndex((p) => p.storymedia_id === storymedia_id) + 1;
    const notes = (lang.review?.problems ?? []).filter((p) => p.issue);

    const save = async () => {
        setSaving(true);
        try {
            await api.put(`/admin-story/${storyId}/studio/languages/${lang.code}/pages`, {
                pages: changed.map((p) => ({ storymedia_id: p.storymedia_id, content: drafts[p.storymedia_id] ?? "" })),
            });
            toast.success(isSource ? "Saved: the other languages are now marked “English changed”" : "Saved");
            await Promise.all([loadPages(), reload()]);
        } catch (error) {
            toast.error(errorMessage(error, "Could not save"));
        } finally {
            setSaving(false);
        }
    };

    const accept = async () => {
        setAccepting(true);
        try {
            if (changed.length) await save();
            await api.post(`/admin-story/${storyId}/studio/languages/${lang.code}/accept`);
            toast.success(`${lang.name} is ready`);
            await reload();
        } catch (error) {
            toast.error(errorMessage(error, "Could not accept"));
        } finally {
            setAccepting(false);
        }
    };

    return (
        <div className="space-y-3 border-t border-gray-100 bg-[#FCFCFD] p-3">
            {notes.length > 0 && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                    <p className="mb-1 font-semibold">The editor&apos;s notes</p>
                    <ul className="list-disc space-y-0.5 pl-4">
                        {notes.map((n, i) => (
                            <li key={i}>
                                {pageNumber(n.page) > 0 && <b>Page {pageNumber(n.page)}: </b>}
                                {n.issue}
                                {n.severity === "major" ? " (important)" : ""}
                            </li>
                        ))}
                    </ul>
                </div>
            )}
            <div className="flex flex-wrap items-center justify-end gap-2">
                <button
                    type="button"
                    onClick={save}
                    disabled={saving || changed.length === 0}
                    className="flex items-center gap-1.5 rounded-[10px] border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-[#344054] hover:bg-gray-50 disabled:opacity-50"
                >
                    {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                    Save {changed.length ? `(${changed.length})` : ""}
                </button>
                {!isSource && (
                    <button
                        type="button"
                        onClick={accept}
                        disabled={accepting || !pages || (lang.accepted_current && !changed.length)}
                        className="flex items-center gap-1.5 rounded-[10px] bg-green-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-50"
                    >
                        {accepting ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
                        {lang.accepted_current && !changed.length ? "Ready" : "Looks good: accept"}
                    </button>
                )}
            </div>
            {!pages ? (
                <div className="flex items-center gap-2 p-4 text-sm text-[#667085]">
                    <Loader2 size={14} className="animate-spin" /> Loading pages…
                </div>
            ) : (
                <div className="space-y-3">
                    {pages.map((p, i) => (
                        <div key={p.storymedia_id} className="grid gap-3 rounded-lg border border-gray-100 bg-white p-3 md:grid-cols-[80px_1fr_1fr]">
                            <div className="flex flex-col items-center gap-1">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                {p.image ? <img src={p.image} alt="" className="h-20 w-20 rounded-lg object-cover" /> : <div className="h-20 w-20 rounded-lg bg-gray-100" />}
                                <span className="text-xs text-[#667085]">Page {i + 1}</span>
                            </div>
                            {!isSource && <p className="whitespace-pre-line rounded-lg bg-[#F9FAFB] p-2 text-sm text-[#475467]">{p.source}</p>}
                            <textarea
                                value={drafts[p.storymedia_id] ?? ""}
                                onChange={(e) => setDrafts((d) => ({ ...d, [p.storymedia_id]: e.target.value }))}
                                rows={rowsFor(drafts[p.storymedia_id] ?? "", isSource ? 110 : 52)}
                                dir={lang.code === "ar" ? "rtl" : "ltr"}
                                className={`w-full rounded-lg border p-2 text-[15px] leading-relaxed text-[#101828] outline-none focus:border-blue-500 ${
                                    isSource ? "md:col-span-2" : ""
                                } ${(drafts[p.storymedia_id] ?? "") !== p.text ? "border-amber-300 bg-amber-50/40" : "border-gray-300"}`}
                            />
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

// ── 3. Audio ──────────────────────────────────────────────────────────────

function AudioSection({ storyId, overview, reload }: { storyId: number; overview: StudioOverview; reload: () => Promise<void> }) {
    const [switching, setSwitching] = useState(false);
    const eleven = overview.provider === "elevenlabs";
    const spoken = overview.languages.filter((l) => l.selected);

    const setProvider = async (provider: "openai" | "elevenlabs") => {
        if (provider === overview.provider) return;
        if (provider === "openai" && !window.confirm("Use the free voice for this story? The ElevenLabs recordings are kept: switch back any time at no cost.")) return;
        setSwitching(true);
        try {
            await api.put(`/admin-story/${storyId}/studio/provider`, { provider });
            await reload();
        } catch (error) {
            toast.error(errorMessage(error, "Could not change the audio"));
        } finally {
            setSwitching(false);
        }
    };

    const option = (value: "openai" | "elevenlabs", title: string, text: string) => (
        <button
            type="button"
            disabled={switching}
            onClick={() => setProvider(value)}
            className={`flex-1 rounded-xl border p-3 text-left transition disabled:opacity-60 ${
                overview.provider === value ? "border-[#2563EB] bg-[#F5F8FF] ring-2 ring-blue-100" : "border-gray-200 bg-white hover:bg-gray-50"
            }`}
        >
            <p className="flex items-center gap-2 text-sm font-semibold text-[#101828]">
                <span className={`h-3.5 w-3.5 rounded-full border-2 ${overview.provider === value ? "border-[#2563EB] bg-[#2563EB]" : "border-gray-300"}`} />
                {title}
            </p>
            <p className="mt-1 text-xs text-[#667085]">{text}</p>
        </button>
    );

    return (
        <section className="space-y-3 rounded-xl border border-gray-200 bg-white p-4">
            <div className="flex items-center gap-2">
                <AudioLines size={18} className="text-[#2563EB]" />
                <p className="text-sm font-semibold text-[#101828]">3. Audio</p>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
                {option("openai", "Free voice", "Made automatically for every language, page by page. Re-made by itself when a text changes. No cost to confirm.")}
                {option(
                    "elevenlabs",
                    "ElevenLabs voices",
                    "A chosen voice per language, the whole story as one recording. Paid per character: you see the cost and confirm. Never re-records by itself."
                )}
            </div>

            <div className="flex flex-wrap gap-2">
                {spoken.map((l) => (
                    <Badge key={l.code} tone={l.free_audio.ready >= l.free_audio.total ? "green" : "blue"}>
                        {l.free_audio.ready < l.free_audio.total && <Loader2 size={11} className="animate-spin" />}
                        {l.name}: free voice {l.free_audio.ready}/{l.free_audio.total}
                    </Badge>
                ))}
            </div>

            {eleven && <ElevenLabsVoices storyId={storyId} overview={overview} reload={reload} />}
        </section>
    );
}

function ElevenLabsVoices({ storyId, overview, reload }: { storyId: number; overview: StudioOverview; reload: () => Promise<void> }) {
    const spoken = useMemo(() => overview.languages.filter((l) => l.selected), [overview]);
    const [voices, setVoices] = useState<ElevenLabsVoice[]>([]);
    const [voicesError, setVoicesError] = useState<string | null>(null);
    const [libraryPicks, setLibraryPicks] = useState<LibraryPick[]>([]);
    const [picks, setPicks] = useState<Record<string, string | null>>(() =>
        Object.fromEntries(spoken.map((l) => [l.code, l.voice_id ?? recommendedDefault(l.code) ?? null]))
    );
    const [saving, setSaving] = useState(false);
    const [previewing, setPreviewing] = useState<string | null>(null);
    const [confirming, setConfirming] = useState(false);
    const [checked, setChecked] = useState(false);
    const [starting, setStarting] = useState(false);
    const [listening, setListening] = useState<string | null>(null);
    const audioRef = useRef<HTMLAudioElement | null>(null);

    useEffect(() => {
        loadLibraryPicks()
            .then(setLibraryPicks)
            .catch(() => setLibraryPicks([]));
        api.get("/admin-story/ai/voices", { params: { filter: "all" } })
            .then((res) => setVoices(res.data.data.voices ?? []))
            .catch((error) => setVoicesError(errorMessage(error, "Could not load the ElevenLabs voices")));
        return () => audioRef.current?.pause();
    }, []);

    const unsaved = spoken.filter((l) => (picks[l.code] ?? null) !== (l.voice_id ?? null));
    const pending = overview.pending_audio;
    const nameOf = (code: string) => overview.languages.find((l) => l.code === code)?.name ?? code;

    const preview = (voiceId: string) => {
        if (previewing === voiceId) {
            audioRef.current?.pause();
            setPreviewing(null);
            return;
        }
        const url = voices.find((v) => v.voice_id === voiceId)?.preview_url ?? libraryPicks.find((p) => p.id === voiceId)?.preview;
        if (!url) return toast.error("This voice has no preview");
        audioRef.current?.pause();
        setPreviewing(voiceId);
        void playPreview(url)
            .then((audio) => {
                audioRef.current = audio;
                audio.onended = () => setPreviewing(null);
            })
            .catch(() => {
                setPreviewing(null);
                toast.error("Could not play the preview");
            });
    };

    const saveVoices = async () => {
        setSaving(true);
        try {
            await api.put(`/admin-story/${storyId}/studio/voices`, { voices: Object.fromEntries(unsaved.map((l) => [l.code, picks[l.code] ?? null])) });
            toast.success("Voices saved");
            await reload();
        } catch (error) {
            toast.error(errorMessage(error, "Could not save the voices"));
        } finally {
            setSaving(false);
        }
    };

    const record = async () => {
        setStarting(true);
        try {
            await api.post(`/admin-story/${storyId}/studio/audio`, { confirm: true });
            toast.success("Recording started");
            setConfirming(false);
            setChecked(false);
            await reload();
        } catch (error) {
            toast.error(errorMessage(error, "Could not start the recording"));
        } finally {
            setStarting(false);
        }
    };

    const pickIds = new Set(libraryPicks.map((p) => p.id));

    return (
        <div className="space-y-3">
            {!overview.configured && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
                    No ElevenLabs key yet.{" "}
                    <Link href="/admin-story/elevenlabs" className="font-medium underline">
                        Add it here
                    </Link>{" "}
                    (with a step-by-step guide).
                </div>
            )}
            <p className="text-right text-xs text-[#667085]">
                <Link href="/admin-story/elevenlabs" className="underline hover:text-[#2563EB]">
                    ElevenLabs key and credits
                </Link>
            </p>
            {voicesError && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                    {voicesError}. The ★ favourites below still work.
                </div>
            )}
            <div className="overflow-hidden rounded-lg border border-gray-200">
                {spoken.map((l) => {
                    const voiceId = picks[l.code] ?? "";
                    const native = l.is_source ? [] : voices.filter((v) => speaks(v, l.code) && !pickIds.has(v.voice_id));
                    const tellers = voices.filter((v) => !native.includes(v) && !pickIds.has(v.voice_id) && storyteller(v));
                    const rest = voices.filter((v) => !native.includes(v) && !pickIds.has(v.voice_id) && !storyteller(v));
                    const picksHere = [
                        ...libraryPicks.filter((p) => p.lang === l.code && p.id === recommendedDefault(l.code)),
                        ...libraryPicks.filter((p) => p.lang === l.code && p.id !== recommendedDefault(l.code)),
                        ...libraryPicks.filter((p) => p.lang !== l.code),
                    ];
                    const known = voices.some((v) => v.voice_id === voiceId) || pickIds.has(voiceId);
                    const a = l.audio;
                    const ready = l.is_source || (l.accepted_current && !l.out_of_date);
                    return (
                        <div key={l.code} className="border-b border-gray-100 last:border-b-0">
                            <div className="flex flex-wrap items-center gap-3 px-3 py-2.5">
                                <p className="w-28 text-sm font-medium text-[#101828]">{l.name}</p>
                                <div className="relative min-w-[230px] flex-1">
                                    <select
                                        value={voiceId}
                                        onChange={(e) => setPicks((p) => ({ ...p, [l.code]: e.target.value || null }))}
                                        className="h-9 w-full appearance-none rounded-lg border border-gray-300 bg-white pl-3 pr-8 text-sm text-[#101828] outline-none focus:border-blue-500"
                                    >
                                        <option value="">Free voice only</option>
                                        {!known && voiceId && <option value={voiceId}>{voiceId}</option>}
                                        {picksHere.length > 0 && (
                                            <optgroup label="★ Favourites for kids">
                                                {picksHere.map((p) => (
                                                    <option key={`pick-${p.id}`} value={p.id}>
                                                        {p.id === recommendedDefault(l.code) ? "Best: " : p.lang === l.code ? "★ " : ""}
                                                        {p.name} ({[p.lang?.toUpperCase(), p.gender, p.age].filter(Boolean).join(", ")})
                                                        {!isRecommended(p.id) ? " · your pick" : ""}
                                                    </option>
                                                ))}
                                            </optgroup>
                                        )}
                                        {native.length > 0 && (
                                            <optgroup label={`Made for ${l.name}`}>
                                                {native.map((v) => (
                                                    <option key={v.voice_id} value={v.voice_id}>
                                                        {voiceLabel(v)}
                                                    </option>
                                                ))}
                                            </optgroup>
                                        )}
                                        {tellers.length > 0 && (
                                            <optgroup label="Storytellers">
                                                {tellers.map((v) => (
                                                    <option key={v.voice_id} value={v.voice_id}>
                                                        {voiceLabel(v)}
                                                    </option>
                                                ))}
                                            </optgroup>
                                        )}
                                        {rest.length > 0 && (
                                            <optgroup label="Other voices">
                                                {rest.map((v) => (
                                                    <option key={v.voice_id} value={v.voice_id}>
                                                        {voiceLabel(v)}
                                                    </option>
                                                ))}
                                            </optgroup>
                                        )}
                                    </select>
                                    <ChevronDown size={14} className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-500" />
                                </div>
                                <button
                                    type="button"
                                    onClick={() => voiceId && preview(voiceId)}
                                    disabled={!voiceId}
                                    title="Hear this voice"
                                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-gray-300 bg-white text-gray-600 hover:bg-gray-50 disabled:opacity-40"
                                >
                                    {previewing === voiceId ? <Square size={14} /> : <Play size={14} />}
                                </button>
                                <div className="flex w-44 justify-end">
                                    {!l.voice_id ? (
                                        <Badge tone="gray">Free voice</Badge>
                                    ) : !ready ? (
                                        <Badge tone="amber">Language needs a look first</Badge>
                                    ) : a?.status === "generating" ? (
                                        <Badge tone="blue">
                                            <Loader2 size={11} className="animate-spin" /> Recording…
                                        </Badge>
                                    ) : a?.status === "failed" ? (
                                        <Badge tone="red">Failed</Badge>
                                    ) : a?.status === "ready" && a.current ? (
                                        <button type="button" onClick={() => setListening(listening === l.code ? null : l.code)}>
                                            <Badge tone="green">
                                                <Check size={11} /> {formatTime(a.duration_ms)} · listen
                                            </Badge>
                                        </button>
                                    ) : a?.status === "ready" ? (
                                        <Badge tone="amber">Text changed: record again</Badge>
                                    ) : (
                                        <Badge tone="gray">Not recorded</Badge>
                                    )}
                                </div>
                            </div>
                            {a?.status === "failed" && <p className="px-3 pb-2 text-xs text-red-700">{a.error}</p>}
                            {listening === l.code && a?.url && (
                                <div className="px-3 pb-3">
                                    <TrackPlayer url={a.url} offsets={a.page_offsets ?? []} durationMs={a.duration_ms} />
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>

            {unsaved.length > 0 && (
                <div className="flex justify-end">
                    <button
                        type="button"
                        onClick={saveVoices}
                        disabled={saving}
                        className="flex items-center gap-2 rounded-[10px] bg-[#2563EB] px-4 py-2 text-sm font-medium text-white hover:bg-[#1D4ED8] disabled:opacity-50"
                    >
                        {saving && <Loader2 size={14} className="animate-spin" />}
                        Save {unsaved.length} voice{unsaved.length > 1 ? "s" : ""}
                    </button>
                </div>
            )}

            {!unsaved.length && pending.pending.length > 0 && !confirming && (
                <div className="flex items-center justify-end gap-3">
                    <p className="text-xs text-[#667085]">Until recorded, these languages play in the free voice.</p>
                    <button
                        type="button"
                        onClick={() => setConfirming(true)}
                        className="rounded-[10px] bg-[#2563EB] px-4 py-2 text-sm font-medium text-white hover:bg-[#1D4ED8]"
                    >
                        Record {pending.pending.length} language{pending.pending.length > 1 ? "s" : ""}
                    </button>
                </div>
            )}
            {confirming && (
                <div className="space-y-3 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                    <p className="font-semibold">Confirm the ElevenLabs recording ({overview.model})</p>
                    <ul className="list-disc space-y-1 pl-5 text-[13px]">
                        {pending.pending.map((p) => (
                            <li key={p.code}>
                                {nameOf(p.code)}: {p.characters.toLocaleString()} characters
                            </li>
                        ))}
                        <li className="font-medium">About {pending.characters.toLocaleString()} characters of ElevenLabs credit in total.</li>
                        <li>If a text changes later, that language plays in the free voice until you record it again here.</li>
                    </ul>
                    <label className="flex items-center gap-2 text-[13px]">
                        <input type="checkbox" checked={checked} onChange={(e) => setChecked(e.target.checked)} className="h-4 w-4" />I have read these languages and I
                        am happy with the text.
                    </label>
                    <div className="flex justify-end gap-2">
                        <button type="button" onClick={() => setConfirming(false)} className="px-3 py-2 text-sm font-medium text-gray-600 hover:underline">
                            Cancel
                        </button>
                        <button
                            type="button"
                            disabled={!checked || starting}
                            onClick={record}
                            className="flex items-center gap-2 rounded-[10px] bg-[#2563EB] px-4 py-2 text-sm font-medium text-white hover:bg-[#1D4ED8] disabled:opacity-50"
                        >
                            {starting && <Loader2 size={14} className="animate-spin" />}
                            Confirm and record
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}

/** The recording with a button per page, to check each page starts where it should. */
function TrackPlayer({ url, offsets, durationMs }: { url: string; offsets: number[]; durationMs: number | null }) {
    const ref = useRef<HTMLAudioElement | null>(null);
    const [now, setNow] = useState(0);
    const page = offsets.reduce((p, o, i) => (now * 1000 >= o ? i : p), 0);
    return (
        <div className="space-y-2">
            <audio ref={ref} src={url} controls preload="metadata" className="w-full" onTimeUpdate={(e) => setNow(e.currentTarget.currentTime)} />
            <div className="flex flex-wrap gap-1.5">
                {offsets.map((o, i) => (
                    <button
                        key={i}
                        type="button"
                        onClick={() => {
                            if (!ref.current) return;
                            ref.current.currentTime = o / 1000;
                            void ref.current.play();
                        }}
                        className={`rounded-md border px-2 py-1 text-xs ${i === page && now > 0 ? "border-[#2563EB] bg-[#F5F8FF] text-[#1D4ED8]" : "border-gray-200 text-[#475467] hover:bg-gray-50"}`}
                        title={formatTime(o)}
                    >
                        Page {i + 1}
                    </button>
                ))}
                <span className="ml-auto self-center text-xs text-[#667085]">{formatTime(durationMs)}</span>
            </div>
        </div>
    );
}
