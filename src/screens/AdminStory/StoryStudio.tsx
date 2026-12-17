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
    PenLine,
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

/** The language a voice was made for ("pt" for "pt-BR"), from its ElevenLabs label; null if unlabelled. */
const voiceLang = (v: ElevenLabsVoice) => (v.labels?.language ?? "").toLowerCase().split(/[-_]/)[0] || null;

/** A voice made for this language. Not `verified_languages`: nearly every voice lists many there. */
const speaks = (v: ElevenLabsVoice, code: string) => voiceLang(v) === code;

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
    // Plain hex so the five states stay distinct (the gray/blue scales are plum-tinted globally).
    const style = {
        gray: "bg-[#F3F1F7] text-[#5C566B]",
        blue: "bg-[#E8F1FC] text-[#2C5C9E]",
        amber: "bg-[#FFF3DC] text-[#8A5300]",
        green: "bg-[#E9F6EE] text-[#21794A]",
        red: "bg-[#FDF1F3] text-[#C8324A]",
    }[tone];
    return <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${style}`}>{children}</span>;
};

/** Section heading of the studio: step number, icon, title and one line under it. */
const StepTitle = ({ n, icon, title, sub }: { n: number; icon: ReactNode; title: string; sub?: string }) => (
    <div className="flex min-w-0 items-center gap-3">
        <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] bg-[#F1ECFA] text-[#6A3DB0]">
            {icon}
            <span className="absolute -right-1.5 -top-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#6A3DB0] px-1 text-[11px] font-semibold text-white ring-2 ring-white">
                {n}
            </span>
        </span>
        <div className="min-w-0">
            <h2 className="et-section-title">{title}</h2>
            {sub ? <p className="et-section-sub">{sub}</p> : null}
        </div>
    </div>
);

/** Where a language stands, in a word. */
const languageState = (l: StudioLanguage) => {
    if (l.is_source) return { tone: "green" as const, label: "Original" };
    if (!l.selected) return { tone: "gray" as const, label: "Old translator" };
    if (l.status === "translating") return { tone: "blue" as const, label: "Writing…" };
    if (l.status === "failed") return { tone: "red" as const, label: "Failed" };
    if (l.status === "selected") return { tone: "gray" as const, label: "Not written yet" };
    if (l.status === "manual") return { tone: "amber" as const, label: "Waiting for your text" };
    if (l.by_hand && l.status === "edited" && l.pages_translated < l.pages_total)
        return { tone: "amber" as const, label: `${l.pages_translated} of ${l.pages_total} pages written` };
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
 *   Languages  every chosen language is written by AI or by hand, as the admin picks when adding it.
 *              AI writes natively (not translated line by line) and is checked;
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
    const busy =
        overview?.free_voice_running === true ||
        !!overview?.languages.some((l) => l.status === "translating" || l.audio?.status === "generating");
    useEffect(() => {
        if (!busy) return;
        const timer = setInterval(load, 4000);
        return () => clearInterval(timer);
    }, [busy, load]);

    return (
        <DashboardLayout>
            <div className="et-page">
              <div className="max-w-5xl space-y-6">
                <Link
                    href="/admin-story/all"
                    className="inline-flex items-center gap-1.5 text-[13.5px] font-medium text-[#6C6580] hover:text-[#552F92]"
                    title="All stories"
                >
                    <ArrowLeft size={15} /> Story library
                </Link>
                <div className="flex flex-wrap items-center gap-4">
                    {overview?.cover_image && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={overview.cover_image} alt="" className="h-20 w-20 rounded-[16px] border border-[#EFEBF4] object-cover shadow-[0_1px_2px_rgb(42_31_61/0.06)]" />
                    )}
                    <div className="mr-auto min-w-0">
                        <p className="text-[13px] font-medium text-[#8A8399]">Story studio</p>
                        <h1 className="et-title truncate">{overview?.title ?? "Loading…"}</h1>
                    </div>
                    {overview && <Badge tone={overview.is_active ? "green" : "gray"}>{overview.is_active ? "Live in the app" : "Hidden"}</Badge>}
                </div>

                {loadError && (
                    <div className="flex items-center gap-2 rounded-[14px] border border-[#F1C9D0] bg-[#FDF1F3] px-4 py-3 text-sm text-[#A9263C]">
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
            </div>
        </DashboardLayout>
    );
}

/** One line on what is done and what still needs you. */
function Summary({ overview }: { overview: StudioOverview }) {
    const native = overview.languages.filter((l) => l.selected && !l.is_source);
    const writing = native.filter((l) => l.status === "translating").length;
    const needs = native.filter((l) => ["review", "manual", "edited", "failed"].includes(l.status ?? "") || l.out_of_date).length;
    const ready = native.filter((l) => l.accepted_current && !l.out_of_date).length;
    const todo = [
        writing && `${writing} language${writing > 1 ? "s" : ""} being written`,
        needs && `${needs} language${needs > 1 ? "s" : ""} need${needs > 1 ? "" : "s"} you`,
    ].filter(Boolean);
    return (
        <div
            className={`flex flex-wrap items-center gap-4 rounded-[16px] border px-5 py-4 ${
                todo.length ? "border-[#DCCFF2] bg-[#F6F2FC]" : "border-[#CBE8D6] bg-[#F1FAF4]"
            }`}
        >
            {writing ? (
                <Loader2 size={18} className="animate-spin text-[#6A3DB0]" />
            ) : todo.length ? (
                <TriangleAlert size={18} className="text-[#6A3DB0]" />
            ) : (
                <CheckCircle2 size={20} className="text-[#21794A]" />
            )}
            <div className="mr-auto">
                <p className={`font-[family-name:var(--font-display)] text-[14.5px] font-semibold ${todo.length ? "text-[#552F92]" : "text-[#1B6440]"}`}>
                    {todo.length ? todo.join(" · ") : "All done: everything is saved and live, there is nothing to publish"}
                </p>
                <p className="mt-0.5 text-[13px] text-[#544C66]">
                    {ready} of {native.length} languages ready · audio: {overview.provider === "elevenlabs" ? "ElevenLabs (free voice where it has none)" : "free voice"}
                </p>
            </div>
        </div>
    );
}

// ── 1. Story ──────────────────────────────────────────────────────────────

function StorySection({ overview }: { overview: StudioOverview }) {
    return (
        <section className="et-panel">
            <div className="et-panel-head">
                <StepTitle n={1} icon={<BookOpen size={16} />} title="Story" sub={`${overview.pages.length} pages in English`} />
                <Link
                    href={`/admin-story/edit/${overview.adminstory_id}`}
                    className="et-btn et-btn-sm et-btn-secondary"
                >
                    <Pencil size={14} /> Edit story
                </Link>
            </div>
            <div className="et-panel-body space-y-4">
            <div className="-mx-1 flex gap-4 overflow-x-auto px-1 pb-2">
                {overview.pages.map((p, i) => (
                    <div key={p.storymedia_id} className="w-56 shrink-0 space-y-2">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        {p.image ? <img src={p.image} alt="" className="aspect-[4/3] w-56 rounded-[14px] border border-[#EFEBF4] object-cover" /> : <div className="et-well aspect-[4/3] w-56" />}
                        <p className="text-[12.5px] font-semibold text-[#8A8399]">Page {i + 1}</p>
                        <p className="line-clamp-4 text-[14px] leading-[1.6] text-[#3E3650]">{p.text}</p>
                    </div>
                ))}
            </div>
            <p className="et-help">
                Changing the English later marks the languages “English changed”; update them below with one click.
            </p>
            </div>
        </section>
    );
}

// ── 2. Languages ──────────────────────────────────────────────────────────

function LanguagesSection({ storyId, overview, reload }: { storyId: number; overview: StudioOverview; reload: () => Promise<void> }) {
    const [open, setOpen] = useState<string | null>(null);
    const [working, setWorking] = useState(false);
    /** The language being added: the admin still has to say who writes it. */
    const [adding, setAdding] = useState<string | null>(null);
    /** The open editor holds text that is not saved yet. */
    const unsavedRef = useRef(false);
    const onUnsaved = useCallback((unsaved: boolean) => {
        unsavedRef.current = unsaved;
    }, []);
    const show = (code: string | null) => {
        if (unsavedRef.current && !window.confirm("Your last changes are not saved. Close without saving them?")) return;
        unsavedRef.current = false;
        setOpen(code);
    };
    const native = overview.languages.filter((l) => l.selected && !l.is_source);
    const changed = native.filter((l) => l.out_of_date && l.status !== "translating");
    // Text written by hand is never replaced in bulk.
    const outOfDate = changed.filter((l) => !l.by_hand);
    const outOfDateByHand = changed.filter((l) => l.by_hand);
    const unwritten = native.filter((l) => l.status === "selected" || l.status === "failed");
    const others = overview.languages.filter((l) => !l.selected);
    const addingLanguage = others.find((l) => l.code === adding);

    const write = async (codes: string[], force = false) => {
        setWorking(true);
        try {
            await api.post(`/admin-story/${storyId}/studio/translate`, { codes, force });
            toast.success(codes.length > 1 ? `Writing ${codes.length} languages` : "Writing it with AI");
            await reload();
        } catch (error) {
            toast.error(errorMessage(error, "Could not start writing"));
        } finally {
            setWorking(false);
        }
    };

    const choose = async (code: string, on: boolean, mode: "ai" | "manual" = "ai") => {
        const name = overview.languages.find((l) => l.code === code)?.name ?? code;
        if (!on && !window.confirm(`Remove ${name} from this story page? Its text stays until the English changes; then the old translator takes it over.`)) return;
        const codes = native.map((l) => l.code).filter((c) => c !== code);
        if (on) codes.push(code);
        setWorking(true);
        try {
            await api.put(`/admin-story/${storyId}/studio/languages`, { codes, ...(on ? { mode } : {}) });
            toast.success(!on ? `${name} goes back to the old translator` : mode === "manual" ? `${name} added: write it below` : `Writing ${name} with AI`);
            setAdding(null);
            await reload();
            if (on && mode === "manual") show(code);
            if (!on && open === code) {
                unsavedRef.current = false;
                setOpen(null);
            }
        } catch (error) {
            toast.error(errorMessage(error, "Could not save the languages"));
        } finally {
            setWorking(false);
        }
    };

    return (
        <section className="et-panel">
            <div className="et-panel-head">
                <StepTitle n={2} icon={<Languages size={16} />} title="Languages" sub="Written by AI or by you" />
            </div>
            <div className="et-panel-body space-y-4">
            <p className="max-w-[80ch] text-[14px] leading-relaxed text-[#544C66]">
                You choose how each language is written. <b>AI</b> tells it fresh like a native storyteller, then checks and scores it: one that passes is
                live at once, one that does not says <b>Needs a look</b>. <b>By hand</b>, you type every page next to the English and accept it when it is
                done. Saved pages show in the app straight away; pages without text show in English.
            </p>

            {outOfDate.length > 0 && (
                <div className="flex flex-wrap items-center gap-3 rounded-[14px] border border-[#F3DDB0] bg-[#FFF8EA] px-4 py-3 text-sm text-[#5E3C00]">
                    <TriangleAlert size={16} className="shrink-0 text-[#B86E00]" />
                    <p className="mr-auto">
                        The English changed after {outOfDate.length} language{outOfDate.length > 1 ? "s were" : " was"} written. Writing again replaces any hand edits
                        (about ${(0.035 * outOfDate.length).toFixed(2)}).
                    </p>
                    <button
                        type="button"
                        disabled={working}
                        onClick={() => write(outOfDate.map((l) => l.code), true)}
                        className="et-btn et-btn-sm bg-[#B86E00] text-white hover:bg-[#965900]"
                    >
                        <RotateCcw size={14} /> Update {outOfDate.length}
                    </button>
                </div>
            )}
            {outOfDateByHand.length > 0 && (
                <div className="flex items-center gap-3 rounded-[14px] border border-[#F3DDB0] bg-[#FFF8EA] px-4 py-3 text-sm text-[#5E3C00]">
                    <TriangleAlert size={16} className="shrink-0 text-[#B86E00]" />
                    <p>
                        The English changed after you wrote {outOfDateByHand.map((l) => l.name).join(", ")}. Open it, fix what changed and accept it again.
                    </p>
                </div>
            )}
            {unwritten.length > 0 && (
                <div className="flex flex-wrap items-center gap-3 rounded-[14px] border border-[#DCCFF2] bg-[#F6F2FC] px-4 py-3 text-sm text-[#552F92]">
                    <Sparkles size={16} className="shrink-0" />
                    <p className="mr-auto">{unwritten.length} chosen language{unwritten.length > 1 ? "s are" : " is"} not written yet.</p>
                    <button
                        type="button"
                        disabled={working}
                        onClick={() => write(unwritten.map((l) => l.code))}
                        className="et-btn et-btn-sm et-btn-primary"
                    >
                        Write {unwritten.length} with AI
                    </button>
                </div>
            )}

            <div className="overflow-hidden rounded-[16px] border border-[#E8E4EF]">
                {[...overview.languages.filter((l) => l.is_source), ...native].map((l) => {
                    const state = languageState(l);
                    const isOpen = open === l.code;
                    const scores = l.review?.scores;
                    return (
                        <div key={l.code} className="border-b border-[#F2EFF6] last:border-b-0">
                            <div className={`flex flex-wrap items-center gap-3 px-4 py-3 ${isOpen ? "bg-[#FAF8FC]" : ""}`}>
                                <p className="w-28 font-[family-name:var(--font-display)] text-[14px] font-semibold text-[#221A30]">{l.name}</p>
                                <Badge tone={state.tone}>
                                    {l.status === "translating" && <Loader2 size={11} className="animate-spin" />}
                                    {state.label}
                                </Badge>
                                <p className="mr-auto min-w-0 truncate text-[13px] text-[#6C6580]">
                                    {l.is_source
                                        ? "The story as written"
                                        : l.status === "failed"
                                          ? l.error
                                          : scores
                                            ? Object.entries(scores)
                                                  .map(([k, v]) => `${SCORE_NAMES[k] ?? k} ${v}/5`)
                                                  .join(" · ")
                                            : l.by_hand
                                              ? "Written by hand"
                                              : ""}
                                </p>
                                {!l.is_source && l.status !== "translating" && (
                                    <button
                                        type="button"
                                        disabled={working}
                                        onClick={() => {
                                            const ask = l.by_hand
                                                ? `Let AI write ${l.name}? This replaces everything written by hand.`
                                                : `Write ${l.name} again from the English? This replaces its current text, hand edits included.`;
                                            if (!window.confirm(ask)) return;
                                            unsavedRef.current = false;
                                            void write([l.code], true);
                                        }}
                                        className="et-btn et-btn-sm bg-transparent px-2 text-[#544C66] hover:bg-[#F1ECFA] hover:text-[#552F92]"
                                    >
                                        {l.by_hand || l.status === "selected" ? <Sparkles size={13} /> : <RotateCcw size={13} />}
                                        {l.by_hand || l.status === "selected" ? "Write with AI" : "Write again"}
                                    </button>
                                )}
                                {l.status !== "translating" && (
                                    <button
                                        type="button"
                                        onClick={() => show(isOpen ? null : l.code)}
                                        aria-expanded={isOpen}
                                        className="et-btn et-btn-sm et-btn-secondary"
                                    >
                                        {isOpen ? <ChevronUp size={13} /> : <ChevronDown size={13} />} {l.is_source ? "Read" : l.status === "manual" || l.status === "selected" ? "Write it" : "Read & edit"}
                                    </button>
                                )}
                                {!l.is_source && (
                                    <button
                                        type="button"
                                        disabled={working}
                                        onClick={() => choose(l.code, false)}
                                        title="Back to the old translator"
                                        className="et-btn et-btn-sm bg-transparent px-2 text-[#8A8399] hover:bg-[#FDF1F3] hover:text-[#C8324A]"
                                    >
                                        Remove
                                    </button>
                                )}
                            </div>
                            {isOpen && l.status !== "translating" && <LanguageEditor storyId={storyId} lang={l} reload={reload} onUnsaved={onUnsaved} />}
                        </div>
                    );
                })}
            </div>

            {others.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 text-[13px] text-[#6C6580]">
                    <span className="mr-1">Still on the old translator:</span>
                    {others.map((l) => (
                        <button
                            key={l.code}
                            type="button"
                            disabled={working}
                            onClick={() => setAdding(adding === l.code ? null : l.code)}
                            aria-pressed={adding === l.code}
                            className={`rounded-full border px-3 py-1 font-medium transition-colors disabled:opacity-50 ${
                                adding === l.code
                                    ? "border-[#6A3DB0] bg-[#F6F2FC] text-[#552F92]"
                                    : "border-[#E8E4EF] bg-white text-[#3E3650] hover:border-[#C9BFDB] hover:bg-[#F6F2FC]"
                            }`}
                        >
                            + {l.name}
                        </button>
                    ))}
                </div>
            )}

            {addingLanguage && (
                <div className="flex flex-wrap items-center gap-3 rounded-[14px] border border-[#DCCFF2] bg-[#F6F2FC] px-4 py-3">
                    <p className="mr-auto text-sm font-medium text-[#552F92]">Who writes {addingLanguage.name}?</p>
                    <button
                        type="button"
                        disabled={working}
                        onClick={() => choose(addingLanguage.code, true, "ai")}
                        className="et-btn et-btn-sm et-btn-secondary"
                    >
                        <Sparkles size={14} /> Write with AI (about $0.04)
                    </button>
                    <button
                        type="button"
                        disabled={working}
                        onClick={() => choose(addingLanguage.code, true, "manual")}
                        className="et-btn et-btn-sm et-btn-secondary"
                    >
                        <PenLine size={14} /> Write it myself
                    </button>
                    <button
                        type="button"
                        disabled={working}
                        onClick={() => setAdding(null)}
                        className="et-btn et-btn-sm bg-transparent px-2 text-[#544C66] hover:bg-[#F1ECFA]"
                    >
                        Cancel
                    </button>
                </div>
            )}
            </div>
        </section>
    );
}

/** One language's pages, the English beside them, the editor's notes, save and accept. */
function LanguageEditor({
    storyId,
    lang,
    reload,
    onUnsaved,
}: {
    storyId: number;
    lang: StudioLanguage;
    reload: () => Promise<void>;
    onUnsaved: (unsaved: boolean) => void;
}) {
    const [pages, setPages] = useState<StudioPage[] | null>(null);
    const [drafts, setDrafts] = useState<Record<number, string>>({});
    /** The title in this language, beside the English one (null: an older server that does not send it). */
    const [title, setTitle] = useState<{ source: string; saved: string; draft: string } | null>(null);
    const [saving, setSaving] = useState(false);
    const [accepting, setAccepting] = useState(false);
    const isSource = lang.is_source;

    const loadPages = useCallback(async () => {
        try {
            const res = await api.get(`/admin-story/${storyId}/studio/languages/${lang.code}`);
            const { pages: list, title: saved, source_title: source } = res.data.data as { pages: StudioPage[]; title?: string; source_title?: string };
            setPages(list);
            setTitle(saved === undefined ? null : { source: source ?? "", saved, draft: saved });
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
    const titleChanged = !isSource && !!title && title.draft.trim() !== title.saved && title.draft.trim() !== "";
    const changes = changed.length + (titleChanged ? 1 : 0);
    const pageNumber = (storymedia_id: number) => (pages ?? []).findIndex((p) => p.storymedia_id === storymedia_id) + 1;
    const notes = (lang.review?.problems ?? []).filter((p) => p.issue);

    // Typed pages are not lost by accident: closing the editor or the tab asks first.
    const unsaved = changes > 0;
    useEffect(() => {
        onUnsaved(unsaved);
        if (!unsaved) return;
        const warn = (e: BeforeUnloadEvent) => e.preventDefault();
        window.addEventListener("beforeunload", warn);
        return () => window.removeEventListener("beforeunload", warn);
    }, [unsaved, onUnsaved]);

    const save = async (): Promise<boolean> => {
        setSaving(true);
        try {
            await api.put(`/admin-story/${storyId}/studio/languages/${lang.code}/pages`, {
                pages: changed.map((p) => ({ storymedia_id: p.storymedia_id, content: drafts[p.storymedia_id] ?? "" })),
                ...(titleChanged && title ? { title: title.draft.trim() } : {}),
            });
            toast.success(isSource ? "Saved: the other languages are now marked “English changed”" : "Saved");
            await Promise.all([loadPages(), reload()]);
            return true;
        } catch (error) {
            toast.error(errorMessage(error, "Could not save"));
            return false;
        } finally {
            setSaving(false);
        }
    };

    const accept = async () => {
        if (lang.by_hand && title?.source && !title.draft.trim()) return toast.error(`Write the ${lang.name} title first`);
        setAccepting(true);
        try {
            if (changes && !(await save())) return;
            await api.post(`/admin-story/${storyId}/studio/languages/${lang.code}/accept`);
            toast.success(`${lang.name} is ready`);
            await reload();
        } catch (error) {
            toast.error(errorMessage(error, "Could not accept"));
        } finally {
            setAccepting(false);
        }
    };

    const upToDate = lang.accepted_current && !lang.out_of_date && !changes;

    return (
        <div className="space-y-4 border-t border-[#EFEBF4] bg-[#FAF8FC] p-4">
            {notes.length > 0 && (
                <div className="rounded-[14px] border border-[#F3DDB0] bg-[#FFF8EA] px-4 py-3 text-[13.5px] text-[#5E3C00]">
                    <p className="mb-1.5 font-[family-name:var(--font-display)] font-semibold text-[#3F2800]">The editor&apos;s notes</p>
                    <ul className="list-disc space-y-1 pl-4 leading-relaxed">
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
                    disabled={saving || changes === 0}
                    className="et-btn et-btn-sm et-btn-secondary"
                >
                    {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                    Save {changes ? `(${changes})` : ""}
                </button>
                {!isSource && (
                    <button
                        type="button"
                        onClick={accept}
                        disabled={accepting || saving || !pages || upToDate}
                        className="et-btn et-btn-sm bg-[#21794A] text-white hover:bg-[#1B6440]"
                    >
                        {accepting ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
                        {upToDate ? "Ready" : "Looks good: accept"}
                    </button>
                )}
            </div>
            {!pages ? (
                <div className="flex items-center gap-2 p-4 text-sm text-[#6C6580]">
                    <Loader2 size={14} className="animate-spin text-[#6A3DB0]" /> Loading pages…
                </div>
            ) : (
                <div className="space-y-3">
                    {!isSource && title && (
                        <div className="grid items-center gap-4 rounded-[16px] border border-[#EFEBF4] bg-white p-4 md:grid-cols-[120px_1fr_1fr]">
                            <label htmlFor={`title-${lang.code}`} className="text-[12.5px] font-semibold text-[#8A8399]">
                                Title
                            </label>
                            <p className="rounded-[12px] bg-[#FAF8FC] px-3.5 py-2.5 text-[15px] text-[#544C66]">{title.source}</p>
                            <input
                                id={`title-${lang.code}`}
                                value={title.draft}
                                maxLength={200}
                                placeholder={`The title in ${lang.name}`}
                                onChange={(e) => setTitle({ ...title, draft: e.target.value })}
                                dir={lang.code === "ar" ? "rtl" : "ltr"}
                                className={`w-full rounded-[12px] border px-3.5 py-2.5 text-[15px] text-[#221A30] outline-none transition-colors focus:border-[#6A3DB0] focus:ring-4 focus:ring-[#F1ECFA] ${
                                    titleChanged ? "border-[#E9B54F] bg-[#FFFBF2]" : "border-[#DED8E8]"
                                }`}
                            />
                        </div>
                    )}
                    {pages.map((p, i) => (
                        <div key={p.storymedia_id} className="grid gap-4 rounded-[16px] border border-[#EFEBF4] bg-white p-4 md:grid-cols-[120px_1fr_1fr]">
                            <div className="flex flex-col items-start gap-1.5">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                {p.image ? <img src={p.image} alt="" className="aspect-square w-[120px] rounded-[14px] border border-[#EFEBF4] object-cover" /> : <div className="et-well aspect-square w-[120px]" />}
                                <span className="text-[12.5px] font-semibold text-[#8A8399]">Page {i + 1}</span>
                            </div>
                            {!isSource && <p className="whitespace-pre-line rounded-[12px] bg-[#FAF8FC] px-3.5 py-3 text-[15px] leading-[1.7] text-[#544C66]">{p.source}</p>}
                            <textarea
                                value={drafts[p.storymedia_id] ?? ""}
                                onChange={(e) => setDrafts((d) => ({ ...d, [p.storymedia_id]: e.target.value }))}
                                placeholder={isSource ? undefined : `Page ${i + 1} in ${lang.name}`}
                                rows={rowsFor(drafts[p.storymedia_id] ?? "", isSource ? 110 : 52)}
                                dir={lang.code === "ar" ? "rtl" : "ltr"}
                                className={`w-full rounded-[12px] border px-3.5 py-3 text-[15px] leading-[1.7] text-[#221A30] outline-none transition-colors focus:border-[#6A3DB0] focus:ring-4 focus:ring-[#F1ECFA] ${
                                    isSource ? "md:col-span-2" : ""
                                } ${(drafts[p.storymedia_id] ?? "") !== p.text ? "border-[#E9B54F] bg-[#FFFBF2]" : "border-[#DED8E8]"}`}
                            />
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

// ── 3. Audio ──────────────────────────────────────────────────────────────

/**
 * One voice per language: the free voice or an ElevenLabs voice. Nothing is recorded by itself
 * (not on create, edit, translate or accept): the admin ticks the languages and confirms.
 */
function AudioSection({ storyId, overview, reload }: { storyId: number; overview: StudioOverview; reload: () => Promise<void> }) {
    const spoken = useMemo(() => overview.languages.filter((l) => l.selected), [overview]);
    const [voices, setVoices] = useState<ElevenLabsVoice[]>([]);
    const [voicesError, setVoicesError] = useState<string | null>(null);
    const [libraryPicks, setLibraryPicks] = useState<LibraryPick[]>([]);
    // A language without a saved voice starts on the free voice (no paid default is picked for the admin).
    const [picks, setPicks] = useState<Record<string, string | null>>({});
    const [saving, setSaving] = useState(false);
    const [previewing, setPreviewing] = useState<string | null>(null);
    const [confirming, setConfirming] = useState(false);
    const [checked, setChecked] = useState(false);
    /** The pending items the admin ticked: "eleven:en", "free:hi". */
    const [chosen, setChosen] = useState<string[]>([]);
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

    /** The voice picked here, else the saved one (a language added since the page opened keeps its saved voice). */
    const pickOf = (l: StudioLanguage) => (l.code in picks ? picks[l.code] ?? null : l.voice_id ?? null);

    const running = overview.free_voice_running === true;
    const unsaved = spoken.filter((l) => pickOf(l) !== (l.voice_id ?? null));
    const nameOf = (code: string) => overview.languages.find((l) => l.code === code)?.name ?? code;

    const elevenPending = overview.pending_audio.pending;
    const freePending = overview.pending_free_audio?.pending ?? [];
    const notReady = [...new Set([...overview.pending_audio.not_ready, ...(overview.pending_free_audio?.not_ready ?? [])])];
    // A language recording right now is not "not recorded yet", and can't be confirmed twice.
    const recordingNow = new Set(overview.languages.filter((l) => l.voice_id && l.audio?.status === "generating").map((l) => l.code));
    const items = [
        ...elevenPending.filter((p) => !recordingNow.has(p.code)).map((p) => ({ key: `eleven:${p.code}`, code: p.code, kind: "eleven" as const, characters: p.characters, pages: 0 })),
        ...freePending.map((p) => ({ key: `free:${p.code}`, code: p.code, kind: "free" as const, characters: p.characters, pages: p.pages })),
    ];
    // ElevenLabs can't be ticked without a key on the server.
    const canTick = (item: (typeof items)[number]) => item.kind === "free" || overview.configured;
    const ticked = items.filter((i) => chosen.includes(i.key) && canTick(i));
    const tickedEleven = ticked.filter((i) => i.kind === "eleven");
    const tickedFree = ticked.filter((i) => i.kind === "free");
    const toggle = (key: string) => setChosen((c) => (c.includes(key) ? c.filter((x) => x !== key) : [...c, key]));
    const openConfirm = () => {
        setChosen(items.filter(canTick).map((i) => i.key));
        setChecked(false);
        setConfirming(true);
    };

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
            await api.put(`/admin-story/${storyId}/studio/voices`, { voices: Object.fromEntries(unsaved.map((l) => [l.code, pickOf(l)])) });
            toast.success("Voices saved. Nothing is recorded until you confirm.");
            setConfirming(false);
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
            await api.post(`/admin-story/${storyId}/studio/audio`, {
                confirm: true,
                languages: tickedEleven.map((i) => i.code),
                free_languages: tickedFree.map((i) => i.code),
            });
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
    /** The language a picked voice is made for, when we know it (account voice label or favourite list). */
    const langOfVoice = (id: string): string | null => {
        const v = voices.find((x) => x.voice_id === id);
        if (v) return voiceLang(v);
        return libraryPicks.find((p) => p.id === id)?.lang?.toLowerCase() ?? null;
    };
    const nameOfVoice = (id: string) => voices.find((x) => x.voice_id === id)?.name ?? libraryPicks.find((p) => p.id === id)?.name ?? id;
    /** Languages whose picked voice was made for another language: those can't be saved. */
    const wrongLanguage = spoken.filter((l) => {
        const id = pickOf(l);
        const lang = id ? langOfVoice(id) : null;
        return !!lang && lang !== l.code;
    });
    const wantsEleven = spoken.some((l) => pickOf(l));

    return (
        <section className="et-panel">
            <div className="et-panel-head">
                <StepTitle n={3} icon={<AudioLines size={16} />} title="Audio" sub="Pick a voice for each language. Nothing is recorded until you confirm." />
            </div>
            <div className="et-panel-body space-y-4">
                <div className="flex flex-col gap-3 sm:flex-row">
                    <div className="flex-1 rounded-[16px] border border-[#E8E4EF] bg-white p-4">
                        <p className="font-[family-name:var(--font-display)] text-[14.5px] font-semibold text-[#221A30]">Free voice</p>
                        <p className="mt-1.5 text-[13px] leading-relaxed text-[#6C6580]">Page by page. A few cents per language, recorded when you confirm.</p>
                    </div>
                    <div className="flex-1 rounded-[16px] border border-[#E8E4EF] bg-white p-4">
                        <p className="font-[family-name:var(--font-display)] text-[14.5px] font-semibold text-[#221A30]">ElevenLabs voice</p>
                        <p className="mt-1.5 text-[13px] leading-relaxed text-[#6C6580]">
                            The whole story as one recording. Paid per character: you see the cost and confirm.
                        </p>
                    </div>
                </div>

                {wantsEleven && !overview.configured && (
                    <div className="rounded-[14px] border border-[#F3DDB0] bg-[#FFF8EA] px-4 py-3 text-sm text-[#5E3C00]">
                        No ElevenLabs key yet.{" "}
                        <Link href="/admin-story/elevenlabs" className="font-medium underline">
                            Add it here
                        </Link>{" "}
                        (with a step-by-step guide).
                    </div>
                )}
                <p className="text-right text-[13px] text-[#6C6580]">
                    <Link href="/admin-story/elevenlabs" className="font-medium underline decoration-[#C9BFDB] underline-offset-2 hover:text-[#6A3DB0]">
                        ElevenLabs key and credits
                    </Link>
                </p>
                {voicesError && overview.configured && (
                    <div className="rounded-[14px] border border-[#F3DDB0] bg-[#FFF8EA] px-4 py-3 text-[13px] text-[#5E3C00]">
                        {voicesError}. The ★ favourites below still work.
                    </div>
                )}

                <div className="overflow-hidden rounded-[16px] border border-[#E8E4EF]">
                    {spoken.map((l) => {
                        const voiceId = pickOf(l) ?? "";
                        // Only voices made for this language: an English voice never reads German, a German one never Arabic.
                        const native = voices
                            .filter((v) => speaks(v, l.code) && !pickIds.has(v.voice_id))
                            .sort((x, y) => Number(storyteller(y)) - Number(storyteller(x)));
                        const picksHere = [
                            ...libraryPicks.filter((p) => p.lang === l.code && p.id === recommendedDefault(l.code)),
                            ...libraryPicks.filter((p) => p.lang === l.code && p.id !== recommendedDefault(l.code)),
                        ];
                        const offered = native.some((v) => v.voice_id === voiceId) || picksHere.some((p) => p.id === voiceId);
                        const pickedLang = voiceId ? langOfVoice(voiceId) : null;
                        const wrong = !!pickedLang && pickedLang !== l.code;
                        const a = l.audio;
                        const ready = l.is_source || (l.accepted_current && !l.out_of_date);
                        const freeDone = l.free_audio.total > 0 && l.free_audio.ready >= l.free_audio.total;
                        const freeWaiting = freePending.some((p) => p.code === l.code);
                        return (
                            <div key={l.code} className="border-b border-[#F2EFF6] last:border-b-0">
                                <div className="flex flex-wrap items-center gap-3 px-4 py-3">
                                    <p className="w-28 font-[family-name:var(--font-display)] text-[14px] font-semibold text-[#221A30]">{l.name}</p>
                                    <div className="min-w-[230px] flex-1">
                                        <select
                                            value={voiceId}
                                            onChange={(e) => setPicks((p) => ({ ...p, [l.code]: e.target.value || null }))}
                                            aria-label={`${l.name} voice`}
                                            className="et-select !min-h-[38px] !py-1.5 text-[13.5px]"
                                        >
                                            <option value="">Free voice</option>
                                            {!offered && voiceId && (
                                                <option value={voiceId}>
                                                    ⚠ {nameOfVoice(voiceId)} · {wrong ? `${pickedLang!.toUpperCase()} voice, wrong language` : "language not checked"}
                                                </option>
                                            )}
                                            {picksHere.length > 0 && (
                                                <optgroup label={`★ ElevenLabs favourites for kids · ${l.name}`}>
                                                    {picksHere.map((p) => (
                                                        <option key={`pick-${p.id}`} value={p.id}>
                                                            {p.id === recommendedDefault(l.code) ? "Best: " : "★ "}
                                                            {p.name} ({[p.lang?.toUpperCase(), p.gender, p.age].filter(Boolean).join(", ")})
                                                            {!isRecommended(p.id) ? " · your pick" : ""}
                                                        </option>
                                                    ))}
                                                </optgroup>
                                            )}
                                            {native.length > 0 && (
                                                <optgroup label={`ElevenLabs · made for ${l.name}`}>
                                                    {native.map((v) => (
                                                        <option key={v.voice_id} value={v.voice_id}>
                                                            {voiceLabel(v)}
                                                        </option>
                                                    ))}
                                                </optgroup>
                                            )}
                                        </select>
                                        {wrong && (
                                            <p className="mt-1 text-[12.5px] font-medium text-[#C8324A]">
                                                {nameOfVoice(voiceId)} is a {pickedLang!.toUpperCase()} voice. Pick a voice made for {l.name}.
                                            </p>
                                        )}
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => voiceId && preview(voiceId)}
                                        disabled={!voiceId}
                                        title="Hear this voice"
                                        aria-label="Hear this voice"
                                        className="et-icon-btn border border-[#DED8E8] disabled:opacity-40"
                                    >
                                        {previewing === voiceId ? <Square size={14} /> : <Play size={14} />}
                                    </button>
                                    <div className="flex w-48 justify-end">
                                        {!l.voice_id ? (
                                            freeDone ? (
                                                <Badge tone="green">
                                                    <Check size={11} /> Free voice {l.free_audio.ready}/{l.free_audio.total}
                                                </Badge>
                                            ) : !ready ? (
                                                <Badge tone="amber">Language needs a look first</Badge>
                                            ) : running && freeWaiting ? (
                                                <Badge tone="blue">
                                                    <Loader2 size={11} className="animate-spin" /> Recording free voice…
                                                </Badge>
                                            ) : (
                                                <Badge tone="gray">
                                                    Free voice: not recorded {l.free_audio.ready > 0 ? `(${l.free_audio.ready}/${l.free_audio.total})` : ""}
                                                </Badge>
                                            )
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
                                            <Badge tone="gray">ElevenLabs: not recorded</Badge>
                                        )}
                                    </div>
                                </div>
                                {l.voice_id && a?.status === "failed" && <p className="px-4 pb-3 text-[13px] text-[#C8324A]">{a.error}</p>}
                                {listening === l.code && a?.url && (
                                    <div className="px-4 pb-4">
                                        <TrackPlayer url={a.url} offsets={a.page_offsets ?? []} durationMs={a.duration_ms} />
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>

                {overview.free_voice_paused && !running && (
                    <div className="rounded-[14px] border border-[#F3DDB0] bg-[#FFF8EA] px-4 py-3 text-[13px] text-[#5E3C00]">
                        A free-voice recording stopped before every page was made (for example the server restarted). It does not restart by itself:
                        confirm it again below.
                    </div>
                )}
                {notReady.length > 0 && (
                    <p className="text-[13px] text-[#6C6580]">
                        {notReady.map(nameOf).join(", ")}: accept the text under Languages first, then it can be recorded.
                    </p>
                )}

                {unsaved.length > 0 && (
                    <div className="flex flex-wrap items-center justify-end gap-3">
                        <p className="text-[13px] text-[#6C6580]">Saving the voices records nothing.</p>
                        <button
                            type="button"
                            onClick={saveVoices}
                            disabled={saving || wrongLanguage.length > 0}
                            title={wrongLanguage.length ? `Fix the voice for ${wrongLanguage.map((l) => l.name).join(", ")} first` : undefined}
                            className="et-btn et-btn-primary"
                        >
                            {saving && <Loader2 size={14} className="animate-spin" />}
                            Save {unsaved.length} voice{unsaved.length > 1 ? "s" : ""}
                        </button>
                    </div>
                )}

                {!unsaved.length && items.length > 0 && !confirming && (
                    <div className="flex flex-wrap items-center justify-end gap-3">
                        <p className="text-[13px] text-[#6C6580]">Not recorded yet: {[...new Set(items.map((i) => nameOf(i.code)))].join(", ")}.</p>
                        <button type="button" onClick={openConfirm} className="et-btn et-btn-primary">
                            <AudioLines size={14} /> Record audio ({items.length})
                        </button>
                    </div>
                )}
                {confirming && !unsaved.length && (
                    <div className="space-y-3 rounded-[14px] border border-[#F3DDB0] bg-[#FFF8EA] p-4 text-sm text-[#5E3C00]">
                        <p className="font-[family-name:var(--font-display)] font-semibold text-[#3F2800]">Confirm the recording</p>
                        <div className="flex items-center justify-between gap-3 text-[13px]">
                            <span>Tick what to record now. Nothing else is recorded, now or later, without asking you.</span>
                            {items.length > 1 && (
                                <button
                                    type="button"
                                    onClick={() => setChosen(ticked.length === items.filter(canTick).length ? [] : items.filter(canTick).map((i) => i.key))}
                                    className="shrink-0 font-medium underline decoration-[#E0C58F] underline-offset-2"
                                >
                                    {ticked.length === items.filter(canTick).length ? "Untick all" : "Tick all"}
                                </button>
                            )}
                        </div>
                        <div className="space-y-1.5">
                            {items.map((item) => (
                                <label
                                    key={item.key}
                                    className={`flex items-center gap-2.5 rounded-[10px] border border-[#F0DFBC] bg-white px-3 py-2 text-[13px] text-[#3F2800] ${
                                        canTick(item) ? "cursor-pointer" : "opacity-50"
                                    }`}
                                >
                                    <input
                                        type="checkbox"
                                        checked={chosen.includes(item.key) && canTick(item)}
                                        disabled={!canTick(item)}
                                        onChange={() => toggle(item.key)}
                                        className="h-4 w-4 accent-[#6A3DB0]"
                                    />
                                    <span className="font-medium">{nameOf(item.code)}</span>
                                    {item.kind === "eleven" ? <Badge tone="blue">ElevenLabs · {overview.model}</Badge> : <Badge tone="gray">Free voice</Badge>}
                                    <span className="ml-auto tabular-nums text-[#8A6A2E]">
                                        {item.kind === "eleven"
                                            ? canTick(item)
                                                ? `${item.characters.toLocaleString()} characters`
                                                : "add the ElevenLabs key first"
                                            : `${item.pages} page${item.pages === 1 ? "" : "s"} · ${item.characters.toLocaleString()} characters`}
                                    </span>
                                </label>
                            ))}
                        </div>
                        <ul className="list-disc space-y-1 pl-5 text-[13px]">
                            {tickedEleven.length > 0 && (
                                <li className="font-medium">
                                    About {tickedEleven.reduce((n, i) => n + i.characters, 0).toLocaleString()} characters of ElevenLabs credit for {tickedEleven.length}{" "}
                                    language{tickedEleven.length === 1 ? "" : "s"}.
                                </li>
                            )}
                            {tickedFree.length > 0 && (
                                <li>
                                    Free voice: {tickedFree.reduce((n, i) => n + i.pages, 0)} page{tickedFree.reduce((n, i) => n + i.pages, 0) === 1 ? "" : "s"} in{" "}
                                    {tickedFree.length} language{tickedFree.length === 1 ? "" : "s"} (OpenAI, a few cents).
                                </li>
                            )}
                            <li>If a text changes later, that language is not re-recorded by itself: it shows here again to confirm.</li>
                        </ul>
                        <label className="flex items-center gap-2 text-[13px]">
                            <input type="checkbox" checked={checked} onChange={(e) => setChecked(e.target.checked)} className="h-4 w-4 accent-[#6A3DB0]" />I have
                            read the ticked languages and I am happy with the text and voices.
                        </label>
                        <div className="flex justify-end gap-2">
                            <button type="button" onClick={() => setConfirming(false)} className="et-btn et-btn-secondary">
                                Cancel
                            </button>
                            <button type="button" disabled={!checked || starting || !ticked.length} onClick={record} className="et-btn et-btn-primary">
                                {starting && <Loader2 size={14} className="animate-spin" />}
                                Yes, record {ticked.length} item{ticked.length === 1 ? "" : "s"}
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </section>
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
                        className={`rounded-full border px-2.5 py-1 text-[12.5px] font-medium transition-colors ${i === page && now > 0 ? "border-[#6A3DB0] bg-[#F6F2FC] text-[#552F92]" : "border-[#E8E4EF] bg-white text-[#544C66] hover:bg-[#FAF8FC]"}`}
                        title={formatTime(o)}
                    >
                        Page {i + 1}
                    </button>
                ))}
                <span className="ml-auto self-center text-[13px] tabular-nums text-[#6C6580]">{formatTime(durationMs)}</span>
            </div>
        </div>
    );
}
