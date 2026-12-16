"use client";

import React, { useEffect, useRef, useState, type ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { proxiedImage } from "@/lib/imageProxy";
import { toast } from "react-hot-toast";
import { Loader2, ChevronLeft, ChevronRight, Sparkles, ImageIcon, Plus, Trash2 } from "lucide-react";
import DashboardLayout from "@/layouts/DashboardLayout";
import { PageHeader } from "@/components/ui/kit";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { generateAdminStory } from "@/store/slices/AdminStorySlices/generateStoryThunk";
import { resetGenerateStory } from "@/store/slices/AdminStorySlices/generateStorySlice";
import { updateAdminStory } from "@/store/slices/AdminStorySlices/updateAdminStoryThunk";
import { resetUpdateAdminStory } from "@/store/slices/AdminStorySlices/updateAdminStorySlice";
import { getStoryCategories } from "@/store/slices/StoryCategorySlices/storyCategoryThunk";
import { getLanguages } from "@/store/slices/LanguageSlices/languageThunk";
import { AdminStoryItem } from "@/types/AdminStoryTypes/adminStoryTypes";
import { AiDraft } from "@/types/AdminStoryTypes/adminStoryAiTypes";

interface StoryPage {
    id: string;
    content: string;
    image: File | null;
    preview: string;
    fileName: string;
    storymedia_id?: number; // existing media id for edit
    originalContent?: string; // content as loaded, to detect edits
    picture?: string; // AI draft: what the illustrator should draw for this page
}

interface Props {
    editItem?: AdminStoryItem;
    extraSection?: React.ReactNode;
    /** An AI draft to turn into a library story: text is filled in, the admin adds the pictures. */
    draft?: AiDraft;
}

const makePage = (): StoryPage => ({
    id: Math.random().toString(36).slice(2),
    content: "",
    image: null,
    preview: "",
    fileName: "No file chosen",
});

export default function GenerateStory({ editItem, extraSection, draft }: Props) {
    const dispatch = useAppDispatch();
    const router = useRouter();

    const isEdit = !!editItem;

    const { loading: generateLoading, success: generateSuccess } = useAppSelector((state) => state.generateStory);
    const { loading: updateLoading, success: updateSuccess } = useAppSelector((state) => state.updateAdminStory);

    const loading = isEdit ? updateLoading : generateLoading;
    const success = isEdit ? updateSuccess : generateSuccess;

    const { categories } = useAppSelector((state) => state.storyCategory);

    const [title, setTitle] = useState(editItem?.title ?? draft?.story?.title ?? "");
    const [categoryId, setCategoryId] = useState<number | "">(editItem?.storycategory_id ?? draft?.storycategory_id ?? "");
    const [isActive, setIsActive] = useState(editItem?.is_active ?? true);
    const [coverImage, setCoverImage] = useState<File | null>(null);
    const [coverPreview, setCoverPreview] = useState<string>(editItem?.cover_image ?? "");
    const [coverFileName, setCoverFileName] = useState("No file chosen");
    const [pages, setPages] = useState<StoryPage[]>(() => {
        if (editItem?.media?.length) {
            return [...editItem.media]
                .sort((a, b) => a.sort_order - b.sort_order)
                .map((m) => ({
                    id: String(m.storymedia_id),
                    content: m.content,
                    image: null,
                    preview: m.image,
                    fileName: "Existing image",
                    storymedia_id: m.storymedia_id,
                    originalContent: m.content,
                }));
        }
        if (draft?.story?.pages.length) {
            return draft.story.pages.map((p) => ({ ...makePage(), content: p.text, picture: p.picture }));
        }
        return [makePage()];
    });
    const [activeIndex, setActiveIndex] = useState(0);
    const [removedMediaIds, setRemovedMediaIds] = useState<number[]>([]);
    /** Languages besides English the admin picked for a new story. Nothing is picked for them. */
    const [langCodes, setLangCodes] = useState<string[]>([]);
    /** Who writes them: AI as soon as the story is saved, or the admin on the story page. */
    const [langMode, setLangMode] = useState<"ai" | "manual">("ai");
    const { languages } = useAppSelector((state) => state.language);
    const otherLanguages = languages.filter((l) => l.code.toLowerCase() !== "en");
    const toggleLang = (code: string) =>
        setLangCodes((prev) => (prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]));

    const createdUrlsRef = useRef<Set<string>>(new Set());

    useEffect(() => {
        dispatch(getStoryCategories({ page: 1, limit: 100 }));
        if (!isEdit) dispatch(getLanguages({ page: 1, limit: 100 }));
    }, [dispatch, isEdit]);

    useEffect(() => {
        if (!success) return;
        toast.success(isEdit ? "Story updated successfully!" : "Story generated successfully!");
        if (isEdit) dispatch(resetUpdateAdminStory());
        else dispatch(resetGenerateStory());
        // A story from an AI draft goes on to its narration step (handleSubmit navigates there).
        if (!draft) router.push("/admin-story/all");
    }, [success, dispatch, router, isEdit, draft]);

    useEffect(() => {
        return () => {
            createdUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
        };
    }, []);

    const addPage = () => {
        setPages((prev) => [...prev, makePage()]);
        setActiveIndex(pages.length);
    };

    const removePage = (id: string) => {
        setPages((prev) => {
            if (prev.length <= 1) return prev;
            const index = prev.findIndex((p) => p.id === id);
            const page = prev[index];
            if (page.storymedia_id) setRemovedMediaIds((ids) => [...ids, page.storymedia_id!]);
            const next = prev.filter((p) => p.id !== id);
            setActiveIndex((current) => Math.min(current >= index ? Math.max(0, current - 1) : current, next.length - 1));
            return next;
        });
    };

    const updateContent = (id: string, content: string) => {
        setPages((prev) => prev.map((p) => (p.id === id ? { ...p, content } : p)));
    };

    const handleImageChange = (id: string, e: ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const url = URL.createObjectURL(file);
        createdUrlsRef.current.add(url);
        setPages((prev) => prev.map((p) => (p.id === id ? { ...p, image: file, preview: url, fileName: file.name } : p)));
    };

    const handleCoverImageChange = (e: ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const url = URL.createObjectURL(file);
        createdUrlsRef.current.add(url);
        setCoverImage(file);
        setCoverPreview(url);
        setCoverFileName(file.name);
    };

    const handleSubmit = async () => {
        if (loading) return;
        const errors: string[] = [];
        if (!title.trim()) errors.push("Story title");
        if (!categoryId) errors.push("Story category");
        if (!isEdit && !coverImage) errors.push("Cover image");
        pages.forEach((page, i) => {
            if (!page.content.trim()) errors.push(`Page ${i + 1} text`);
            if (!isEdit && !page.image) errors.push(`Page ${i + 1} image`);
        });

        if (errors.length) {
            toast.error(`All fields are required: ${errors.join(", ")}`);
            return;
        }

        if (isEdit && pages.some((p) => !p.storymedia_id && !p.image)) {
            toast.error("Please choose an image for new pages");
            return;
        }

        const formData = new FormData();
        formData.append("title", title.trim());
        formData.append("storycategory_id", String(categoryId));
        formData.append("is_active", String(isActive));
        if (coverImage) formData.append("cover_image", coverImage);
        if (draft && !isEdit) formData.append("ai_draft_id", String(draft.draft_id));
        // Only these languages are written and voiced; the app shows every other language in English.
        if (!isEdit) {
            formData.append("languages", JSON.stringify(langCodes));
            formData.append("languages_mode", langMode);
        }

        if (isEdit) {
            formData.append("adminstory_id", String(editItem!.adminstory_id));

            // Brand-new pages (no storymedia_id): always send as content+images
            const newPages = pages.filter((p) => !p.storymedia_id);
            for (const page of newPages) {
                formData.append("content", page.content.trim());
                formData.append("images", page.image as File);
            }

            // Existing pages are edited in place (same id, same position), so the
            // story order never changes and untouched pictures are never re-uploaded.
            const mediaUpdates: { storymedia_id: number; content?: string; replace_image?: boolean }[] = [];
            for (const page of pages) {
                if (!page.storymedia_id) continue;
                const content = page.content.trim();
                const textChanged = content !== (page.originalContent ?? "").trim();
                if (!textChanged && !page.image) continue;
                mediaUpdates.push({
                    storymedia_id: page.storymedia_id,
                    ...(textChanged && { content }),
                    ...(page.image && { replace_image: true }),
                });
                if (page.image) formData.append("replace_images", page.image);
            }
            if (mediaUpdates.length) formData.append("media_updates", JSON.stringify(mediaUpdates));

            for (const id of removedMediaIds) {
                formData.append("remove_media_ids", String(id));
            }
            for (const page of pages) {
                if (page.storymedia_id) formData.append("page_order", String(page.storymedia_id));
            }
        } else {
            pages.forEach((page) => {
                formData.append("content", page.content.trim());
                formData.append("images", page.image as File);
            });
        }

        try {
            if (isEdit) {
                await dispatch(updateAdminStory({ id: editItem!.adminstory_id, formData })).unwrap();
            } else {
                const result = await dispatch(generateAdminStory(formData)).unwrap();
                const createdId = result?.data?.story?.adminstory_id;
                // Every new story opens its story page: its languages are written there, by AI or by hand.
                router.push(createdId ? `/admin-story/studio/${createdId}` : "/admin-story/all");
            }
        } catch (error: unknown) {
            toast.error(typeof error === "string" ? error : error instanceof Error ? error.message : "Something went wrong");
        }
    };

    const activePage = pages[activeIndex];

    return (
        <DashboardLayout>
            <div className="et-page">

                {/* Header */}
                <PageHeader
                    title={isEdit ? "Edit story" : draft ? "Save AI story" : "Add story"}
                    description={
                        isEdit
                            ? "Change the story's details and pages. Saved changes reach the app straight away."
                            : draft
                              ? "The text is filled in from the AI draft. Edit anything you like and add a picture for every page."
                              : "Give every page a picture and its text. You choose below who writes its other languages."
                    }
                />

                <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_400px] gap-6">

                    {/* Left — Form */}
                    <div className="et-panel flex flex-col">
                        <div className="et-panel-head">
                            <div>
                                <h2 className="et-section-title">Story details</h2>
                                <p className="et-section-sub">
                                    {isEdit ? "Title, category, cover and pages" : "Start with the title and cover, then write the pages"}
                                </p>
                            </div>
                        </div>

                        <div className="et-panel-body flex-1 space-y-6">
                            {/* Title */}
                            <div>
                                <label className="et-label">
                                    Story title <span className="text-[#C8324A]">*</span>
                                </label>
                                <input
                                    type="text"
                                    value={title}
                                    onChange={(e) => setTitle(e.target.value)}
                                    placeholder="The Moon Who Lost Her Glow"
                                    className="et-input"
                                />
                            </div>

                            <div className="grid gap-6 sm:grid-cols-2">
                            {/* Category */}
                            <div>
                                <label className="et-label">
                                    Category <span className="text-[#C8324A]">*</span>
                                </label>
                                <div>
                                    <select
                                        value={categoryId}
                                        onChange={(e) => setCategoryId(e.target.value ? Number(e.target.value) : "")}
                                        className="et-select"
                                    >
                                        <option value="">Select a category</option>
                                        {categories.map((cat) => (
                                            <option key={cat.storycategory_id} value={cat.storycategory_id}>
                                                {cat.storycategory_name}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            {/* Status */}
                            <div>
                                <label className="et-label">Status</label>
                                <div>
                                    <select
                                        value={String(isActive)}
                                        onChange={(e) => setIsActive(e.target.value === "true")}
                                        className="et-select"
                                    >
                                        <option value="true">Active</option>
                                        <option value="false">Inactive</option>
                                    </select>
                                </div>
                            </div>
                            </div>

                            {/* Languages (new stories only) */}
                            {!isEdit && (
                                <div>
                                    <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                                        <label className="et-label !mb-0">Languages</label>
                                        <div className="flex gap-2">
                                            <button
                                                type="button"
                                                onClick={() => setLangCodes(otherLanguages.map((l) => l.code.toLowerCase()))}
                                                className="et-btn et-btn-sm et-btn-secondary"
                                            >
                                                Select all
                                            </button>
                                            {langCodes.length > 0 && (
                                                <button type="button" onClick={() => setLangCodes([])} className="et-btn et-btn-sm et-btn-secondary">
                                                    Clear
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                    <div className="flex flex-wrap gap-2">
                                        <span className="inline-flex items-center gap-2 rounded-full border border-[#D9CBF0] bg-[#F6F1FD] px-3 py-1.5 text-[13px] font-semibold text-[#552F92]">
                                            English · original
                                        </span>
                                        {otherLanguages.map((l) => {
                                            const code = l.code.toLowerCase();
                                            const on = langCodes.includes(code);
                                            return (
                                                <label
                                                    key={l.language_id}
                                                    className={`inline-flex cursor-pointer select-none items-center gap-2 rounded-full border px-3 py-1.5 text-[13px] transition ${on ? "border-[#B9A3E0] bg-[#F6F1FD] font-semibold text-[#552F92]" : "border-[#E8E4EF] bg-white text-[#3E3650] hover:border-[#C9BFDB]"}`}
                                                >
                                                    <input type="checkbox" className="accent-[#6A3DB0]" checked={on} onChange={() => toggleLang(code)} />
                                                    {l.flag ? `${l.flag} ` : ""}
                                                    {l.name}
                                                </label>
                                            );
                                        })}
                                    </div>
                                    {langCodes.length > 0 && (
                                        <fieldset className="mt-3 grid gap-2 sm:grid-cols-2">
                                            <legend className="et-label">Who writes them?</legend>
                                            {(
                                                [
                                                    ["ai", "Write with AI", "Starts when you save the story"],
                                                    ["manual", "Write myself", "You type every page on the story page"],
                                                ] as const
                                            ).map(([mode, label, help]) => (
                                                <label
                                                    key={mode}
                                                    className={`flex cursor-pointer items-start gap-2.5 rounded-[12px] border px-3 py-2.5 transition ${langMode === mode ? "border-[#B9A3E0] bg-[#F6F1FD]" : "border-[#E8E4EF] bg-white hover:border-[#C9BFDB]"}`}
                                                >
                                                    <input
                                                        type="radio"
                                                        name="lang-mode"
                                                        className="mt-0.5 accent-[#6A3DB0]"
                                                        checked={langMode === mode}
                                                        onChange={() => setLangMode(mode)}
                                                    />
                                                    <span>
                                                        <span className="block text-[13.5px] font-semibold text-[#221A30]">{label}</span>
                                                        <span className="block text-[12.5px] text-[#6C6580]">{help}</span>
                                                    </span>
                                                </label>
                                            ))}
                                        </fieldset>
                                    )}
                                    <p className="et-help mt-2">
                                        {langCodes.length
                                            ? langMode === "ai"
                                                ? `AI will write ${langCodes.length} language${langCodes.length > 1 ? "s" : ""}.`
                                                : `${langCodes.length} language${langCodes.length > 1 ? "s wait" : " waits"} for your text; until then the app shows English.`
                                            : "Only English: nothing is translated."}{" "}
                                        Nothing else is ever translated automatically; families using another language read this story in English. You can add a
                                        language later on the story page.
                                    </p>
                                </div>
                            )}

                            {/* Cover Image */}
                            <div>
                                <label className="et-label">
                                    Cover image {!isEdit && <span className="text-[#C8324A]">*</span>}
                                </label>
                                <div className="et-dropzone !flex-row !justify-start gap-3 px-3 py-2.5">
                                    <label className="et-btn et-btn-sm et-btn-secondary cursor-pointer whitespace-nowrap">
                                        <ImageIcon size={14} /> Choose image
                                        <input
                                            type="file"
                                            accept="image/*"
                                            className="hidden"
                                            onChange={handleCoverImageChange}
                                        />
                                    </label>
                                    <span className="min-w-0 truncate text-[13px] text-[#6C6580]">{coverFileName}</span>
                                </div>
                                {draft?.story?.cover_picture && (
                                    <p className="et-well mt-2 px-3 py-2 text-[13px] leading-relaxed text-[#552F92]">
                                        <span className="font-semibold">Cover idea:</span> {draft.story.cover_picture}
                                    </p>
                                )}
                                {coverPreview && (
                                    <div className="et-well mt-3 inline-block p-2">
                                        <Image
                                            src={proxiedImage(coverPreview)!}
                                            alt="Cover preview"
                                            width={160}
                                            height={160}
                                            unoptimized
                                            className="h-40 w-40 rounded-[12px] object-cover"
                                        />
                                    </div>
                                )}
                            </div>

                            {/* Pages */}
                            <div>
                                <label className="et-label">
                                    Pages <span className="text-[#C8324A]">*</span>
                                </label>
                                <p className="et-help -mt-1 mb-3">Each page is one picture and the words read with it. Click a page to see it in the preview.</p>
                                <div className="space-y-4">
                                    {pages.map((page, index) => (
                                        <div
                                            key={page.id}
                                            onClick={() => setActiveIndex(index)}
                                            className={`rounded-[16px] border p-4 space-y-3 cursor-pointer transition-colors ${activeIndex === index ? "border-[#6A3DB0] bg-[#FBF9FE] ring-4 ring-[#F1ECFA]" : "border-[#E8E4EF] hover:border-[#C9BFDB]"}`}
                                        >
                                            <div className="flex items-center justify-between">
                                                <h4 className="flex items-center gap-2 font-[family-name:var(--font-display)] text-[14px] font-semibold text-[#221A30]">
                                                    <span className={`flex h-6 min-w-6 items-center justify-center rounded-full px-1.5 text-[12px] ${activeIndex === index ? "bg-[#6A3DB0] text-white" : "bg-[#F1ECFA] text-[#552F92]"}`}>{index + 1}</span>
                                                    Page {index + 1}
                                                </h4>
                                                {pages.length > 1 && (
                                                    <button
                                                        type="button"
                                                        onClick={(e) => { e.stopPropagation(); removePage(page.id); }}
                                                        aria-label={`Remove page ${index + 1}`}
                                                        className="et-icon-btn danger"
                                                    >
                                                        <Trash2 size={16} />
                                                    </button>
                                                )}
                                            </div>

                                            <div className="et-dropzone !flex-row !justify-start gap-3 px-3 py-2.5">
                                                <label className="et-btn et-btn-sm et-btn-secondary cursor-pointer whitespace-nowrap">
                                                    <ImageIcon size={14} /> Choose image
                                                    <input
                                                        type="file"
                                                        accept="image/*"
                                                        className="hidden"
                                                        onChange={(e) => handleImageChange(page.id, e)}
                                                    />
                                                </label>
                                                <span className="min-w-0 truncate text-[13px] text-[#6C6580]">{page.fileName}</span>
                                            </div>
                                            {page.picture && (
                                                <p className="et-well px-3 py-2 text-[13px] leading-relaxed text-[#552F92]">
                                                    <span className="font-semibold">Picture idea:</span> {page.picture}
                                                </p>
                                            )}
                                            {page.preview && (
                                                <div className="et-well inline-block p-1.5">
                                                    <Image
                                                        src={proxiedImage(page.preview)!}
                                                        alt={`Page ${index + 1} preview`}
                                                        width={128}
                                                        height={128}
                                                        unoptimized
                                                        className="h-32 w-32 rounded-[12px] object-cover"
                                                    />
                                                </div>
                                            )}

                                            <textarea
                                                value={page.content}
                                                onChange={(e) => updateContent(page.id, e.target.value)}
                                                onClick={(e) => e.stopPropagation()}
                                                placeholder="Write what is read aloud on this page..."
                                                rows={draft ? 6 : 3}
                                                className="et-textarea text-[15px] leading-[1.7]"
                                            />
                                        </div>
                                    ))}

                                    <button
                                        type="button"
                                        onClick={addPage}
                                        className="et-dropzone w-full !flex-row py-3.5 text-[14px] font-medium text-[#552F92]"
                                    >
                                        <Plus size={16} /> Add page
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* Footer */}
                        <div className="et-panel-foot">
                            <button
                                type="button"
                                onClick={() => router.push("/admin-story/all")}
                                className="et-btn et-btn-secondary"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                onClick={handleSubmit}
                                disabled={loading}
                                className="et-btn et-btn-primary"
                            >
                                {loading ? (
                                    <><Loader2 size={16} className="animate-spin" /> {isEdit ? "Updating..." : "Generating..."}</>
                                ) : isEdit ? (
                                    "Save changes"
                                ) : (
                                    <><Sparkles size={16} /> {draft ? "Save story" : "Create story"}</>
                                )}
                            </button>
                        </div>
                    </div>

                    {/* Right — Preview */}
                    <div className="et-panel flex flex-col sticky top-6 self-start">
                        <div className="et-panel-head">
                            <div className="min-w-0">
                                <h2 className="et-section-title truncate">{title.trim() || "Page preview"}</h2>
                                <p className="et-section-sub">Page {activeIndex + 1} of {pages.length}</p>
                            </div>
                            {pages.length > 1 && (
                                <div className="flex items-center gap-1">
                                    <button
                                        type="button"
                                        onClick={() => setActiveIndex((i) => Math.max(0, i - 1))}
                                        disabled={activeIndex === 0}
                                        aria-label="Previous page"
                                        className="et-icon-btn disabled:cursor-not-allowed disabled:opacity-40"
                                    >
                                        <ChevronLeft size={16} />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setActiveIndex((i) => Math.min(pages.length - 1, i + 1))}
                                        disabled={activeIndex === pages.length - 1}
                                        aria-label="Next page"
                                        className="et-icon-btn disabled:cursor-not-allowed disabled:opacity-40"
                                    >
                                        <ChevronRight size={16} />
                                    </button>
                                </div>
                            )}
                        </div>
                        <div className="flex flex-col gap-5 p-5">
                            {activePage?.preview ? (
                                <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[16px] border border-[#EFEBF4] bg-[#FAF8FC]">
                                    <Image
                                        src={proxiedImage(activePage.preview)!}
                                        alt={`Page ${activeIndex + 1}`}
                                        fill
                                        unoptimized
                                        className="object-cover"
                                    />
                                </div>
                            ) : (
                                <div className="et-well flex aspect-[4/3] w-full flex-col items-center justify-center gap-3">
                                    <ImageIcon size={32} className="text-[#C9BFDB]" />
                                    <p className="text-[13.5px] text-[#8A8399]">This page has no picture yet</p>
                                </div>
                            )}
                            {activePage?.content && (
                                <p className="px-1 text-[15.5px] leading-[1.75] text-[#3E3650] line-clamp-[10] whitespace-pre-line">
                                    {activePage.content}
                                </p>
                            )}
                        </div>
                        <div className="et-well mx-5 mb-5 p-4">
                            <p className="mb-1 font-[family-name:var(--font-display)] text-[13px] font-semibold text-[#552F92]">How it works</p>
                            <p className="text-[13px] leading-relaxed text-[#6C6580]">
                                {draft
                                    ? "Add a picture for every page and save. Next you can review the story and its translations, then confirm the ElevenLabs audio."
                                    : "Add one or more pages, each with its own image and text. All pages are submitted together to generate a multi-page story."}
                            </p>
                            {!!draft?.story?.characters.length && (
                                <div className="mt-3 border-t border-[#E8E4EF] pt-3">
                                    <p className="mb-1 font-[family-name:var(--font-display)] text-[13px] font-semibold text-[#552F92]">Characters (same look on every page)</p>
                                    <ul className="space-y-1 text-[13px] leading-relaxed text-[#6C6580]">
                                        {draft.story.characters.map((c) => (
                                            <li key={c.name}>
                                                <b>{c.name}:</b> {c.look}
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
                {extraSection}
            </div>
        </DashboardLayout>
    );
}
