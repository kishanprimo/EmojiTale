"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "react-hot-toast";
import { isAxiosError } from "axios";
import { AudioLines, ChevronDown, Loader2, Play, Square } from "lucide-react";
import api from "@/lib/axiosConfiguration";
import { ElevenLabsStatus, ElevenLabsVoice } from "@/types/AdminStoryTypes/adminStoryAiTypes";

const errorMessage = (error: unknown, fallback: string) =>
    (isAxiosError(error) && typeof error.response?.data?.message === "string" && error.response.data.message) || fallback;

/**
 * ElevenLabs narration of one library story in every app language. Nothing is
 * recorded until the admin has reviewed the text and confirmed the cost; the
 * app then plays the recording in each reader's own language.
 */
export default function ElevenLabsPanel({ storyId, highlight = false }: { storyId: number; highlight?: boolean }) {
    const [voices, setVoices] = useState<ElevenLabsVoice[]>([]);
    const [configured, setConfigured] = useState<boolean | null>(null);
    const [voicesLoaded, setVoicesLoaded] = useState(false);
    const [voiceId, setVoiceId] = useState("");
    const [status, setStatus] = useState<ElevenLabsStatus | null>(null);
    const [confirming, setConfirming] = useState(false);
    const [reviewed, setReviewed] = useState(false);
    const [starting, setStarting] = useState(false);
    const [previewing, setPreviewing] = useState(false);
    const audioRef = useRef<HTMLAudioElement | null>(null);

    useEffect(() => {
        api.get("/admin-story/ai/voices")
            .then((res) => {
                const data = res.data.data;
                setConfigured(data.configured);
                setVoices(data.voices);
                setVoiceId((current) => current || data.default_voice_id || data.voices[0]?.voice_id || "");
                setVoicesLoaded(true);
            })
            .catch(() => {
                setConfigured(true);
                toast.error("Could not load the ElevenLabs voices");
            });
    }, []);

    const load = useCallback(async () => {
        // Only ever ask about a voice the admin can see and choose.
        if (!voiceId) return;
        try {
            const res = await api.get(`/admin-story/${storyId}/narration`, { params: { provider: "elevenlabs", ...(voiceId ? { voice_id: voiceId } : {}) } });
            setStatus(res.data.data);
        } catch {
            setStatus(null);
        }
    }, [storyId, voiceId]);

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

    const preview = () => {
        const url = voices.find((v) => v.voice_id === voiceId)?.preview_url;
        if (!url) return toast.error("This voice has no preview");
        if (previewing) {
            audioRef.current?.pause();
            setPreviewing(false);
            return;
        }
        audioRef.current?.pause();
        const audio = new Audio(url);
        audioRef.current = audio;
        audio.onended = () => setPreviewing(false);
        audio.play().then(() => setPreviewing(true)).catch(() => toast.error("Could not play the preview"));
    };

    const generate = async () => {
        setStarting(true);
        try {
            await api.post(`/admin-story/${storyId}/narration`, { provider: "elevenlabs", voice_id: voiceId, confirm: true });
            toast.success("Recording started");
            setConfirming(false);
            setReviewed(false);
            await load();
        } catch (error) {
            toast.error(errorMessage(error, "Could not start the recording"));
        } finally {
            setStarting(false);
        }
    };

    const missing = status ? status.total - status.ready : 0;
    const onStory = status?.story_provider === "elevenlabs" && status.story_voice_id === voiceId;
    const voiceName = (id: string | null) => voices.find((v) => v.voice_id === id)?.name ?? "a voice not in this list";
    const noVoices = configured === true && voicesLoaded && voices.length === 0;

    let summary = "Loading...";
    if (configured === false) summary = "Not set up on the server: add ELEVENLABS_API_KEY (and ELEVENLABS_VOICE_ID) to the backend .env.";
    else if (noVoices) summary = "No character voices on this ElevenLabs account yet. In ElevenLabs: Voices → Explore → Characters → ⊕ Add, then reload.";
    else if (status) {
        if (status.translations_pending > 0) summary = `Waiting for translations (${status.translations_pending} pages left)...`;
        else if (status.running) summary = `Recording... ${status.ready} of ${status.total} ready`;
        else if (!status.total) summary = "Choose a voice";
        else summary = `${status.ready} of ${status.total} recordings ready in this voice` + (missing > 0 ? ` · ${status.missing_characters.toLocaleString()} characters left` : "");
    }

    return (
        <div className={`rounded-xl border p-4 space-y-3 ${highlight ? "border-blue-300 bg-[#F8FAFF] ring-2 ring-blue-100" : "border-gray-100 bg-[#F9FAFB]"}`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                    <AudioLines size={18} className="text-[#2563EB]" />
                    <div>
                        <p className="text-sm font-medium text-[#101828]">
                            ElevenLabs voice (all languages)
                            {status?.story_provider === "elevenlabs" && status.story_voice_id && (
                                <span className="ml-2 rounded-full bg-purple-50 px-2 py-0.5 text-[11px] font-medium text-purple-700">
                                    In the app: {voiceName(status.story_voice_id)}
                                </span>
                            )}
                        </p>
                        <p className="text-xs text-[#667085]">{summary}</p>
                    </div>
                </div>
                {configured && voices.length > 0 && (
                    <div className="flex items-center gap-2">
                        <div className="relative">
                            <select
                                value={voiceId}
                                onChange={(e) => {
                                    setVoiceId(e.target.value);
                                    setConfirming(false);
                                }}
                                disabled={status?.running}
                                className="h-9 rounded-lg border border-gray-300 bg-white pl-3 pr-8 text-sm outline-none appearance-none focus:border-blue-500"
                            >
                                {voices.map((v) => (
                                    <option key={v.voice_id} value={v.voice_id}>
                                        {v.name}
                                        {v.labels?.accent ? ` · ${v.labels.accent}` : ""}
                                        {v.labels?.gender ? ` · ${v.labels.gender}` : ""}
                                    </option>
                                ))}
                            </select>
                            <ChevronDown size={14} className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-500" />
                        </div>
                        <button
                            type="button"
                            onClick={preview}
                            title="Hear this voice"
                            className="flex h-9 w-9 items-center justify-center rounded-lg border border-gray-300 bg-white text-gray-600 hover:bg-gray-50"
                        >
                            {previewing ? <Square size={14} /> : <Play size={14} />}
                        </button>
                    </div>
                )}
            </div>

            {status && configured && !noVoices && !status.running && status.translations_pending === 0 && missing > 0 && !confirming && (
                <div className="flex justify-end">
                    <button
                        type="button"
                        onClick={() => setConfirming(true)}
                        className="rounded-[10px] bg-[#2563EB] px-4 py-2 text-sm font-medium text-white transition-all hover:bg-[#1D4ED8]"
                    >
                        {onStory || status.ready > 0 ? `Record ${missing} missing pages` : "Create ElevenLabs audio"}
                    </button>
                </div>
            )}

            {confirming && status && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 space-y-3">
                    <p className="font-semibold">Confirm the ElevenLabs recording</p>
                    <ul className="list-disc pl-5 space-y-1 text-[13px]">
                        <li>
                            {missing} pages, in every language, with the voice <b>{voiceName(voiceId)}</b> ({status.model}).
                        </li>
                        <li>About {status.missing_characters.toLocaleString()} characters of ElevenLabs credit.</li>
                        <li>Once recorded, a text change means paying again for the changed pages. Check the story text above (and the translations) first.</li>
                        <li>When it is done, the app plays this voice in each reader&apos;s own language.</li>
                    </ul>
                    <label className="flex items-center gap-2 text-[13px]">
                        <input type="checkbox" checked={reviewed} onChange={(e) => setReviewed(e.target.checked)} className="h-4 w-4" />
                        I have read the story and I am happy with the text.
                    </label>
                    <div className="flex justify-end gap-2">
                        <button type="button" onClick={() => setConfirming(false)} className="px-3 py-2 text-sm font-medium text-gray-600 hover:underline">
                            Cancel
                        </button>
                        <button
                            type="button"
                            disabled={!reviewed || starting}
                            onClick={generate}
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
