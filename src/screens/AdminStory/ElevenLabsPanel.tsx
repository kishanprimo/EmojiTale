"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "react-hot-toast";
import { isAxiosError } from "axios";
import { AudioLines, Loader2, Play, Square } from "lucide-react";
import api from "@/lib/axiosConfiguration";
import { ElevenLabsStatus, ElevenLabsVoice } from "@/types/AdminStoryTypes/adminStoryAiTypes";

const errorMessage = (error: unknown, fallback: string) =>
    (isAxiosError(error) && typeof error.response?.data?.message === "string" && error.response.data.message) || fallback;

const LANGUAGE_NAMES: Record<string, string> = {
    en: "English",
    hi: "Hindi",
    ar: "Arabic",
    es: "Spanish",
    fr: "French",
    de: "German",
    ja: "Japanese",
    ko: "Korean",
    pt: "Portuguese",
    ru: "Russian",
    id: "Indonesian",
};
const ORDER = Object.keys(LANGUAGE_NAMES);
const languageName = (code: string) => LANGUAGE_NAMES[code] ?? code.toUpperCase();

/** A voice made for this language (ElevenLabs labels it with the language code). */
const speaks = (v: ElevenLabsVoice, code: string) => (v.labels?.language ?? "").toLowerCase().startsWith(code);

/**
 * ElevenLabs narration of one library story, one voice per language. Nothing is
 * recorded until the admin has reviewed the text and confirmed the cost; the
 * app then plays each reader's own language in its own voice.
 */
