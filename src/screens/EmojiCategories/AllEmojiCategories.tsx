"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import DashboardLayout from "@/layouts/DashboardLayout";
import Search from "@/components/common/Search";
import TableHeader from "@/components/common/TableHeader";
import Pagination from "@/components/common/Pagination";
import TableSkeleton from "@/components/common/TableSkeleton";
import Action from "@/components/common/Action";
import Image from "next/image";
import { proxiedImage } from "@/lib/imageProxy";
import { Download, ChevronDown, SearchX } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { getEmojiCategories } from "@/store/slices/EmojiCategorySlices/emojiCategoryThunk";
import { setSelectedEmojiCategory } from "@/store/slices/EmojiCategorySlices/selectedEmojiCategorySlice";
import { useDebounce } from "@/hooks/useDebounce";
import { PageHeader, EmptyState } from "@/components/ui/kit";

export default function AllEmojiCategories() {
    const dispatch = useAppDispatch();
    const router = useRouter();
    const { categories, pagination, loading } = useAppSelector((state) => state.emojiCategories);

    const [searchTerm, setSearchTerm] = useState("");
    const debouncedSearch = useDebounce(searchTerm, 1000);
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(10);
    const [exportOpen, setExportOpen] = useState(false);

    useEffect(() => {
        setPage(1);
    }, [debouncedSearch]);

    useEffect(() => {
        dispatch(getEmojiCategories({ page, limit, search: debouncedSearch }));
    }, [dispatch, page, limit, debouncedSearch]);

    const handleExportCSV = () => {
        const headers = ["Category ID", "Name", "Premium", "Story Count", "Emoji Count"];
        const rows = categories.map((c) => [
            c.emoji_category_id,
            c.name,
            c.is_premium ? "Yes" : "No",
            c.story_count,
            c.emoji_count,
        ]);
        const csv = [headers, ...rows]
            .map((row) => row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))
            .join("\n");
        const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = "Emoji_Categories.csv";
        link.click();
        window.URL.revokeObjectURL(url);
    };

    return (
        <DashboardLayout>
            <div className="et-page">

                <PageHeader
                    title="Emoji categories"
                    description="The shelves emojis are grouped on in the story builder. Premium categories are marked for paid content."
                />

                {/* Filters */}
                <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="w-full sm:max-w-sm">
                        <Search
                            searchTerm={searchTerm}
                            setSearchTerm={setSearchTerm}
                            placeholder="Search categories"
                        />
                    </div>
                    <div className="relative shrink-0">
                        <button
                            onClick={() => setExportOpen(!exportOpen)}
                            className="et-btn et-btn-secondary"
                        >
                            <Download size={17} />
                            Export
                            <ChevronDown size={16} className={`transition ${exportOpen ? "rotate-180" : ""}`} />
                        </button>
                        {exportOpen && (
                            <div className="absolute right-0 z-50 mt-2 w-44 overflow-hidden rounded-[14px] border border-[#E8E4EF] bg-white p-1 shadow-[0_16px_32px_-16px_rgb(42_31_61/0.35)]">
                                <button
                                    onClick={() => { handleExportCSV(); setExportOpen(false); }}
                                    className="w-full rounded-[10px] px-3 py-2.5 text-left text-sm font-medium text-[#3E3650] transition-colors hover:bg-[#F1ECFA] hover:text-[#221A30]"
                                >
                                    Export as CSV
                                </button>
                            </div>
                        )}
                    </div>
                </div>

                {/* Table */}
                <div className="et-panel overflow-hidden">
                    <div className="w-full overflow-x-auto">
                        <table className="et-table min-w-[900px]">
                            <TableHeader
                                showCheckbox={false}
                                columns={[
                                    { label: "ID" },
                                    { label: "Picture" },
                                    { label: "Name" },
                                    { label: "Access" },
                                    { label: "Stories" },
                                    { label: "Emojis" },
                                    { label: "Action", className: "text-center" },
                                ]}
                            />
                            <tbody>
                                {loading ? (
                                    <TableSkeleton rows={limit} />
                                ) : categories.length > 0 ? (
                                    categories.map((cat) => (
                                        <tr key={cat.emoji_category_id}>
                                            <td className="et-id">
                                                #{cat.emoji_category_id}
                                            </td>
                                            <td className="w-[96px]">
                                                {cat.emoji_category_image ? (
                                                    <div className="et-well flex h-11 w-11 items-center justify-center rounded-[8px] p-1">
                                                        <Image
                                                            src={proxiedImage(cat.emoji_category_image)!}
                                                            alt={cat.name}
                                                            width={52}
                                                            height={52}
                                                            unoptimized
                                                            className="h-[52px] w-[52px] object-contain"
                                                        />
                                                    </div>
                                                ) : (
                                                    <div className="et-well flex h-11 w-11 items-center justify-center rounded-[8px] text-sm text-[#A6A0B5]">—</div>
                                                )}
                                            </td>
                                            <td>
                                                <span className="font-medium text-[#221A30]">{cat.name}</span>
                                            </td>
                                            <td>
                                                <span className={`et-chip ${cat.is_premium ? "bg-[#FFF4E0] text-[#9A5B00]" : ""}`}>
                                                    {cat.is_premium ? "Premium" : "Free"}
                                                </span>
                                            </td>
                                            <td className="tabular-nums">
                                                {cat.story_count}
                                            </td>
                                            <td className="tabular-nums">
                                                {cat.emoji_count}
                                            </td>
                                            <td className="text-center">
                                                <Action
                                                    showEdit
                                                    showDelete={false}
                                                    showView={false}
                                                    onEdit={() => {
                                                        dispatch(
                                                            setSelectedEmojiCategory({
                                                                emoji_category_id: cat.emoji_category_id,
                                                                name: cat.name,
                                                                is_premium: cat.is_premium,
                                                                emoji_category_image: cat.emoji_category_image,
                                                                translations: cat.translations || {},
                                                            })
                                                        );
                                                        router.push(`/emoji-categories/edit/${cat.emoji_category_id}`);
                                                    }}
                                                    onDelete={() => { }}
                                                />
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan={7} className="!p-0">
                                            <EmptyState
                                                icon={<SearchX size={26} />}
                                                title="No categories found"
                                                body={debouncedSearch ? `No results for "${debouncedSearch}". Try another name.` : "No emoji categories yet. Categories you add will show here."}
                                            />
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Pagination */}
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
        </DashboardLayout>
    );
}
