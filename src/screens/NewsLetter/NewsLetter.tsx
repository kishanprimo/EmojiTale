"use client";
import React, { useState, useEffect } from "react";
import DashboardLayout from "@/layouts/DashboardLayout";
import Search from "@/components/common/Search";
import TableHeader from "@/components/common/TableHeader";
import DateTime from "@/components/common/DateTime";
import Pagination from "@/components/common/Pagination";
import TableSkeleton from "@/components/common/TableSkeleton";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { getNewsLetters } from "@/store/slices/NewsLetterSlice/newsLetterThunk";
import { Download, ChevronDown, SearchX } from "lucide-react";
import { useDebounce } from "@/hooks/useDebounce";
import { PageHeader, EmptyState } from "@/components/ui/kit";

export default function NewsLetter() {
    const [searchTerm, setSearchTerm] = useState("");
    const debouncedSearch = useDebounce(searchTerm, 1000);
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(20);
    const [exportOpen, setExportOpen] = useState(false);

    const dispatch = useAppDispatch();
    const { subscribers, pagination, loading } = useAppSelector((state) => state.newsletter);

    useEffect(() => {
        dispatch(getNewsLetters({ page, limit, search: debouncedSearch }));
    }, [dispatch, page, limit, debouncedSearch]);

    useEffect(() => {
        setPage(1);
    }, [debouncedSearch]);

    const handleExportCSV = () => {
        const headers = ["Subscriber ID", "Email", "Created At", "Updated At"];
        const rows = subscribers.map((s) => [
            s.subscriber_id,
            s.email,
            new Date(s.createdAt).toLocaleString(),
            new Date(s.updatedAt).toLocaleString(),
        ]);
        const csv = [headers, ...rows]
            .map((row) => row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))
            .join("\n");
        const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = "Newsletter_Subscribers.csv";
        link.click();
        window.URL.revokeObjectURL(url);
    };

    return (
        <DashboardLayout>
            <div className="et-page">

                <PageHeader
                    title="Newsletter"
                    description="Everyone who signed up for EmoTales news by email."
                />

                {/* Search and export */}
                <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="w-full sm:max-w-sm">
                        <Search
                            searchTerm={searchTerm}
                            setSearchTerm={setSearchTerm}
                            placeholder="Search by email"
                        />
                    </div>
                    <div className="relative shrink-0">
                        <button
                            onClick={() => setExportOpen(!exportOpen)}
                            className="et-btn et-btn-secondary"
                        >
                            <Download size={16} />
                            Export
                            <ChevronDown size={16} className={`transition ${exportOpen ? "rotate-180" : ""}`} />
                        </button>
                        {exportOpen && (
                            <div className="absolute right-0 z-50 mt-2 w-44 overflow-hidden rounded-[14px] border border-[#E8E4EF] bg-white py-1 shadow-[0_8px_24px_rgba(34,26,48,0.08)]">
                                <button
                                    onClick={() => { handleExportCSV(); setExportOpen(false); }}
                                    className="w-full px-4 py-2.5 text-left text-sm font-medium text-[#3E3650] transition-colors hover:bg-[#FAF8FC] hover:text-[#221A30]"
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
                        <table className="et-table min-w-[850px]">
                            <TableHeader
                                columns={[
                                    { label: "ID" },
                                    { label: "Email" },
                                    { label: "Subscribed" },
                                    { label: "Last updated" },
                                ]}
                                showCheckbox={false}
                            />
                            <tbody>
                                {loading ? (
                                    <TableSkeleton rows={limit} />
                                ) : subscribers.length > 0 ? (
                                    subscribers.map((subscriber) => (
                                        <tr key={subscriber.subscriber_id}>
                                            <td className="et-id">
                                                #{subscriber.subscriber_id}
                                            </td>
                                            <td className="font-medium text-[#221A30]">
                                                {subscriber.email}
                                            </td>
                                            <td>
                                                <DateTime
                                                    date={new Date(subscriber.createdAt).toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" })}
                                                    time={new Date(subscriber.createdAt).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true })}
                                                />
                                            </td>
                                            <td>
                                                <DateTime
                                                    date={new Date(subscriber.updatedAt).toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" })}
                                                    time={new Date(subscriber.updatedAt).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true })}
                                                />
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan={4} className="!p-0">
                                            <EmptyState
                                                icon={<SearchX size={24} />}
                                                title={debouncedSearch ? "No matching subscribers" : "No subscribers yet"}
                                                body={debouncedSearch ? `Nobody matches "${debouncedSearch}". Try part of the email address.` : "Emails appear here when someone signs up for the newsletter."}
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
