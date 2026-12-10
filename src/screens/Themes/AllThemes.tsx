"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { proxiedImage } from "@/lib/imageProxy";
import DashboardLayout from "@/layouts/DashboardLayout";
import TableHeader from "@/components/common/TableHeader";
import Pagination from "@/components/common/Pagination";
import TableSkeleton from "@/components/common/TableSkeleton";
import DateTime from "@/components/common/DateTime";
import Action from "@/components/common/Action";
import { Download, ChevronDown, SearchX } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { getThemes } from "@/store/slices/ThemeSlices/themeThunk";
import { setSelectedTheme } from "@/store/slices/ThemeSlices/selectedThemeSlice";
import { PageHeader, EmptyState } from "@/components/ui/kit";


export default function AllThemes() {
    const dispatch = useAppDispatch();
    const router = useRouter();
    const { themes, pagination, loading } = useAppSelector((state) => state.themes);

    const [cacheBust] = useState(() => Date.now());

    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(10);
    const [exportOpen, setExportOpen] = useState(false);

    useEffect(() => {
        dispatch(getThemes({ page, limit }));
    }, [dispatch, page, limit]);

    const handleExportCSV = () => {
        const headers = ["Theme ID", "Name", "Created At", "Updated At"];
        const rows = themes.map((t) => [
            t.theme_id,
            t.theme_name,
            new Date(t.createdAt).toLocaleString(),
            new Date(t.updatedAt).toLocaleString(),
        ]);
        const csv = [headers, ...rows]
            .map((row) => row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))
            .join("\n");
        const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = "Themes.csv";
        link.click();
        window.URL.revokeObjectURL(url);
    };

    return (
        <DashboardLayout>
            <div className="et-page">

                <PageHeader
                    title="Themes"
                    description="Story worlds children choose from when they create a story. Each theme needs a picture."
                    actions={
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
                    }
                />

                {/* Table */}
                <div className="et-panel overflow-hidden">
                    <div className="w-full overflow-x-auto">
                    <table className="et-table min-w-[700px]">
                        <TableHeader
                            showCheckbox={false}
                            columns={[
                                { label: "Picture" },
                                { label: "Name" },
                                { label: "Created" },
                                { label: "Updated" },
                                { label: "Action", className: "text-center" },
                            ]}
                        />
                        <tbody>
                            {loading ? (
                                <TableSkeleton rows={limit} />
                            ) : themes.length > 0 ? (
                                themes.map((theme) => (
                                    <tr key={theme.theme_id}>
                                        <td className="w-[124px]">
                                            <div className="et-well h-[72px] w-[96px] overflow-hidden rounded-[14px]">
                                                <Image
                                                    src={proxiedImage(theme.theme_image, cacheBust) ?? "/globe.svg"}
                                                    alt={theme.theme_name}
                                                    width={96}
                                                    height={72}
                                                    className="h-full w-full object-cover"
                                                />
                                            </div>
                                        </td>
                                        <td>
                                            <span className="font-medium text-[#221A30]">{theme.theme_name}</span>
                                            <span className="et-id mt-0.5 block">#{theme.theme_id}</span>
                                        </td>
                                        <td>
                                            <DateTime
                                                date={new Date(theme.createdAt).toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" })}
                                                time={new Date(theme.createdAt).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true })}
                                            />
                                        </td>
                                        <td>
                                            <DateTime
                                                date={new Date(theme.updatedAt).toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" })}
                                                time={new Date(theme.updatedAt).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true })}
                                            />
                                        </td>
                                        <td className="text-center">
                                            <Action
                                                showEdit
                                                showDelete={false}
                                                showView={false}
                                                onEdit={() => {
                                                    dispatch(setSelectedTheme({
                                                        theme_id: theme.theme_id,
                                                        theme_name: theme.theme_name,
                                                        theme_name_subtitle: theme.theme_name_subtitle,
                                                        theme_image: theme.theme_image,
                                                    }));
                                                    router.push(`/themes/edit/${theme.theme_id}`);
                                                }}
                                            />
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan={5} className="!p-0">
                                        <EmptyState
                                            icon={<SearchX size={26} />}
                                            title="No themes yet"
                                            body="Themes you add will show here with their picture."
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
        </DashboardLayout>
    );
}
