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
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-100 bg-[#F9FAFB] p-4">
            <div className="flex items-center gap-3">
                <Volume2 size={18} className="text-[#2563EB]" />
                <div>
                    <p className="text-sm font-medium text-[#101828]">Free voice audio (all languages)</p>
                    <p className="text-xs text-[#667085]">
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
                        <button type="button" onClick={() => setConfirming(false)} className="px-2 text-sm font-medium text-[#667085] hover:underline">
                            Cancel
                        </button>
                    )}
                    <button
                        type="button"
                        disabled={starting}
                        onClick={confirming ? generate : () => setConfirming(true)}
                        className="rounded-[10px] bg-[#2563EB] px-4 py-2 text-sm font-medium text-white transition-all hover:bg-[#1D4ED8] disabled:opacity-50"
                    >
                        {confirming ? `Confirm: ${missing} paid pages` : "Generate audio"}
                    </button>
                </div>
            )}
        </div>
    );
}
