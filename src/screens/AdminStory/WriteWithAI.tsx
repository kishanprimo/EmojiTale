"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "react-hot-toast";
import { ArrowRight, ChevronDown, ImageIcon, Lightbulb, Loader2, RotateCcw, Sparkles, Trash2, Users } from "lucide-react";
import { isAxiosError } from "axios";
import DashboardLayout from "@/layouts/DashboardLayout";
import api from "@/lib/axiosConfiguration";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { getStoryCategories } from "@/store/slices/StoryCategorySlices/storyCategoryThunk";
import { AiDraft, AiOptions, AiTopicIdea } from "@/types/AdminStoryTypes/adminStoryAiTypes";

const errorMessage = (error: unknown, fallback: string) =>
    (isAxiosError(error) && typeof error.response?.data?.message === "string" && error.response.data.message) || fallback;

const selectClass =
    "w-full h-11 rounded-[10px] border border-gray-300 bg-white px-3 pr-10 text-sm text-[#101828] outline-none appearance-none focus:border-blue-500 transition-colors";

function Select({ value, onChange, children }: { value: string; onChange: (v: string) => void; children: React.ReactNode }) {
    return (
        <div className="relative">
            <select value={value} onChange={(e) => onChange(e.target.value)} className={selectClass}>
                {children}
            </select>
            <ChevronDown size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-500" />
        </div>
    );
}

