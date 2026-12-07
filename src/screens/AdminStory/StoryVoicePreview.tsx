"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronDown, Headphones, Pause, Play } from "lucide-react";
import api from "@/lib/axiosConfiguration";
import { LanguageItem } from "@/types/LanguageTypes/languageTypes";

type Page = { storymedia_id: number; sort_order: number; content: string; audio_url?: string | null };

/**
 * Plays a library story's narration the way the app does: the page text and
 * recording of the chosen language. "Play story" reads on from page to page.
 */
export default function StoryVoicePreview({
    storyId,
    languages,
    pageIndex,
    onPageChange,
}: {
    storyId: number;
    languages: LanguageItem[];
    pageIndex: number;
    onPageChange: (index: number) => void;
}) {
    const [languageId, setLanguageId] = useState<number | "">("");
    const [pages, setPages] = useState<Page[]>([]);
    const [loading, setLoading] = useState(false);
    const [playingAll, setPlayingAll] = useState(false);
    const [playing, setPlaying] = useState(false);
    const audioRef = useRef<HTMLAudioElement | null>(null);
    // Read inside media events without re-running effects when it flips.
    const playingAllRef = useRef(false);
    const setReadingOn = (on: boolean) => {
        playingAllRef.current = on;
        setPlayingAll(on);
    };

    const load = useCallback(async () => {
        setLoading(true);
        try {
            const res = await api.get(`/admin-story/${storyId}`, { params: languageId ? { language_id: languageId } : {} });
            const media: Page[] = res.data.data.story.media ?? [];
            setPages([...media].sort((a, b) => a.sort_order - b.sort_order));
        } catch {
            setPages([]);
        } finally {
            setLoading(false);
        }
    }, [storyId, languageId]);

    useEffect(() => {
        const first = setTimeout(load, 0);
        return () => clearTimeout(first);
    }, [load]);

    const page = pages[pageIndex];
    const ready = pages.filter((p) => p.audio_url).length;

    // One audio element for the whole story: a new page only changes its source,
    // and "Play story" keeps reading from page to page.
    const src = page?.audio_url ?? "";
    useEffect(() => {
        const audio = audioRef.current;
        if (!audio || !src || !playingAllRef.current) return;
        audio.play().catch(() => setReadingOn(false));
    }, [src]);

    const playStory = () => {
        const audio = audioRef.current;
        if (playingAll) {
            audio?.pause();
            setReadingOn(false);
            return;
        }
        setReadingOn(true);
        if (audio && src) audio.play().catch(() => setReadingOn(false));
    };

    const onEnded = () => {
        if (!playingAllRef.current) return;
        if (pageIndex < pages.length - 1) onPageChange(pageIndex + 1);
        else setReadingOn(false);
    };

    return (
        <div className="rounded-xl border border-gray-100 bg-white p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                    <Headphones size={18} className="text-[#7C4DBE]" />
                    <div>
                        <p className="text-sm font-medium text-[#101828]">Listen like the app</p>
                        <p className="text-xs text-[#667085]">{loading ? "Loading..." : `${ready} of ${pages.length} pages have audio in this language`}</p>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    <div className="relative">
                        <select
                            value={languageId}
                            onChange={(e) => {
                                audioRef.current?.pause();
                                setReadingOn(false);
                                setLanguageId(e.target.value ? Number(e.target.value) : "");
                            }}
                            className="h-9 rounded-lg border border-gray-300 bg-white pl-3 pr-8 text-sm outline-none appearance-none focus:border-blue-500"
                        >
                            <option value="">English (original)</option>
                            {languages
                                .filter((l) => l.code !== "en")
                                .map((l) => (
                                    <option key={l.language_id} value={l.language_id}>
                                        {l.flag ? `${l.flag} ` : ""}
                                        {l.name}
                                    </option>
                                ))}
                        </select>
                        <ChevronDown size={14} className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-500" />
                    </div>
                    <button
                        type="button"
                        onClick={playStory}
                        disabled={!ready}
                        className="flex items-center gap-1.5 rounded-lg bg-[#7C4DBE] px-3 py-2 text-sm font-medium text-white hover:bg-[#6A3FAA] disabled:opacity-40"
                    >
                        {playingAll ? <Pause size={14} /> : <Play size={14} />}
                        {playingAll ? "Pause" : "Play story"}
                    </button>
                </div>
            </div>

            {page && (
                <div className="space-y-2">
                    {languageId !== "" && <p className="text-sm text-[#344054] leading-7 whitespace-pre-wrap">{page.content}</p>}
                    {!page.audio_url && <p className="text-xs text-amber-700">No audio for page {pageIndex + 1} in this language yet.</p>}
                    {playing && <p className="text-xs text-[#7C4DBE]">Playing page {pageIndex + 1}...</p>}
                </div>
            )}
            <audio
                ref={audioRef}
                src={src || undefined}
                controls
                preload="auto"
                onPlay={() => setPlaying(true)}
                onPause={() => setPlaying(false)}
                onEnded={onEnded}
                className={src ? "w-full" : "hidden"}
            />
        </div>
    );
}
