"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "react-hot-toast";
import { isAxiosError } from "axios";
import { CheckCircle2, ExternalLink, Eye, EyeOff, KeyRound, Loader2, RefreshCw, ShieldCheck, Trash2, TriangleAlert } from "lucide-react";
import DashboardLayout from "@/layouts/DashboardLayout";
import api from "@/lib/axiosConfiguration";
import { PageHeader } from "@/components/ui/kit";

interface KeyCheck {
    ok: boolean;
    error?: string;
    warnings: string[];
    credits?: { used: number; limit: number; resets_at: string | null; tier: string | null };
}

interface KeyStatus {
    /** panel: set here · env: the server .env · none: not set */
    source: "panel" | "env" | "none";
    last4: string | null;
    /** The key with its middle half hidden. */
    masked: string | null;
    updated_at: string | null;
    env_key: boolean;
    check?: KeyCheck;
}

const errorMessage = (error: unknown, fallback: string) =>
    (isAxiosError(error) && typeof error.response?.data?.message === "string" && error.response.data.message) || fallback;

const SOURCE_LABEL: Record<KeyStatus["source"], string> = {
    panel: "Set here in the panel",
    env: "From the server .env file",
    none: "No key: ElevenLabs is off",
};

/**
 * The ElevenLabs API key: see which key is in use and its credits, change it, and a guide to
 * making a new one. The key is tested before it is saved and stored encrypted on the server;
 * only its last 4 characters are ever shown again.
 */
