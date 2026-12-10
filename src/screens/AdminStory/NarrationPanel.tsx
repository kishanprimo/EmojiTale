"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "react-hot-toast";
import { Volume2 } from "lucide-react";
import { isAxiosError } from "axios";
import api from "@/lib/axiosConfiguration";

type NarrationStatus = { total: number; ready: number; missing_characters: number; running: boolean };

/** Free-voice audio of one story, all languages. Generating makes paid OpenAI calls. */
export default function NarrationPanel({ storyId }: { storyId: number }) {
    const [status, setStatus] = useState<NarrationStatus | null>(null);
    const [failed, setFailed] = useState(false);
    const [confirming, setConfirming] = useState(false);
    const [starting, setStarting] = useState(false);

    const load = useCallback(async () => {
        try {
            const res = await api.get(`/admin-story/${storyId}/narration`);
            setStatus(res.data.data);
            setFailed(false);
        } catch {
            setFailed(true);
        }
    }, [storyId]);

    useEffect(() => {
        const first = setTimeout(load, 0);
        return () => clearTimeout(first);
    }, [load]);

    const running = status?.running ?? false;
    useEffect(() => {
        if (!running) return;
        const timer = setInterval(load, 4000);
        return () => clearInterval(timer);
    }, [running, load]);

    const generate = async () => {
        setConfirming(false);
        setStarting(true);
        try {
            await api.post(`/admin-story/${storyId}/narration`);
            await load();
        } catch (error) {
            const message = isAxiosError(error) ? error.response?.data?.message : null;
            toast.error(typeof message === "string" ? message : "Failed to start audio");
        } finally {
            setStarting(false);
        }
    };

    const missing = status ? status.total - status.ready : 0;
    return (
        <div className="et-well flex flex-wrap items-center justify-between gap-3 p-4">
            <div className="flex items-center gap-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-white text-[#6A3DB0] ring-1 ring-[#E8E4EF]">
                    <Volume2 size={18} />
                </span>
                <div>
                    <p className="font-[family-name:var(--font-display)] text-[14.5px] font-semibold text-[#221A30]">Free voice audio, all languages</p>
                    <p className={`mt-0.5 text-[13px] ${failed ? "text-[#C8324A]" : "text-[#6C6580]"}`}>
                        {failed
                            ? "Could not load the audio status."
                            : !status
                              ? "Loading..."
                              : `${status.ready} of ${status.total} pages ready` +
                                (running ? " · generating..." : missing > 0 ? ` · ${status.missing_characters.toLocaleString()} characters left` : "")}
                    </p>
                </div>
            </div>
            {status && missing > 0 && !running && (
                <div className="flex items-center gap-2">
                    {confirming && (
                        <button type="button" onClick={() => setConfirming(false)} className="et-btn et-btn-sm et-btn-secondary">
                            Cancel
                        </button>
                    )}
                    <button
                        type="button"
                        disabled={starting}
                        onClick={confirming ? generate : () => setConfirming(true)}
                        className="et-btn et-btn-sm et-btn-primary"
                    >
                        {confirming ? `Confirm: ${missing} paid pages` : "Generate audio"}
                    </button>
                </div>
            )}
        </div>
    );
}