export default function ElevenLabsPanel({ storyId, highlight = false }: { storyId: number; highlight?: boolean }) {
    const [voices, setVoices] = useState<ElevenLabsVoice[]>([]);
    const [configured, setConfigured] = useState<boolean | null>(null);
    const [voicesLoaded, setVoicesLoaded] = useState(false);
    /** Voices the admin picked here, by language code; other languages keep the server's plan. */
    const [choice, setChoice] = useState<Record<string, string>>({});
    const [status, setStatus] = useState<ElevenLabsStatus | null>(null);
    const [confirming, setConfirming] = useState(false);
    const [reviewed, setReviewed] = useState(false);
    const [starting, setStarting] = useState(false);
    const [previewing, setPreviewing] = useState<string | null>(null);
    const audioRef = useRef<HTMLAudioElement | null>(null);

    useEffect(() => {
        api.get("/admin-story/ai/voices")
            .then((res) => {
                const data = res.data.data;
                setConfigured(data.configured);
                setVoices(data.voices);
                setVoicesLoaded(true);
            })
            .catch(() => {
                setConfigured(true);
                setVoicesLoaded(true);
                toast.error("Could not load the ElevenLabs voices");
            });
    }, []);

    const choiceKey = JSON.stringify(choice);
    const load = useCallback(async () => {
        try {
            const res = await api.get(`/admin-story/${storyId}/narration`, {
                params: { provider: "elevenlabs", ...(choiceKey !== "{}" ? { voices: choiceKey } : {}) },
            });
            setStatus(res.data.data);
        } catch {
            setStatus(null);
        }
    }, [storyId, choiceKey]);

    useEffect(() => {
        const first = setTimeout(load, 0);
        return () => clearTimeout(first);
    }, [load]);

    // Refresh while recording, and while translations are still being made.
    const waiting = !!status && (status.running || status.translations_pending > 0);
    useEffect(() => {
        if (!waiting) return;
        const timer = setInterval(load, 4000);
        return () => clearInterval(timer);
    }, [waiting, load]);

    useEffect(() => () => audioRef.current?.pause(), []);

    const preview = (voiceId: string) => {
        if (previewing === voiceId) {
            audioRef.current?.pause();
            setPreviewing(null);
            return;
        }
        const url = voices.find((v) => v.voice_id === voiceId)?.preview_url;
        if (!url) return toast.error("This voice has no preview");
        audioRef.current?.pause();
        const audio = new Audio(url);
        audioRef.current = audio;
        audio.onended = () => setPreviewing(null);
        audio.play().then(() => setPreviewing(voiceId)).catch(() => toast.error("Could not play the preview"));
    };

    const rows = [...(status?.languages ?? [])].sort((a, b) => {
        const ia = ORDER.indexOf(a.code);
        const ib = ORDER.indexOf(b.code);
        return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
    });
    const plan = Object.fromEntries(rows.map((r) => [r.code, r.voice_id]));

    const generate = async () => {
        setStarting(true);
        try {
            const offered = new Set(voices.map((v) => v.voice_id));
            await api.post(`/admin-story/${storyId}/narration`, {
                provider: "elevenlabs",
                voices: plan,
                ...(status?.voice_id && offered.has(status.voice_id) ? { voice_id: status.voice_id } : {}),
                confirm: true,
            });
            toast.success("Recording started");
            setConfirming(false);
            setReviewed(false);
            setChoice({});
            await load();
        } catch (error) {
            toast.error(errorMessage(error, "Could not start the recording"));
        } finally {
            setStarting(false);
        }
    };

    const missing = status ? status.total - status.ready : 0;
    const voiceName = (id: string | null | undefined) => voices.find((v) => v.voice_id === id)?.name.split(" - ")[0] ?? "a voice not in the list";
    const noVoices = configured === true && voicesLoaded && voices.length === 0;
    const changed = rows.some((r) => status?.story_voices?.[r.code] !== r.voice_id) && status?.story_provider === "elevenlabs";

    let summary = "Loading...";
    if (configured === false) summary = "Not set up on the server: add ELEVENLABS_API_KEY to the backend .env.";
    else if (noVoices) summary = "No character voices on this ElevenLabs account yet. In ElevenLabs: Voices → Explore → Characters → ⊕ Add, then reload.";
    else if (status) {
        if (status.translations_pending > 0) summary = `Waiting for translations (${status.translations_pending} pages left)...`;
        else if (status.running) summary = `Recording... ${status.ready} of ${status.total} ready`;
        else summary = `${status.ready} of ${status.total} recordings ready with these voices` + (missing > 0 ? ` · ${status.missing_characters.toLocaleString()} characters left` : "");
    }

    return (
        <div className={`rounded-[16px] border p-4 space-y-4 ${highlight ? "border-[#6A3DB0] bg-[#F6F2FC] ring-4 ring-[#EDE5F8]" : "border-[#EFEBF4] bg-[#FAF8FC]"}`}>
            <div className="flex items-center gap-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-white text-[#6A3DB0] ring-1 ring-[#E8E4EF]">
                    <AudioLines size={18} />
                </span>
                <div>
                    <p className="font-[family-name:var(--font-display)] text-[14.5px] font-semibold text-[#221A30]">ElevenLabs voices, one per language</p>
                    <p className="mt-0.5 text-[13px] text-[#6C6580]">{summary}</p>
                </div>
            </div>

            {configured && !noVoices && rows.length > 0 && (
                <div className="overflow-hidden rounded-[14px] border border-[#E8E4EF] bg-white">
                    {rows.map((row) => {
                        const native = voices.filter((v) => speaks(v, row.code));
                        const others = voices.filter((v) => !speaks(v, row.code));
                        const inList = voices.some((v) => v.voice_id === row.voice_id);
                        return (
                            <div key={row.code} className="flex flex-wrap items-center gap-3 border-b border-[#F2EFF6] px-4 py-2.5 last:border-b-0">
                                <span className="w-24 text-[14px] font-semibold text-[#221A30]">{languageName(row.code)}</span>
                                <div className="min-w-[220px] flex-1">
                                    <select
                                        value={row.voice_id}
                                        disabled={status?.running}
                                        onChange={(e) => {
                                            setConfirming(false);
                                            setChoice((c) => ({ ...c, [row.code]: e.target.value }));
                                        }}
                                        aria-label={`${languageName(row.code)} voice`}
                                        className="et-select !min-h-[38px] !py-1.5 text-[13.5px]"
                                    >
                                        {!inList && <option value={row.voice_id}>Current: not a character voice</option>}
                                        {native.length > 0 && (
                                            <optgroup label={`Made for ${languageName(row.code)}`}>
                                                {native.map((v) => (
                                                    <option key={v.voice_id} value={v.voice_id}>
                                                        ★ {v.name}
                                                    </option>
                                                ))}
                                            </optgroup>
                                        )}
                                        <optgroup label="Other voices">
                                            {others.map((v) => (
                                                <option key={v.voice_id} value={v.voice_id}>
                                                    {v.name}
                                                </option>
                                            ))}
                                        </optgroup>
                                    </select>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => preview(row.voice_id)}
                                    disabled={!inList}
                                    title="Hear this voice"
                                    aria-label="Hear this voice"
                                    className="et-icon-btn border border-[#DED8E8] disabled:opacity-40"
                                >
                                    {previewing === row.voice_id ? <Square size={14} /> : <Play size={14} />}
                                </button>
                                <span className={`w-16 text-right text-[13px] tabular-nums ${row.ready === row.total ? "font-semibold text-[#21794A]" : "text-[#6C6580]"}`}>
                                    {row.ready}/{row.total}
                                </span>
                            </div>
                        );
                    })}
                </div>
            )}

            {status && configured && !noVoices && !status.running && status.translations_pending === 0 && missing > 0 && !confirming && (
                <div className="flex justify-end">
                    <button
                        type="button"
                        onClick={() => setConfirming(true)}
                        className="et-btn et-btn-primary"
                    >
                        {changed ? `Record with these voices (${missing} pages)` : `Record ${missing} missing pages`}
                    </button>
                </div>
            )}

            {confirming && status && (
                <div className="rounded-[14px] border border-[#F3DDB0] bg-[#FFF8EA] p-4 text-sm text-[#5E3C00] space-y-3">
                    <p className="font-[family-name:var(--font-display)] font-semibold text-[#3F2800]">Confirm the ElevenLabs recording</p>
                    <ul className="list-disc pl-5 space-y-1 text-[13px]">
                        <li>
                            {missing} pages across {rows.filter((r) => r.ready < r.total).length} languages ({status.model}):{" "}
                            {rows
                                .filter((r) => r.ready < r.total)
                                .map((r) => `${languageName(r.code)}: ${voiceName(r.voice_id)}`)
                                .join(", ")}
                            .
                        </li>
                        <li>About {status.missing_characters.toLocaleString()} characters of ElevenLabs credit.</li>
                        <li>Once recorded, a text change means paying again for the changed pages. Check the story text (and the translations) first.</li>
                        <li>When it is done, the app plays each reader&apos;s language in its own voice.</li>
                    </ul>
                    <label className="flex items-center gap-2 text-[13px]">
                        <input type="checkbox" checked={reviewed} onChange={(e) => setReviewed(e.target.checked)} className="h-4 w-4 accent-[#6A3DB0]" />
                        I have read the story and I am happy with the text.
                    </label>
                    <div className="flex justify-end gap-2">
                        <button type="button" onClick={() => setConfirming(false)} className="et-btn et-btn-secondary">
                            Cancel
                        </button>
                        <button
                            type="button"
                            disabled={!reviewed || starting}
                            onClick={generate}
                            className="et-btn et-btn-primary"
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
