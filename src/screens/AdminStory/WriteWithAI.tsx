"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "react-hot-toast";
import { ArrowRight, ImageIcon, Lightbulb, Loader2, RotateCcw, Sparkles, Trash2, Users } from "lucide-react";
import { isAxiosError } from "axios";
import DashboardLayout from "@/layouts/DashboardLayout";
import api from "@/lib/axiosConfiguration";
import { PageHeader } from "@/components/ui/kit";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { getStoryCategories } from "@/store/slices/StoryCategorySlices/storyCategoryThunk";
import { AiDraft, AiOptions, AiTopicIdea } from "@/types/AdminStoryTypes/adminStoryAiTypes";

const errorMessage = (error: unknown, fallback: string) =>
    (isAxiosError(error) && typeof error.response?.data?.message === "string" && error.response.data.message) || fallback;

const selectClass = "et-select";

function Select({ value, onChange, children }: { value: string; onChange: (v: string) => void; children: React.ReactNode }) {
    return (
        <div>
            <select value={value} onChange={(e) => onChange(e.target.value)} className={selectClass}>
                {children}
            </select>
        </div>
    );
}

// Status colours stay distinct from each other (plain hex: the gray/blue scales are plum-tinted).
const STATUS_STYLE: Record<string, string> = {
    generating: "bg-[#E8F1FC] text-[#2C5C9E]",
    ready: "bg-[#E9F6EE] text-[#21794A]",
    used: "bg-[#F1ECFA] text-[#552F92]",
    discarded: "bg-[#F3F1F7] text-[#7A7389]",
    failed: "bg-[#FDF1F3] text-[#C8324A]",
};