export default function ElevenLabsKey() {
    const [status, setStatus] = useState<KeyStatus | null>(null);
    const [checking, setChecking] = useState(false);
    const [key, setKey] = useState("");
    const [show, setShow] = useState(false);
    const [saving, setSaving] = useState(false);

    const load = useCallback(async (check = true) => {
        setChecking(check);
        try {
            const res = await api.get("/admin-story/ai/elevenlabs-key", { params: check ? { check: 1 } : {} });
            setStatus(res.data.data);
        } catch (error) {
            toast.error(errorMessage(error, "Could not read the key status"));
        } finally {
            setChecking(false);
        }
    }, []);

    useEffect(() => {
        const first = setTimeout(() => load(true), 0);
        return () => clearTimeout(first);
    }, [load]);

    const save = async () => {
        setSaving(true);
        try {
            const res = await api.put("/admin-story/ai/elevenlabs-key", { api_key: key.trim() });
            setStatus(res.data.data);
            setKey("");
            toast.success("Key tested and saved: it is used from now on");
        } catch (error) {
            toast.error(errorMessage(error, "Could not save the key"));
        } finally {
            setSaving(false);
        }
    };

    const remove = async () => {
        const fallback = status?.env_key ? "The server .env key will be used again." : "ElevenLabs will be off until a key is added.";
        if (!window.confirm(`Remove the key set here? ${fallback}`)) return;
        try {
            const res = await api.delete("/admin-story/ai/elevenlabs-key");
            setStatus(res.data.data);
            toast.success("Removed");
            void load(true);
        } catch (error) {
            toast.error(errorMessage(error, "Could not remove the key"));
        }
    };

    const credits = status?.check?.credits;
    const left = credits ? Math.max(0, credits.limit - credits.used) : null;

    return (
        <DashboardLayout>
            <div className="et-page">
              <div className="max-w-3xl space-y-5">
                <PageHeader
                    title={
                        <span className="flex items-center gap-3">
                            <KeyRound size={24} className="text-[#6A3DB0]" /> ElevenLabs key
                        </span>
                    }
                    description="The key the server uses to record ElevenLabs voices for library stories."
                />

                {/* Current key */}
                <section className="et-panel">
                    <div className="et-panel-head">
                        <div>
                            <h2 className="et-section-title">Key in use</h2>
                            <p className="et-section-sub">Tested with ElevenLabs each time this page opens.</p>
                        </div>
                        <button
                            type="button"
                            onClick={() => load(true)}
                            disabled={checking}
                            className="et-btn et-btn-sm et-btn-secondary"
                        >
                            {checking ? <Loader2 size={13} className="animate-spin" /> : <RefreshCw size={13} />} Test again
                        </button>
                    </div>
                    <div className="et-panel-body">
                    {!status ? (
                        <div className="flex items-center gap-2 text-sm text-[#6C6580]">
                            <Loader2 size={14} className="animate-spin" /> Loading…
                        </div>
                    ) : (
                        <div className="space-y-3">
                            <div className="et-well flex flex-wrap items-center gap-x-6 gap-y-1 px-4 py-3 text-sm">
                                <p className="break-all font-mono text-[15px] text-[#221A30]">{status.masked ?? "—"}</p>
                                <p className="text-[#544C66]">{SOURCE_LABEL[status.source]}</p>
                                {status.updated_at && <p className="text-[13px] text-[#6C6580]">Changed {new Date(status.updated_at).toLocaleString()}</p>}
                            </div>
                            {status.check && !status.check.ok && (
                                <p className="flex items-center gap-2 rounded-[12px] bg-[#FDF1F3] px-3 py-2.5 text-sm text-[#A9263C]">
                                    <TriangleAlert size={15} /> {status.check.error}
                                </p>
                            )}
                            {status.check?.ok && (
                                <p className="flex items-center gap-2 text-sm font-medium text-[#21794A]">
                                    <CheckCircle2 size={15} /> ElevenLabs accepts this key
                                </p>
                            )}
                            {credits && (
                                <div className="space-y-1.5">
                                    <div className="h-2 overflow-hidden rounded-full bg-[#EFEBF4]">
                                        <div
                                            className="h-full rounded-full bg-[#6A3DB0]"
                                            style={{ width: `${credits.limit ? Math.min(100, (credits.used / credits.limit) * 100) : 0}%` }}
                                        />
                                    </div>
                                    <p className="text-[13px] text-[#544C66]">
                                        <b className="text-[#221A30]">{left?.toLocaleString()}</b> characters left of {credits.limit.toLocaleString()}
                                        {credits.tier ? ` · plan: ${credits.tier}` : ""}
                                        {credits.resets_at ? ` · resets ${new Date(credits.resets_at).toLocaleDateString()}` : ""}
                                        {" · "}a story is about 2,000–3,000 characters per language
                                    </p>
                                </div>
                            )}
                            {status.check?.warnings.map((w) => (
                                <p key={w} className="rounded-[12px] bg-[#FFF6E5] px-3 py-2.5 text-[13px] text-[#7A4A00]">
                                    {w}
                                </p>
                            ))}
                            {status.source === "panel" && (
                                <button type="button" onClick={remove} className="et-btn et-btn-sm et-btn-danger">
                                    <Trash2 size={13} /> Remove the key set here
                                </button>
                            )}
                        </div>
                    )}
                    </div>
                </section>

                {/* Change it */}
                <section className="et-panel">
                    <div className="et-panel-head">
                        <h2 className="et-section-title">{status?.last4 ? "Change the key" : "Add a key"}</h2>
                    </div>
                    <div className="et-panel-body space-y-3">
                    <div className="flex flex-wrap gap-2">
                        <div className="relative min-w-[280px] flex-1">
                            <input
                                type={show ? "text" : "password"}
                                value={key}
                                onChange={(e) => setKey(e.target.value)}
                                placeholder="Paste the new ElevenLabs API key (sk_…)"
                                autoComplete="off"
                                spellCheck={false}
                                className="et-input pr-11 font-mono"
                            />
                            <button
                                type="button"
                                onClick={() => setShow((s) => !s)}
                                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#8A8399] hover:text-[#552F92]"
                                title={show ? "Hide" : "Show"}
                                aria-label={show ? "Hide key" : "Show key"}
                            >
                                {show ? <EyeOff size={16} /> : <Eye size={16} />}
                            </button>
                        </div>
                        <button
                            type="button"
                            onClick={save}
                            disabled={saving || key.trim().length < 20}
                            className="et-btn et-btn-primary"
                        >
                            {saving && <Loader2 size={14} className="animate-spin" />}
                            Test and save
                        </button>
                    </div>
                    <p className="et-help flex items-start gap-2">
                        <ShieldCheck size={15} className="mt-0.5 shrink-0 text-[#21794A]" />
                        The key is tried with ElevenLabs first; a key ElevenLabs refuses is not saved. It is stored encrypted on the server and only ever
                        shown with its middle half hidden. It takes effect at once: no restart needed, and recordings already made stay as they are.
                    </p>
                    </div>
                </section>

                {/* Guide */}
                <section className="et-panel">
                    <div className="et-panel-head">
                        <div>
                            <h2 className="et-section-title">How to make a new key</h2>
                            <p className="et-section-sub">About five minutes in the ElevenLabs dashboard.</p>
                        </div>
                    </div>
                    <div className="et-panel-body space-y-4">
                    <ol className="list-decimal space-y-2.5 pl-5 text-[14.5px] leading-relaxed text-[#3E3650] marker:font-semibold marker:text-[#6A3DB0]">
                        <li>
                            Sign in to ElevenLabs with the account that has the credits, and open{" "}
                            <a
                                href="https://elevenlabs.io/app/settings/api-keys"
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 font-medium text-[#6A3DB0] underline"
                            >
                                API Keys <ExternalLink size={12} />
                            </a>{" "}
                            (if the link has moved: left menu → <b>Developers</b> → <b>API Keys</b>).
                        </li>
                        <li>
                            Press <b>Create API Key</b> and name it so you know where it is used, e.g. <i>EmoTales server</i>.
                        </li>
                        <li>
                            Set the permissions (everything else can stay <i>No access</i>):
                            <ul className="mt-1 list-disc space-y-0.5 pl-5 text-[13px]">
                                <li>
                                    <b>Text to Speech: Access</b>: needed, this is what records the stories.
                                </li>
                                <li>
                                    <b>Voices: Read</b>: lets the panel list all voices (without it, only the ★ favourites).
                                </li>
                                <li>
                                    <b>User: Read</b>: lets this page show the credits left.
                                </li>
                            </ul>
                        </li>
                        <li>Optional: set a credit limit on the key, so it can never use more than you want.</li>
                        <li>
                            Press <b>Create</b> and copy the key at once: ElevenLabs shows it only this one time.
                        </li>
                        <li>
                            Paste it above and press <b>Test and save</b>. Green means it works; a yellow note means a permission from step 3 is off.
                        </li>
                        <li>When the new key works here, delete the old key in ElevenLabs so it can no longer be used.</li>
                    </ol>
                    <p className="et-well px-4 py-3 text-[13px] leading-relaxed text-[#3E3650]">
                        Never share the key in chat or email and never put it in the app: only this page (or the server .env) should hold it. If a key
                        leaks, delete it in ElevenLabs straight away and add a new one here.
                    </p>
                    </div>
                </section>
              </div>
            </div>
        </DashboardLayout>
    );
}
