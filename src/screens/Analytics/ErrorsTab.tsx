"use client";

import { ago, analyticsApi, screenLabel } from "@/lib/analyticsApi";
import { Note, Skeleton, Table, n, useLoad, useRange } from "./parts";

const KIND_LABELS: Record<string, string> = {
    killed_in_foreground: "Closed by the phone (crash or out of memory)",
};

const FAILURE_LABELS: Record<string, string> = {
    story_generation_failed: "Story generation failed (app)",
    story_generation_failed_server: "Story generation failed (server)",
    tts_playback_error: "Narration failed",
    purchase_failed: "Purchase failed",
    login_failed: "Login failed",
    signup_failed: "Sign-up failed",
    intro_video_failed: "Intro video failed",
    read_aloud_mic_failed: "Read aloud mic failed",
};

export default function ErrorsTab() {
    const { range, key, picker } = useRange();
    const data = useLoad(`errors|${key}`, () => analyticsApi.errors(range));

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-[13.5px] text-[#6C6580]">Sorted by how many people it hit. Fix the top rows first.</p>
                {picker}
            </div>
            {!data ? (
                <Skeleton />
            ) : (
                <>
                    <Table
                        title="App errors"
                        sub={
                            <>
                                <b>Crash</b> = uncaught error, or the phone closed the app while it was on screen (shown on the next launch). <b>Error</b> = the app
                                kept running but something broke on that screen (often a layout overflow).
                            </>
                        }
                        head={["What", "Screen", "Times", "People", "Versions", "Last seen"]}
                        align={[2, 3]}
                        rows={data.errors.map((e) => [
                            <div key="w" className="max-w-[520px]">
                                <span className={`mr-2 inline-block rounded-full px-2 py-0.5 text-[11.5px] font-semibold ${e.fatal ? "bg-[#FDECEF] text-[#C8324A]" : "bg-[#FFF4DC] text-[#94620B]"}`}>
                                    {e.fatal ? "Crash" : "Error"}
                                </span>
                                <span className="font-medium text-[#221A30]">{KIND_LABELS[e.kind ?? ""] ?? e.kind}</span>
                                <p className="mt-1 break-words text-[13px] text-[#5B5470]">{e.message}</p>
                                {e.sample_stack && (
                                    <details className="mt-1">
                                        <summary className="cursor-pointer text-[12.5px] text-[#7C4DBE]">Where in the code</summary>
                                        <pre className="mt-1 max-h-48 overflow-auto whitespace-pre-wrap rounded-[10px] bg-[#FAF8FC] p-2 text-[11.5px] text-[#3E3650]">{e.sample_stack}</pre>
                                    </details>
                                )}
                            </div>,
                            screenLabel(e.top_screen),
                            n(e.count),
                            n(e.people),
                            <span key="v" className="text-[12.5px] text-[#6C6580]">
                                {(e.versions ?? []).join(", ") || "—"}
                                <br />
                                {(e.platforms ?? []).join(", ")}
                            </span>,
                            <span key="l" className="whitespace-nowrap text-[12.5px] text-[#6C6580]">{ago(e.last_seen)}</span>,
                        ])}
                        empty="No app errors in this range."
                    />

                    <Table
                        title="Failing server calls"
                        sub="Requests the app made that failed after its retries (session expiry is left out)."
                        head={["Call", "Status", "Times", "People", "Avg wait", "Last seen"]}
                        align={[2, 3, 4]}
                        rows={data.api.map((a) => [
                            <code key="c" className="text-[13px]">
                                {a.method} {a.path}
                            </code>,
                            a.status === "0" ? "no answer" : a.status,
                            n(a.count),
                            n(a.people),
                            a.avg_ms ? `${(a.avg_ms / 1000).toFixed(1)} s` : "—",
                            <span key="l" className="whitespace-nowrap text-[12.5px] text-[#6C6580]">{ago(a.last_seen)}</span>,
                        ])}
                        empty="No failing calls in this range."
                    />

                    <Table
                        title="Feature failures"
                        sub="Failures the app reports by name, grouped by reason."
                        head={["Feature", "Reason", "Times", "People", "Last seen"]}
                        align={[2, 3]}
                        rows={data.feature_failures.map((f) => [
                            FAILURE_LABELS[f.name] ?? f.name,
                            <span key="r" className="break-words text-[13px] text-[#5B5470]">{f.reason || "—"}</span>,
                            n(f.count),
                            n(f.people),
                            <span key="l" className="whitespace-nowrap text-[12.5px] text-[#6C6580]">{ago(f.last_seen)}</span>,
                        ])}
                        empty="No feature failures in this range."
                    />
                    <Note>Debug builds are not counted. Native crashes and out-of-memory kills appear after the person opens the app again.</Note>
                </>
            )}
        </div>
    );
}