/** Writes library stories with AI: the admin reviews the draft, then uploads pictures and saves it. */
export default function WriteWithAI() {
    const dispatch = useAppDispatch();
    const router = useRouter();
    const { categories } = useAppSelector((state) => state.storyCategory);

    const [options, setOptions] = useState<AiOptions | null>(null);
    const [categoryId, setCategoryId] = useState("");
    const [ageBand, setAgeBand] = useState("6-8");
    const [pages, setPages] = useState(8);
    const [tone, setTone] = useState("any");
    const [topic, setTopic] = useState("");

    const [ideas, setIdeas] = useState<AiTopicIdea[]>([]);
    const [ideasLoading, setIdeasLoading] = useState(false);

    const [draft, setDraft] = useState<AiDraft | null>(null);
    const [starting, setStarting] = useState(false);
    const [elapsed, setElapsed] = useState(0);
    const [recent, setRecent] = useState<AiDraft[]>([]);

    const loadRecent = useCallback(async () => {
        try {
            const res = await api.get("/admin-story/ai/drafts", { params: { limit: 15 } });
            setRecent(res.data.data.drafts);
        } catch {
            /* the list is a convenience; the page works without it */
        }
    }, []);

    useEffect(() => {
        dispatch(getStoryCategories({ page: 1, limit: 100 }));
        api.get("/admin-story/ai/options")
            .then((res) => {
                const o: AiOptions = res.data.data;
                setOptions(o);
                setAgeBand(o.default_age_band);
                setPages(o.pages.default);
            })
            .catch(() => toast.error("Could not load the AI options"));
        const first = setTimeout(loadRecent, 0);
        return () => clearTimeout(first);
    }, [dispatch, loadRecent]);

    // Poll the draft while it is being written.
    const generatingId = draft?.status === "generating" ? draft.draft_id : null;
    useEffect(() => {
        if (!generatingId) return;
        const started = Date.now();
        const tick = setInterval(() => setElapsed(Math.round((Date.now() - started) / 1000)), 1000);
        const poll = setInterval(async () => {
            try {
                const res = await api.get(`/admin-story/ai/drafts/${generatingId}`);
                const next: AiDraft = res.data.data.draft;
                if (next.status !== "generating") {
                    setDraft(next);
                    loadRecent();
                    if (next.status === "failed") toast.error(next.error || "The story could not be written");
                }
            } catch {
                /* keep polling */
            }
        }, 3000);
        return () => {
            clearInterval(tick);
            clearInterval(poll);
        };
    }, [generatingId, loadRecent]);

    const suggest = async () => {
        setIdeasLoading(true);
        try {
            const res = await api.post("/admin-story/ai/suggestions", {
                ...(categoryId ? { storycategory_id: Number(categoryId) } : {}),
                ...(topic.trim() ? { hint: topic.trim().slice(0, 300) } : {}),
                age_band: ageBand,
            });
            setIdeas(res.data.data.ideas);
            if (!res.data.data.ideas.length) toast.error("No ideas came back. Try again.");
        } catch (error) {
            toast.error(errorMessage(error, "Could not get ideas"));
        } finally {
            setIdeasLoading(false);
        }
    };

    const write = async () => {
        setStarting(true);
        setElapsed(0);
        try {
            const res = await api.post("/admin-story/ai/drafts", {
                ...(topic.trim() ? { topic: topic.trim() } : {}),
                ...(categoryId ? { storycategory_id: Number(categoryId) } : {}),
                age_band: ageBand,
                pages,
                tone,
            });
            setDraft(res.data.data.draft);
            loadRecent();
        } catch (error) {
            toast.error(errorMessage(error, "Could not start the story"));
        } finally {
            setStarting(false);
        }
    };

    const discard = async () => {
        if (!draft) return;
        try {
            await api.post(`/admin-story/ai/drafts/${draft.draft_id}/discard`);
            toast.success("Draft discarded. It will not be written again.");
            setDraft(null);
            loadRecent();
        } catch (error) {
            toast.error(errorMessage(error, "Could not discard the draft"));
        }
    };

    const openDraft = async (id: number) => {
        try {
            const res = await api.get(`/admin-story/ai/drafts/${id}`);
            setDraft(res.data.data.draft);
            window.scrollTo({ top: 0, behavior: "smooth" });
        } catch (error) {
            toast.error(errorMessage(error, "Could not open the draft"));
        }
    };

    const busy = starting || draft?.status === "generating";
    const story = draft?.status !== "generating" ? draft?.story : null;
    const q = draft?.quality;
    const review = q && typeof q.review === "object" ? q.review : null;

    return (
        <DashboardLayout>
            <div className="et-page">
                <PageHeader
                    title="Write with AI"
                    description="Describe a story, read the draft, then add pictures and save it to the library. Every story is checked against the whole library and every earlier draft, so each one is new."
                />

                <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_340px] gap-6">
                    <div className="space-y-6">
                        {/* Brief */}
                        <div className="et-panel">
                            <div className="et-panel-head !justify-start">
                                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#6A3DB0] text-[13px] font-semibold text-white">1</span>
                                <div className="min-w-0">
                                    <h2 className="et-section-title">Story brief</h2>
                                    <p className="et-section-sub">Type a topic, pick a suggested one, or leave it empty for a fresh idea.</p>
                                </div>
                            </div>
                            <div className="et-panel-body space-y-5">
                                <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                                    <div>
                                        <label className="et-label">Category</label>
                                        <Select value={categoryId} onChange={setCategoryId}>
                                            <option value="">Any</option>
                                            {categories.map((c) => (
                                                <option key={c.storycategory_id} value={c.storycategory_id}>
                                                    {c.storycategory_name}
                                                </option>
                                            ))}
                                        </Select>
                                    </div>
                                    <div>
                                        <label className="et-label">Age</label>
                                        <Select value={ageBand} onChange={setAgeBand}>
                                            {(options?.age_bands ?? [{ key: "6-8", label: "6-8 years" }]).map((b) => (
                                                <option key={b.key} value={b.key}>
                                                    {b.label}
                                                </option>
                                            ))}
                                        </Select>
                                    </div>
                                    <div>
                                        <label className="et-label">Pages</label>
                                        <input
                                            type="number"
                                            min={options?.pages.min ?? 4}
                                            max={options?.pages.max ?? 16}
                                            value={pages}
                                            onChange={(e) => setPages(Number(e.target.value))}
                                            onBlur={() => setPages((p) => Math.min(options?.pages.max ?? 16, Math.max(options?.pages.min ?? 4, Math.round(p) || 8)))}
                                            className="et-input tabular-nums"
                                        />
                                    </div>
                                    <div>
                                        <label className="et-label">Tone</label>
                                        <Select value={tone} onChange={setTone}>
                                            {(options?.tones ?? [{ key: "any", label: "Any tone" }]).map((t) => (
                                                <option key={t.key} value={t.key}>
                                                    {t.label}
                                                </option>
                                            ))}
                                        </Select>
                                    </div>
                                </div>

                                <div>
                                    <label className="et-label">Topic (optional)</label>
                                    <textarea
                                        value={topic}
                                        onChange={(e) => setTopic(e.target.value)}
                                        rows={3}
                                        maxLength={1000}
                                        placeholder="e.g. A little turtle who is afraid of the big waves learns to swim with her grandmother"
                                        className="et-textarea !min-h-[96px] text-[15px]"
                                    />
                                </div>

                                <div className="flex flex-wrap justify-end gap-3">
                                    <button
                                        type="button"
                                        onClick={suggest}
                                        disabled={ideasLoading || busy}
                                        className="et-btn et-btn-secondary"
                                    >
                                        {ideasLoading ? <Loader2 size={16} className="animate-spin" /> : <Lightbulb size={16} />}
                                        {topic.trim() ? "Ideas around this topic" : "Suggest topics"}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={write}
                                        disabled={busy}
                                        className="et-btn et-btn-primary"
                                    >
                                        {busy ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
                                        Write story
                                    </button>
                                </div>

                                {ideas.length > 0 && (
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                        {ideas.map((idea) => (
                                            <button
                                                key={idea.title}
                                                type="button"
                                                onClick={() => {
                                                    setTopic(idea.topic);
                                                    toast.success("Topic added. Press Write story.");
                                                }}
                                                className={`text-left rounded-[16px] border p-4 transition-colors hover:border-[#C9BFDB] hover:bg-[#FBF9FE] ${topic === idea.topic ? "border-[#6A3DB0] bg-[#F6F2FC] ring-4 ring-[#F1ECFA]" : "border-[#E8E4EF]"}`}
                                            >
                                                <p className="font-[family-name:var(--font-display)] text-[14.5px] font-semibold text-[#221A30]">{idea.title}</p>
                                                <p className="mt-1.5 text-[14px] leading-relaxed text-[#3E3650]">{idea.topic}</p>
                                                <p className="mt-2 text-[13px] text-[#7A7389]">{idea.why}</p>
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Writing */}
                        {busy && (
                            <div className="et-panel flex items-center gap-4 p-6">
                                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-[#F1ECFA]">
                                    <Loader2 size={22} className="animate-spin text-[#6A3DB0]" />
                                </span>
                                <div>
                                    <p className="font-[family-name:var(--font-display)] text-[15px] font-semibold text-[#221A30]">Writing, checking and editing the story...</p>
                                    <p className="mt-0.5 text-[13px] text-[#6C6580] tabular-nums">Usually about a minute. {elapsed > 0 && `${elapsed}s`}</p>
                                </div>
                            </div>
                        )}

                        {draft?.status === "failed" && (
                            <div className="rounded-[16px] border border-[#F1C9D0] bg-[#FDF1F3] p-5 text-sm text-[#A9263C]">
                                {draft.error || "The story could not be written."}
                            </div>
                        )}

                        {/* Draft */}
                        {story && draft && (
                            <div className="et-panel">
                                <div className="et-panel-head !items-start">
                                    <div className="min-w-0 flex-1">
                                        <p className="mb-1.5 flex items-center gap-2 text-[13px] font-medium text-[#6C6580]">
                                            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#6A3DB0] text-[12px] font-semibold text-white">2</span>
                                            Read the draft
                                        </p>
                                        <div className="flex flex-wrap items-center gap-2">
                                            <h2 className="font-[family-name:var(--font-display)] text-[22px] font-semibold leading-tight tracking-[-0.01em] text-[#221A30]">{story.title}</h2>
                                            <span className={`et-chip ${STATUS_STYLE[draft.status]}`}>{draft.status}</span>
                                        </div>
                                        <div className="mt-3 flex flex-wrap gap-2 text-xs">
                                            {review && (
                                                <span
                                                    className={`et-chip !font-medium ${review.pass ? "!bg-[#E9F6EE] !text-[#21794A]" : "!bg-[#FFF6E5] !text-[#8A5300]"}`}
                                                    title={review.problems.length ? review.problems.join("\n") : "No notes from the editor"}
                                                >
                                                    Editor:{" "}
                                                    {review.pass
                                                        ? typeof q?.revised === "number"
                                                            ? `passed after fixing ${q.revised} point${q.revised === 1 ? "" : "s"}`
                                                            : "passed"
                                                        : `${review.problems.length} note${review.problems.length === 1 ? "" : "s"} left`}
                                                </span>
                                            )}
                                            {q?.closest && (
                                                <span className="et-chip !font-medium" title="How alike this story is to the closest story we already have">
                                                    Closest: “{q.closest.title}” ({Math.round(q.closest.score * 100)}% alike)
                                                </span>
                                            )}
                                            {q?.compared_with !== undefined && (
                                                <span className="et-chip !font-medium">Checked against {q.compared_with} stories</span>
                                            )}
                                            <span className="et-chip !font-medium tabular-nums">
                                                {draft.page_count} pages · ages {draft.age_band} · ${Number(draft.cost_usd).toFixed(3)}
                                            </span>
                                        </div>
                                        {!!q?.hard?.length && <p className="mt-3 text-[13px] text-[#8A5300]">Still to fix by hand: {q.hard.join("; ")}</p>}
                                        {q?.renamed?.map((r) => (
                                            <p key={r.from} className="mt-2 text-[13px] text-[#8A5300]">
                                                “{r.from}” from your topic was renamed (the story uses {r.to.join(", ")}):{" "}
                                                {r.reason === "overused"
                                                    ? "it is on the list of worn-out names that stories keep reaching for."
                                                    : "an earlier AI draft already uses it."}{" "}
                                                You can change it back in the page texts when you save the story.
                                            </p>
                                        ))}
                                        {review && !review.pass && review.problems.length > 0 && (
                                            <ul className="mt-2 list-disc pl-5 text-[13px] text-[#6C6580]">
                                                {review.problems.map((p) => (
                                                    <li key={p}>{p}</li>
                                                ))}
                                            </ul>
                                        )}
                                    </div>
                                    {draft.status === "used" && draft.adminstory_id ? (
                                        <button
                                            type="button"
                                            onClick={() => router.push(`/admin-story/edit/${draft.adminstory_id}`)}
                                            className="et-btn et-btn-secondary"
                                        >
                                            Open saved story <ArrowRight size={16} />
                                        </button>
                                    ) : (
                                        <div className="flex flex-wrap gap-2">
                                            <button
                                                type="button"
                                                onClick={discard}
                                                disabled={draft.status !== "ready"}
                                                className="et-btn et-btn-danger"
                                            >
                                                <Trash2 size={15} /> Discard
                                            </button>
                                            <button
                                                type="button"
                                                onClick={write}
                                                disabled={busy}
                                                className="et-btn et-btn-secondary"
                                            >
                                                <RotateCcw size={15} /> Write another
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => router.push(`/admin-story/generate/ai/${draft.draft_id}`)}
                                                className="et-btn et-btn-primary"
                                            >
                                                Use this story <ArrowRight size={15} />
                                            </button>
                                        </div>
                                    )}
                                </div>

                                <div className="et-panel-body space-y-5">
                                    {draft.topic && (
                                        <p className="text-[13.5px] text-[#6C6580]">
                                            <span className="font-semibold">Topic:</span> {draft.topic}
                                        </p>
                                    )}
                                    {story.characters.length > 0 && (
                                        <div className="et-well p-4">
                                            <p className="mb-2 flex items-center gap-2 font-[family-name:var(--font-display)] text-[13.5px] font-semibold text-[#3E3650]">
                                                <Users size={15} className="text-[#6A3DB0]" /> Characters (keep these looks in every picture)
                                            </p>
                                            <ul className="space-y-1 text-[13.5px] leading-relaxed text-[#544C66]">
                                                {story.characters.map((c) => (
                                                    <li key={c.name}>
                                                        <span className="font-medium text-[#221A30]">{c.name}:</span> {c.look}
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    )}
                                    {story.cover_picture && (
                                        <p className="flex gap-2 text-[13.5px] leading-relaxed text-[#544C66]">
                                            <ImageIcon size={15} className="mt-0.5 shrink-0 text-[#A6A0B5]" />
                                            <span>
                                                <span className="font-semibold text-[#3E3650]">Cover:</span> {story.cover_picture}
                                            </span>
                                        </p>
                                    )}
                                    <ol className="space-y-4">
                                        {story.pages.map((p, i) => (
                                            <li key={i} className="rounded-[16px] border border-[#EFEBF4] bg-[#FFFEFC] px-5 py-4">
                                                <p className="mb-2 text-[13px] font-semibold text-[#8A8399]">Page {i + 1}</p>
                                                <p className="max-w-[65ch] whitespace-pre-line text-[16px] leading-[1.75] text-[#221A30]">{p.text}</p>
                                                {p.picture && (
                                                    <p className="mt-3 flex gap-2 rounded-[12px] bg-[#F6F2FC] px-3 py-2 text-[13px] leading-relaxed text-[#552F92]">
                                                        <ImageIcon size={14} className="mt-0.5 shrink-0" />
                                                        {p.picture}
                                                    </p>
                                                )}
                                            </li>
                                        ))}
                                    </ol>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Recent drafts */}
                    <div className="et-panel self-start lg:sticky lg:top-6">
                        <div className="border-b border-[#EFEBF4] px-5 py-4">
                            <h2 className="et-section-title">Recent drafts</h2>
                            <p className="et-section-sub">Discarded drafts are remembered too, so they are never written again.</p>
                        </div>
                        <ul className="max-h-[70vh] overflow-y-auto p-2">
                            {recent.length === 0 && <li className="px-3 py-8 text-center text-[13.5px] text-[#8A8399]">No drafts yet. Write a story and it appears here.</li>}
                            {recent.map((d) => (
                                <li key={d.draft_id}>
                                    <button
                                        type="button"
                                        onClick={() => openDraft(d.draft_id)}
                                        className={`w-full rounded-[12px] px-3 py-2.5 text-left transition-colors hover:bg-[#FAF8FC] ${draft?.draft_id === d.draft_id ? "bg-[#F1ECFA]" : ""}`}
                                    >
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="truncate text-[14px] font-medium text-[#221A30]">{d.title || d.topic || "Untitled"}</span>
                                            <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11.5px] font-semibold ${STATUS_STYLE[d.status]}`}>{d.status}</span>
                                        </div>
                                        <p className="mt-0.5 text-[12.5px] text-[#8A8399]">
                                            {new Date(d.createdAt).toLocaleString("en-US", { month: "short", day: "2-digit", hour: "2-digit", minute: "2-digit" })}
                                        </p>
                                    </button>
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>
            </div>
        </DashboardLayout>
    );
}
