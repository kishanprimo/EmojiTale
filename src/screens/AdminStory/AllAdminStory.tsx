"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import { proxiedImage } from "@/lib/imageProxy";
import { useRouter } from "next/navigation";
import DashboardLayout from "@/layouts/DashboardLayout";
import TableHeader from "@/components/common/TableHeader";
import Pagination from "@/components/common/Pagination";
import TableSkeleton from "@/components/common/TableSkeleton";
import DateTime from "@/components/common/DateTime";
import Action from "@/components/common/Action";
import TogglableSwitch from "@/components/common/TogglableSwitch";
import CategoriesDeleteModal from "@/components/common/CategoriesDeleteModal";
import { SearchX, X, ChevronLeft, ChevronRight, Plus, Languages } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { getAdminStories } from "@/store/slices/AdminStorySlices/adminStoryThunk";
import { updateAdminStory } from "@/store/slices/AdminStorySlices/updateAdminStoryThunk";
import { deleteAdminStory } from "@/store/slices/AdminStorySlices/deleteAdminStoryThunk";
import { toggleStoryPremiumStatus, toggleStoryStatus } from "@/store/slices/AdminStorySlices/adminStorySlice";
import { toast } from "react-hot-toast";
import { AdminStoryItem } from "@/types/AdminStoryTypes/adminStoryTypes";
import NarrationPanel from "./NarrationPanel";
import StudioLink from "./StudioLink";
import StoryVoicePreview from "./StoryVoicePreview";
import { getLanguages } from "@/store/slices/LanguageSlices/languageThunk";
import { PageHeader, EmptyState } from "@/components/ui/kit";
import Link from "next/link";
import { costsApi, StoryCost, usd } from "@/lib/costsApi";

const sortedMedia = (story: AdminStoryItem) =>
    [...story.media].sort((a, b) => a.sort_order - b.sort_order);

