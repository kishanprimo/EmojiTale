"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import DashboardLayout from "@/layouts/DashboardLayout";
import TableHeader from "@/components/common/TableHeader";
import Pagination from "@/components/common/Pagination";
import TableSkeleton from "@/components/common/TableSkeleton";
import DateTime from "@/components/common/DateTime";
import { SearchX, Plus, Eye, X, FileText } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { getReports } from "@/store/slices/ReportSlices/reportThunk";
import { ReportItem } from "@/types/ReportTypes/reportTypes";
import { PageHeader, EmptyState } from "@/components/ui/kit";

function ReportViewModal({ report, onClose }: { report: ReportItem; onClose: () => void }) {
    return (
        <div
            className="et-backdrop"
            onClick={onClose}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="report-view-title"
                className="et-modal relative max-w-lg overflow-hidden flex flex-col max-h-[80vh]"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header */}
                <div className="flex items-center justify-between gap-3 border-b border-[#F2EFF6] px-6 py-5">
                    <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-[#F1ECFA]">
                            <FileText size={18} className="text-[#6A3DB0]" />
                        </div>
                        <div>
                            <h2 id="report-view-title" className="font-[family-name:var(--font-display)] text-[17px] font-semibold leading-tight text-[#221A30]">Report reason</h2>
                            <p className="et-id mt-0.5">#{report.report_id}</p>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        aria-label="Close"
                        className="et-icon-btn"
                    >
                        <X size={18} />
                    </button>
                </div>

                {/* Body */}
                <div className="px-6 py-5 overflow-y-auto flex-1">
                    <p className="text-[15px] text-[#221A30] leading-relaxed whitespace-pre-wrap break-words">
                        {report.report_text}
                    </p>
                </div>

                {/* Footer timestamps */}
                <div className="border-t border-[#F2EFF6] px-6 py-4 flex items-center justify-between bg-[#FAF8FC]">
                    <div>
                        <p className="text-[12px] text-[#8A8399] font-medium">Created</p>
                        <p className="text-[13px] text-[#3E3650] font-semibold mt-0.5 tabular-nums">
                            {new Date(report.created_at).toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" })}
                            {" · "}
                            {new Date(report.created_at).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true })}
                        </p>
                    </div>
                    <div className="text-right">
                        <p className="text-[12px] text-[#8A8399] font-medium">Updated</p>
                        <p className="text-[13px] text-[#3E3650] font-semibold mt-0.5 tabular-nums">
                            {new Date(report.updated_at).toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" })}
                            {" · "}
                            {new Date(report.updated_at).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true })}
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default function AllReports() {
    const dispatch = useAppDispatch();
    const router = useRouter();
    const { reports, pagination, loading } = useAppSelector((state) => state.reports);

    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(10);
    const [viewReport, setViewReport] = useState<ReportItem | null>(null);

    useEffect(() => {
        dispatch(getReports({ page, limit }));
    }, [dispatch, page, limit]);

    return (
        <DashboardLayout>
            <div className="et-page">

                <PageHeader
                    title="Reports"
                    description="The reasons families can pick when they report a story in the app."
                    actions={
                        <button
                            onClick={() => router.push("/reports/add")}
                            className="et-btn et-btn-primary"
                        >
                            <Plus size={16} /> Add reason
                        </button>
                    }
                />

                <div className="et-panel overflow-hidden">
                    <div className="w-full overflow-x-auto">
                        <table className="et-table min-w-[700px]">
                            <TableHeader
                                showCheckbox={false}
                                columns={[
                                    { label: "ID" },
                                    { label: "Reason" },
                                    { label: "Created" },
                                    { label: "Updated" },
                                    { label: "View", className: "text-right" },
                                ]}
                            />
                            <tbody>
                                {loading ? (
                                    <TableSkeleton rows={limit} />
                                ) : reports.length > 0 ? (
                                    reports.map((report) => (
                                        <tr key={report.report_id}>
                                            <td>
                                                <span className="et-id">#{report.report_id}</span>
                                            </td>
                                            <td className="max-w-[420px]">
                                                <p className="line-clamp-2 font-medium text-[#221A30]">{report.report_text}</p>
                                            </td>
                                            <td>
                                                <DateTime
                                                    date={new Date(report.created_at).toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" })}
                                                    time={new Date(report.created_at).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true })}
                                                />
                                            </td>
                                            <td>
                                                <DateTime
                                                    date={new Date(report.updated_at).toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" })}
                                                    time={new Date(report.updated_at).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true })}
                                                />
                                            </td>
                                            <td>
                                                <div className="flex justify-end">
                                                    <button
                                                        onClick={() => setViewReport(report)}
                                                        className="et-icon-btn"
                                                        title="View reason"
                                                        aria-label={`View report reason #${report.report_id}`}
                                                    >
                                                        <Eye size={16} />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan={5} className="!p-0">
                                            <EmptyState
                                                icon={<SearchX size={24} />}
                                                title="No report reasons yet"
                                                body="Add a reason so families can tell you what is wrong with a story."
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

            {viewReport && (
                <ReportViewModal report={viewReport} onClose={() => setViewReport(null)} />
            )}
        </DashboardLayout>
    );
}