const STATUS_STYLE: Record<string, string> = {
    generating: "bg-blue-50 text-blue-700",
    ready: "bg-green-50 text-green-700",
    used: "bg-purple-50 text-purple-700",
    discarded: "bg-gray-100 text-gray-500",
    failed: "bg-red-50 text-red-600",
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
            <div className="px-4 sm:px-8 pt-4 pb-12 font-inter">
                <div className="mb-8 flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EEF4FF]">
                        <Sparkles size={20} className="text-[#2563EB]" />
                    </div>
                    <div>
                        <h1 className="text-[28px] font-semibold text-[#101828] font-poppins">Write with AI</h1>
                        <p className="text-sm text-[#667085]">
                            Every story is checked against the whole library and every earlier draft, so each one is new.
                        </p>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-6">
                    <div className="space-y-6">
                        {/* Brief */}
                        <div className="bg-white border border-gray-200 rounded-2xl">
                            <div className="border-b border-gray-100 px-6 py-5">
                                <h2 className="text-[17px] font-semibold text-[#101828]">Story brief</h2>
                                <p className="text-sm text-[#667085] mt-0.5">Type a topic, pick a suggested one, or leave it empty for a fresh idea.</p>
                            </div>
                            <div className="p-6 space-y-5">
                                <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                                    <div>
                                        <label className="block mb-1.5 text-[13px] font-semibold text-gray-700">Category</label>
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
                                        <label className="block mb-1.5 text-[13px] font-semibold text-gray-700">Age</label>
                                        <Select value={ageBand} onChange={setAgeBand}>
                                            {(options?.age_bands ?? [{ key: "6-8", label: "6-8 years" }]).map((b) => (
                                                <option key={b.key} value={b.key}>
                                                    {b.label}
                                                </option>
                                            ))}
                                        </Select>
                                    </div>
                                    <div>
                                        <label className="block mb-1.5 text-[13px] font-semibold text-gray-700">Pages</label>
                                        <input
                                            type="number"
                                            min={options?.pages.min ?? 4}
                                            max={options?.pages.max ?? 16}
                                            value={pages}
                                            onChange={(e) => setPages(Number(e.target.value))}
                                            onBlur={() => setPages((p) => Math.min(options?.pages.max ?? 16, Math.max(options?.pages.min ?? 4, Math.round(p) || 8)))}
                                            className="w-full h-11 rounded-[10px] border border-gray-300 bg-white px-3 text-sm text-[#101828] outline-none focus:border-blue-500"
                                        />
                                    </div>
                                    <div>
                                        <label className="block mb-1.5 text-[13px] font-semibold text-gray-700">Tone</label>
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
                                    <label className="block mb-1.5 text-[13px] font-semibold text-gray-700">Topic (optional)</label>
                                    <textarea
                                        value={topic}
                                        onChange={(e) => setTopic(e.target.value)}
                                        rows={3}
                                        maxLength={1000}
                                        placeholder="e.g. A little turtle who is afraid of the big waves learns to swim with her grandmother"
                                        className="w-full resize-y rounded-[10px] border border-gray-300 px-3 py-2 text-sm text-[#101828] placeholder:text-gray-400 outline-none focus:border-blue-500"
                                    />
                                </div>

                                <div className="flex flex-wrap justify-end gap-3">
                                    <button
                                        type="button"
                                        onClick={suggest}
                                        disabled={ideasLoading || busy}
                                        className="flex items-center gap-2 rounded-[10px] border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 disabled:opacity-50"
                                    >
                                        {ideasLoading ? <Loader2 size={16} className="animate-spin" /> : <Lightbulb size={16} />}
                                        {topic.trim() ? "Ideas around this topic" : "Suggest topics"}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={write}
                                        disabled={busy}
                                        className="flex items-center gap-2 rounded-[10px] bg-[#2563EB] px-5 py-2 text-sm font-medium text-white transition-all hover:bg-[#1D4ED8] disabled:opacity-50"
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
                                                className={`text-left rounded-xl border p-4 transition-colors hover:border-blue-400 hover:bg-[#F8FAFF] ${topic === idea.topic ? "border-blue-400 bg-[#F8FAFF]" : "border-gray-200"}`}
                                            >
                                                <p className="text-sm font-semibold text-[#101828]">{idea.title}</p>
                                                <p className="mt-1 text-[13px] leading-relaxed text-gray-600">{idea.topic}</p>
                                                <p className="mt-2 text-xs text-[#667085]">{idea.why}</p>
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Writing */}
                        {busy && (
                            <div className="flex items-center gap-4 rounded-2xl border border-blue-100 bg-[#F8FAFF] p-6">
                                <Loader2 size={22} className="animate-spin text-[#2563EB]" />
                                <div>
                                    <p className="text-sm font-semibold text-[#101828]">Writing, checking and editing the story...</p>
                                    <p className="text-xs text-[#667085]">Usually about a minute. {elapsed > 0 && `${elapsed}s`}</p>
                                </div>
                            </div>
                        )}

                        {draft?.status === "failed" && (
                            <div className="rounded-2xl border border-red-100 bg-red-50 p-5 text-sm text-red-700">
                                {draft.error || "The story could not be written."}
                            </div>
                        )}

                        {/* Draft */}
                        {story && draft && (
                            <div className="bg-white border border-gray-200 rounded-2xl">
                                <div className="border-b border-gray-100 px-6 py-5 flex flex-wrap items-start justify-between gap-4">
                                    <div>
                                        <div className="flex items-center gap-2">
                                            <h2 className="text-[20px] font-semibold text-[#101828] font-poppins">{story.title}</h2>
                                            <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_STYLE[draft.status]}`}>{draft.status}</span>
                                        </div>
                                        <div className="mt-2 flex flex-wrap gap-2 text-xs">
                                            {review && (
                                                <span
                                                    className={`rounded-full px-2.5 py-1 ${review.pass ? "bg-green-50 text-green-700" : "bg-amber-50 text-amber-700"}`}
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
                                                <span className="rounded-full bg-gray-100 px-2.5 py-1 text-gray-600" title="How alike this story is to the closest story we already have">
                                                    Closest: “{q.closest.title}” ({Math.round(q.closest.score * 100)}% alike)
                                                </span>
                                            )}
                                            {q?.compared_with !== undefined && (
                                                <span className="rounded-full bg-gray-100 px-2.5 py-1 text-gray-600">Checked against {q.compared_with} stories</span>
                                            )}
                                            <span className="rounded-full bg-gray-100 px-2.5 py-1 text-gray-600">
                                                {draft.page_count} pages · ages {draft.age_band} · ${Number(draft.cost_usd).toFixed(3)}
                                            </span>
                                        </div>
                                        {!!q?.hard?.length && <p className="mt-2 text-xs text-amber-700">Still to fix by hand: {q.hard.join("; ")}</p>}
                                        {q?.renamed?.map((r) => (
                                            <p key={r.from} className="mt-2 text-xs text-amber-700">
                                                “{r.from}” from your topic was renamed (the story uses {r.to.join(", ")}):{" "}
                                                {r.reason === "overused"
                                                    ? "it is on the list of worn-out names that stories keep reaching for."
                                                    : "an earlier AI draft already uses it."}{" "}
                                                You can change it back in the page texts when you save the story.
                                            </p>
                                        ))}
                                        {review && !review.pass && review.problems.length > 0 && (
                                            <ul className="mt-2 list-disc pl-5 text-xs text-[#667085]">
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
                                            className="flex items-center gap-2 rounded-[10px] border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                                        >
                                            Open saved story <ArrowRight size={16} />
                                        </button>
                                    ) : (
                                        <div className="flex flex-wrap gap-2">
                                            <button
                                                type="button"
                                                onClick={discard}
                                                disabled={draft.status !== "ready"}
                                                className="flex items-center gap-1.5 rounded-[10px] border border-gray-300 px-3 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50 disabled:opacity-40"
                                            >
                                                <Trash2 size={15} /> Discard
                                            </button>
                                            <button
                                                type="button"
                                                onClick={write}
                                                disabled={busy}
                                                className="flex items-center gap-1.5 rounded-[10px] border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-40"
                                            >
                                                <RotateCcw size={15} /> Write another
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => router.push(`/admin-story/generate/ai/${draft.draft_id}`)}
                                                className="flex items-center gap-1.5 rounded-[10px] bg-[#2563EB] px-4 py-2 text-sm font-medium text-white hover:bg-[#1D4ED8]"
                                            >
                                                Use this story <ArrowRight size={15} />
                                            </button>
                                        </div>
                                    )}
                                </div>

                                <div className="p-6 space-y-5">
                                    {draft.topic && (
                                        <p className="text-xs text-[#667085]">
                                            <span className="font-semibold">Topic:</span> {draft.topic}
                                        </p>
                                    )}
                                    {story.characters.length > 0 && (
                                        <div className="rounded-xl border border-gray-100 bg-[#F9FAFB] p-4">
                                            <p className="mb-2 flex items-center gap-2 text-[13px] font-semibold text-gray-700">
                                                <Users size={15} /> Characters (keep these looks in every picture)
                                            </p>
                                            <ul className="space-y-1 text-[13px] text-gray-600">
                                                {story.characters.map((c) => (
                                                    <li key={c.name}>
                                                        <span className="font-medium text-[#101828]">{c.name}:</span> {c.look}
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    )}
                                    {story.cover_picture && (
                                        <p className="flex gap-2 text-[13px] text-gray-600">
                                            <ImageIcon size={15} className="mt-0.5 shrink-0 text-gray-400" />
                                            <span>
                                                <span className="font-semibold text-gray-700">Cover:</span> {story.cover_picture}
                                            </span>
                                        </p>
                                    )}
                                    <ol className="space-y-4">
                                        {story.pages.map((p, i) => (
                                            <li key={i} className="rounded-xl border border-gray-200 p-4">
                                                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#8A8A8A]">Page {i + 1}</p>
                                                <p className="whitespace-pre-line text-sm leading-relaxed text-[#101828]">{p.text}</p>
                                                {p.picture && (
                                                    <p className="mt-3 flex gap-2 rounded-lg bg-[#F8FAFF] px-3 py-2 text-xs text-[#3B5BAA]">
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
                    <div className="bg-white border border-gray-200 rounded-2xl self-start lg:sticky lg:top-6">
                        <div className="border-b border-gray-100 px-5 py-4">
                            <h2 className="text-[15px] font-semibold text-[#101828]">Recent drafts</h2>
                            <p className="text-xs text-[#667085] mt-0.5">Discarded drafts are remembered too, so they are never written again.</p>
                        </div>
                        <ul className="max-h-[70vh] overflow-y-auto p-2">
                            {recent.length === 0 && <li className="px-3 py-6 text-center text-sm text-gray-400">No drafts yet</li>}
                            {recent.map((d) => (
                                <li key={d.draft_id}>
                                    <button
                                        type="button"
                                        onClick={() => openDraft(d.draft_id)}
                                        className={`w-full rounded-lg px-3 py-2.5 text-left transition-colors hover:bg-gray-50 ${draft?.draft_id === d.draft_id ? "bg-[#F8FAFF]" : ""}`}
                                    >
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="truncate text-sm font-medium text-[#101828]">{d.title || d.topic || "Untitled"}</span>
                                            <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium ${STATUS_STYLE[d.status]}`}>{d.status}</span>
                                        </div>
                                        <p className="mt-0.5 text-xs text-gray-400">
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