export default function AllAdminStory() {
    const dispatch = useAppDispatch();
    const router = useRouter();
    const { stories, pagination, loading } = useAppSelector((state) => state.adminStory);
    const { languages } = useAppSelector((state) => state.language);
    const [languageId, setLanguageId] = useState<number | "">("");

    const [cacheBust] = useState(() => Date.now());
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(10);
    const [viewStory, setViewStory] = useState<AdminStoryItem | null>(null);
    const [modalPageIndex, setModalPageIndex] = useState(0);
    const [deleteId, setDeleteId] = useState<number | null>(null);
    const [deleteLoading, setDeleteLoading] = useState(false);
    /** AI spend per story on this page, by id (admin-only endpoint; the app never sees it). */
    const [costs, setCosts] = useState<Record<number, StoryCost>>({});
    /** Ages changed here, shown until the list reloads. */
    const [ageEdits, setAgeEdits] = useState<Record<number, string>>({});
    const storyIds = stories.map((s) => s.adminstory_id).join(",");

    useEffect(() => {
        if (!storyIds) return;
        costsApi
            .storyCosts(storyIds.split(",").map(Number))
            .then((rows) => setCosts(Object.fromEntries(rows.map((c) => [c.adminstory_id, c]))))
            .catch(() => undefined);
    }, [storyIds]);


 useEffect(() => {
    dispatch(getAdminStories({ page, limit }));
}, [dispatch, page, limit]);

useEffect(() => {
    dispatch(getLanguages({ page: 1, limit: 100 }));
}, [dispatch]);

    

    const openStory = (story: AdminStoryItem) => {
        setViewStory(story);
        setModalPageIndex(0);
    };

    const handleToggle = async (id: number, currentActive: boolean) => {
        dispatch(toggleStoryStatus(id));
        const formData = new FormData();
        formData.append("is_active", String(!currentActive));
        try {
            await dispatch(updateAdminStory({ id, formData })).unwrap();
        } catch {
            dispatch(toggleStoryStatus(id));
            toast.error("Failed to update status");
        }
    };


    const handleAgeChange = async (id: number, previous: string, next: string) => {
        setAgeEdits((a) => ({ ...a, [id]: next }));
        const formData = new FormData();
        formData.append("age_range", next);
        try {
            await dispatch(updateAdminStory({ id, formData })).unwrap();
            toast.success(`Age set to ${next}`);
        } catch {
            setAgeEdits((a) => ({ ...a, [id]: previous }));
            toast.error("Failed to update age");
        }
    };

    const handleToggleIsPremium = async (id: number, currentActive: boolean) => {
    dispatch(toggleStoryPremiumStatus(id));
    const formData = new FormData();
    formData.append("is_premium", String(!currentActive));
    try {
        await dispatch(updateAdminStory({ id, formData })).unwrap();
    } catch {
        dispatch(toggleStoryPremiumStatus(id));
        toast.error("Failed to update status");
    }
};

    const handleDeleteConfirm = async () => {
        if (!deleteId) return;
        setDeleteLoading(true);
        try {
            await dispatch(deleteAdminStory(deleteId)).unwrap();
            toast.success("Story deleted successfully");
            dispatch(getAdminStories({ page, limit, language_id: languageId || undefined }));
        } catch {
            toast.error("Failed to delete story");
        } finally {
            setDeleteLoading(false);
            setDeleteId(null);
        }
    };

    return (
        <DashboardLayout>
            <div className="et-page">

                <PageHeader
                    title="Story library"
                    description="The stories every family can read in the app. Open one to listen, check its pages, or take it into the studio."
                    actions={
                        <button
                            onClick={() => router.push("/admin-story/generate")}
                            className="et-btn et-btn-primary"
                        >
                            <Plus size={16} /> Add story
                        </button>
                    }
                />
                  <div className="mb-4 flex flex-wrap hidden items-center gap-3">
                    <div className="relative">
                        <Languages size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                        <select
                            value={languageId}
                            onChange={(e) => { setLanguageId(e.target.value ? Number(e.target.value) : ""); setPage(1); }}
                            className="et-select min-w-[240px] pl-9"
                        >
                            <option value="">Default language</option>
                            {languages.map((lang) => (
                                <option key={lang.language_id} value={lang.language_id}>
                                    {lang.flag ? `${lang.flag} ` : ""}{lang.name} ({lang.code.toUpperCase()})
                                </option>
                            ))}
                        </select>
                    </div>
                    {languageId !== "" && (
                        <button
                            type="button"
                            onClick={() => { setLanguageId(""); setPage(1); }}
                            className="et-btn et-btn-sm et-btn-secondary"
                        >
                            Reset
                        </button>
                    )}
                </div>

                <div className="et-panel overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="et-table et-pin-last min-w-[1280px]">
                            <TableHeader
                                showCheckbox={false}
                                columns={[
                                    { label: "ID" },
                                    { label: "Cover" },
                                    { label: "First page" },
                                    { label: "Title" },
                                    { label: "Category" },
                                    { label: "Opening" },
                                    { label: "Status" },
                                     { label: "Pro only" },
                                    { label: "Age" },
                                    { label: "Created" },
                                    { label: "AI cost" },
                                    { label: "Actions", className: "text-center" },
                                ]}
                            />
                            <tbody>
                                {loading ? (
                                    <TableSkeleton rows={limit} />
                                ) : stories.length > 0 ? (
                                    stories.map((story) => {
                                        const media = sortedMedia(story);
                                        const firstPage = media[0];
                                        return (
                                            <tr key={story.adminstory_id}>
                                                <td className="et-id">
                                                    #{story.adminstory_id}
                                                </td>
                                                <td>
                                                    {story.cover_image ? (
                                                        <Image
                                                            src={proxiedImage(story.cover_image, cacheBust)!}
                                                            alt={`${story.title} cover`}
                                                            width={48}
                                                            height={48}
                                                            className="h-10 w-10 rounded-[6px] object-cover border border-[var(--color-line)]"
                                                        />
                                                    ) : (
                                                        <div className="et-well h-10 w-10 flex items-center justify-center text-xs text-[var(--color-faint)]">
                                                            —
                                                        </div>
                                                    )}
                                                </td>
                                                <td>
                                                    {firstPage ? (
                                                        <div className="relative h-10 w-10 shrink-0">
                                                            <Image
                                                                src={proxiedImage(firstPage.image, cacheBust)!}
                                                                alt={story.title}
                                                                width={48}
                                                                height={48}
                                                                className="h-10 w-10 rounded-[6px] object-cover border border-[var(--color-line)]"
                                                            />
                                                            {media.length > 1 && (
                                                                <span className="absolute -right-1.5 -top-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[var(--color-plum)] px-1 text-[10px] font-semibold text-white ring-2 ring-white">
                                                                    {media.length}
                                                                </span>
                                                            )}
                                                        </div>
                                                    ) : (
                                                        <div className="et-well h-10 w-10 flex items-center justify-center text-xs text-[var(--color-faint)]">
                                                            —
                                                        </div>
                                                    )}
                                                </td>
                                                <td className="min-w-[220px] max-w-[280px]">
                                                    <p className="truncate text-[13.5px] font-semibold text-[var(--color-ink)]" title={story.title}>{story.title}</p>
                                                </td>
                                                <td className="whitespace-nowrap text-[var(--color-ink-2)]">
                                                    {story.category?.storycategory_name ?? "—"}
                                                </td>
                                                <td className="min-w-[240px] max-w-[300px] text-[var(--color-muted)]">
                                                    <p className="truncate" title={firstPage?.content ?? undefined}>{firstPage?.content ?? "—"}</p>
                                                    {media.length > 1 && (
                                                        <p className="mt-0.5 whitespace-nowrap text-[12px] font-medium text-[var(--color-plum)]">+{media.length - 1} more page{media.length - 1 > 1 ? "s" : ""}</p>
                                                    )}
                                                </td>
                                                <td>
                                                    <TogglableSwitch
                                                        isActive={story.is_active}
                                                        onToggle={() => handleToggle(story.adminstory_id, story.is_active)}
                                                    />
                                                </td>

                                                 <td>
                                                    <TogglableSwitch
                                                        isActive={story.is_premium}
                                                        onToggle={() => handleToggleIsPremium(story.adminstory_id, story.is_premium)}
                                                    />
                                                </td>
                                                <td>
                                                    {(() => {
                                                        const age = ageEdits[story.adminstory_id] ?? story.age_range ?? "3+";
                                                        return (
                                                            <select
                                                                aria-label={`Age for ${story.title}`}
                                                                className="et-select !min-h-[32px] w-auto min-w-[72px] !py-1 !pl-2.5 !pr-7 text-[13px]"
                                                                value={age}
                                                                onChange={(e) => handleAgeChange(story.adminstory_id, age, e.target.value)}
                                                            >
                                                                {["2+", "3+", "4+", "5+", "6+", "7+", "8+"].map((a) => (
                                                                    <option key={a} value={a}>
                                                                        {a}
                                                                    </option>
                                                                ))}
                                                            </select>
                                                        );
                                                    })()}
                                                </td>
                                                <td>
                                                    <DateTime
                                                        date={new Date(story.createdAt).toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" })}
                                                        time={new Date(story.createdAt).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true })}
                                                    />
                                                </td>
                                                <td className="whitespace-nowrap">
                                                    <StoryCostCell cost={costs[story.adminstory_id]} id={story.adminstory_id} />
                                                </td>
                                                <td className="whitespace-nowrap text-center">
                                                    <Action
                                                        showView
                                                        showEdit
                                                        showDelete
                                                        onView={() => openStory(story)}
                                                        onEdit={() => router.push(`/admin-story/edit/${story.adminstory_id}`)}
                                                        onDelete={() => setDeleteId(story.adminstory_id)}
                                                    />
                                                </td>
                                            </tr>
                                        );
                                    })
                                ) : (
                                    <tr>
                                        <td colSpan={12} className="!p-0">
                                            <EmptyState
                                                icon={<SearchX size={24} />}
                                                title="No stories in the library yet"
                                                body="Add a story to start the library. Families see it once it is switched on."
                                            />
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                <div className="mt-4 w-full">
                    <Pagination
                        currentPage={pagination.page}
                        totalPages={pagination.totalPages}
                        rowsPerPage={pagination.limit}
                        onPageChange={(newPage) => setPage(newPage)}
                        onRowsPerPageChange={(rows) => { setLimit(rows); setPage(1); }}
                        rowsPerPageOptions={[5, 10, 20, 50]}
                        showRowsPerPage
                        showPageInfo
                    />
                </div>
            </div>

            {/* View Modal */}
            {viewStory && (() => {
                const media = sortedMedia(viewStory);
                const currentPage = media[modalPageIndex];
                return (
                    <div
                        className="et-backdrop"
                        onClick={() => setViewStory(null)}
                    >
                        <div
                            className="et-modal relative max-w-2xl max-h-[88vh] overflow-y-auto"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-[#EFEBF4] bg-white px-6 py-4">
                                <div className="flex items-center gap-3">
                                    <Image
                                        src={proxiedImage(currentPage?.image, cacheBust) ?? "/globe.svg"}
                                        alt={viewStory.title}
                                        width={40}
                                        height={40}
                                        className="h-11 w-11 rounded-[12px] object-cover border border-[#EFEBF4]"
                                    />
                                    <div className="min-w-0">
                                        <h2 className="et-section-title truncate">{viewStory.title}</h2>
                                        <p className="text-[13px] text-[#6C6580]">
                                            {viewStory.category?.storycategory_name} · #{viewStory.adminstory_id}
                                        </p>
                                    </div>
                                </div>
                                <button
                                    onClick={() => setViewStory(null)}
                                    aria-label="Close"
                                    className="et-icon-btn shrink-0"
                                >
                                    <X size={18} />
                                </button>
                            </div>

                            <div className="p-6 space-y-5">
                                <div className="flex flex-wrap gap-2">
                                    <span className={`et-chip ${viewStory.is_active ? "!bg-[#E9F6EE] !text-[#21794A]" : "!bg-[#FDF1F3] !text-[#C8324A]"}`}>
                                        {viewStory.is_active ? "Active" : "Inactive"}
                                    </span>
                                    <span className="et-chip !bg-[#F1ECFA] !text-[#552F92]">
                                        {viewStory.category?.storycategory_name}
                                    </span>
                                    <span className="et-chip">
                                        {new Date(viewStory.createdAt).toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" })}
                                    </span>
                                </div>

                                <NarrationPanel key={viewStory.adminstory_id} storyId={viewStory.adminstory_id} />
                                <StudioLink key={`studio-${viewStory.adminstory_id}`} storyId={viewStory.adminstory_id} />
                                {media.length > 0 && (
                                    <StoryVoicePreview
                                        key={`voice-${viewStory.adminstory_id}`}
                                        storyId={viewStory.adminstory_id}
                                        languages={languages}
                                        pageIndex={modalPageIndex}
                                        onPageChange={setModalPageIndex}
                                    />
                                )}

                                {media.length > 0 ? (
                                    <div className="et-well p-5 space-y-4">
                                        <div className="flex items-center justify-between">
                                            <p className="text-[13.5px] font-semibold text-[#6C6580]">
                                                Page {modalPageIndex + 1} of {media.length}
                                            </p>
                                            {media.length > 1 && (
                                                <div className="flex items-center gap-1">
                                                    <button
                                                        type="button"
                                                        onClick={() => setModalPageIndex((i) => Math.max(0, i - 1))}
                                                        disabled={modalPageIndex === 0}
                                                        aria-label="Previous page"
                                                        className="et-icon-btn disabled:cursor-not-allowed disabled:opacity-40"
                                                    >
                                                        <ChevronLeft size={14} />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => setModalPageIndex((i) => Math.min(media.length - 1, i + 1))}
                                                        disabled={modalPageIndex === media.length - 1}
                                                        aria-label="Next page"
                                                        className="et-icon-btn disabled:cursor-not-allowed disabled:opacity-40"
                                                    >
                                                        <ChevronRight size={14} />
                                                    </button>
                                                </div>
                                            )}
                                        </div>

                                        {currentPage && (
                                            <>
                                                <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[16px] border border-[#EFEBF4] bg-white">
                                                    <Image
                                                        src={proxiedImage(currentPage.image, cacheBust)!}
                                                        alt={`Page ${modalPageIndex + 1}`}
                                                        fill
                                                        className="object-cover"
                                                    />
                                                </div>
                                                <p className="max-w-[60ch] text-[16px] leading-[1.75] text-[#3E3650] whitespace-pre-wrap">{currentPage.content}</p>
                                            </>
                                        )}
                                    </div>
                                ) : (
                                    <div className="et-well p-5">
                                        <p className="text-sm text-[#6C6580]">This story has no pages yet. Edit it to add some.</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                );
            })()}

            {deleteId !== null && (
                <CategoriesDeleteModal
                    onClose={() => setDeleteId(null)}
                    onConfirm={handleDeleteConfirm}
                    loading={deleteLoading}
                />
            )}
        </DashboardLayout>
    );
}

/** Total AI spend of one library story, split into writing / languages / voice. */
function StoryCostCell({ cost, id }: { cost?: StoryCost; id: number }) {
    if (!cost) return <span className="text-[#A6A0B5]">…</span>;
    const parts = [
        ["Writing", cost.writing_usd],
        ["Languages", cost.languages_usd],
        ["Voice", cost.voice_usd],
        ["Other", cost.other_usd],
    ].filter(([, v]) => (v as number) > 0) as [string, number][];
    return (
        <div title="AI spend recorded for this story since 10 Dec 2026, plus its Write with AI draft. Earlier translation and voice spend was not linked to stories.">
            <p className="font-semibold tabular-nums text-[#221A30]">{usd(cost.total_usd)}</p>
            {parts.length > 0 && (
                <p className="text-[12px] tabular-nums text-[#8A8399]">{parts.map(([k, v]) => `${k} ${usd(v)}`).join(" · ")}</p>
            )}
            {cost.calls > 0 && (
                <Link href={`/costs?tab=log&adminstory_id=${id}`} className="text-[12.5px] font-semibold text-[#6A3DB0] hover:underline">
                    {cost.calls} calls →
                </Link>
            )}
        </div>
    );
}
