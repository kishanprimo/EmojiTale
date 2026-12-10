"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Headphones, Pause, Play } from "lucide-react";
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
        <div className="rounded-[16px] border border-[#E8E4EF] bg-white p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-4">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[#F1ECFA] text-[#6A3DB0]">
                        <Headphones size={18} />
                    </span>
                    <div>
                        <p className="font-[family-name:var(--font-display)] text-[14.5px] font-semibold text-[#221A30]">Listen like the app</p>
                        <p className="mt-0.5 text-[13px] text-[#6C6580]">{loading ? "Loading..." : `${ready} of ${pages.length} pages have audio in this language`}</p>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    <div>
                        <select
                            value={languageId}
                            onChange={(e) => {
                                audioRef.current?.pause();
                                setReadingOn(false);
                                setLanguageId(e.target.value ? Number(e.target.value) : "");
                            }}
                            aria-label="Language"
                            className="et-select !min-h-[36px] !py-1.5 text-[13.5px]"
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
                    </div>
                    <button
                        type="button"
                        onClick={playStory}
                        disabled={!ready}
                        className="et-btn et-btn-sm et-btn-primary"
                    >
                        {playingAll ? <Pause size={14} /> : <Play size={14} />}
                        {playingAll ? "Pause" : "Play story"}
                    </button>
                </div>
            </div>

            {page && (
                <div className="space-y-2">
                    {languageId !== "" && <p className="max-w-[60ch] text-[15.5px] leading-[1.75] text-[#3E3650] whitespace-pre-wrap">{page.content}</p>}
                    {!page.audio_url && <p className="text-[13px] text-[#9A5B00]">No audio for page {pageIndex + 1} in this language yet.</p>}
                    {playing && <p className="text-[13px] font-medium text-[#6A3DB0]">Playing page {pageIndex + 1}...</p>}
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
