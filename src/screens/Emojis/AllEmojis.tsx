"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { proxiedImage } from "@/lib/imageProxy";
import DashboardLayout from "@/layouts/DashboardLayout";
import Search from "@/components/common/Search";
import TableHeader from "@/components/common/TableHeader";
import Pagination from "@/components/common/Pagination";
import TableSkeleton from "@/components/common/TableSkeleton";
import DateTime from "@/components/common/DateTime";
import Action from "@/components/common/Action";
import { Download, ChevronDown, SearchX } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { getEmojis } from "@/store/slices/EmojiSlices/emojiThunk";
import { setSelectedEmoji } from "@/store/slices/EmojiSlices/selectedEmojiSlice";

import { useDebounce } from "@/hooks/useDebounce";
import { PageHeader, EmptyState } from "@/components/ui/kit";

export default function AllEmojis() {
    const dispatch = useAppDispatch();
    const router = useRouter();
    const { emojis, pagination, loading } = useAppSelector((state) => state.emojis);

    const [cacheBust] = useState(() => Date.now());

    const [searchTerm, setSearchTerm] = useState("");
    const debouncedSearch = useDebounce(searchTerm, 1000);
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(10);
    const [exportOpen, setExportOpen] = useState(false);

    useEffect(() => {
        setPage(1);
    }, [debouncedSearch]);

    useEffect(() => {
        dispatch(getEmojis({ page, limit, search: debouncedSearch || undefined }));
    }, [dispatch, page, limit, debouncedSearch]);

    const handleExportCSV = () => {
        const headers = ["Emoji ID", "Emoji URL", "Category ID", "Category Name", "Created At", "Updated At"];
        const rows = emojis.map((e) => [
            e.emoji_id,
            e.emoji_url,
            e.emoji_category_id,
            e.category?.name ?? "—",
            new Date(e.createdAt).toLocaleString(),
            new Date(e.updatedAt).toLocaleString(),
        ]);
        const csv = [headers, ...rows]
            .map((row) => row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))
            .join("\n");
        const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = "Emojis.csv";
        link.click();
        window.URL.revokeObjectURL(url);
    };

    return (
        <DashboardLayout>
            <div className="et-page">

                <PageHeader
                    title="Emojis"
                    description="The emoji pictures children pick from when they build a story, grouped by category."
                />

                {/* Filters */}
                <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="w-full sm:max-w-sm">
                        <Search
                            searchTerm={searchTerm}
                            setSearchTerm={setSearchTerm}
                            placeholder="Search emojis"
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
                    <table className="et-table min-w-[700px]">
                        <TableHeader
                            showCheckbox={false}
                            columns={[
                                { label: "Emoji" },
                                { label: "Name" },
                                { label: "Category" },
                                { label: "Created" },
                                { label: "Updated" },
                                { label: "Action", className: "text-center" },
                            ]}
                        />
                        <tbody>
                            {loading ? (
                                <TableSkeleton rows={limit} />
                            ) : emojis.length > 0 ? (
                                emojis.map((emoji) => (
                                    <tr key={emoji.emoji_id}>
                                        <td className="w-[96px]">
                                            <div className="et-well flex h-11 w-11 items-center justify-center rounded-[8px] p-1">
                                                <Image
                                                    src={proxiedImage(emoji.emoji_url, cacheBust) ?? "/globe.svg"}
                                                    alt={`emoji-${emoji.emoji_id}`}
                                                    width={52}
                                                    height={52}
                                                    className="h-[52px] w-[52px] object-contain"
                                                />
                                            </div>
                                        </td>
                                        <td>
                                            <span className="font-medium text-[#221A30]">{emoji.emoji_name ?? "N/A"}</span>
                                            <span className="et-id mt-0.5 block">#{emoji.emoji_id}</span>
                                        </td>
                                        <td>
                                            <span className="et-chip">{emoji.category?.name ?? "—"}</span>
                                        </td>
                                        <td>
                                            <DateTime
                                                date={new Date(emoji.createdAt).toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" })}
                                                time={new Date(emoji.createdAt).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true })}
                                            />
                                        </td>
                                        <td>
                                            <DateTime
                                                date={new Date(emoji.updatedAt).toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" })}
                                                time={new Date(emoji.updatedAt).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true })}
                                            />
                                        </td>
                                        <td className="text-center">
                                            <Action
                                                showEdit
                                                showDelete={false}
                                                showView={false}
                                                onEdit={() => {
                                                    dispatch(setSelectedEmoji({
                                                        emoji_id: emoji.emoji_id,
                                                        emoji_url: emoji.emoji_url,
                                                        emoji_category_id: emoji.emoji_category_id,
                                                        emoji_name: emoji.emoji_name ?? "",
                                                    }));
                                                    router.push(`/emojis/edit/${emoji.emoji_id}`);
                                                }}
                                            />
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan={6} className="!p-0">
                                        <EmptyState
                                            icon={<SearchX size={26} />}
                                            title="No emojis found"
                                            body="Try a different search, or add emojis to a category to see them here."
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
