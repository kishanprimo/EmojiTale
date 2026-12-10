"use client";

import React, { useEffect, useState } from "react";
import DashboardLayout from "@/layouts/DashboardLayout";
import TableHeader from "@/components/common/TableHeader";
import Pagination from "@/components/common/Pagination";
import TableSkeleton from "@/components/common/TableSkeleton";
import DateTime from "@/components/common/DateTime";
import Tags from "@/components/common/Tag";
import { SearchX, Star } from "lucide-react";
import { PageHeader, EmptyState } from "@/components/ui/kit";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { getFeedbacks } from "@/store/slices/FeedbackSlices/feedbackThunk";

function StarRating({ rating }: { rating: number }) {
    return (
        <div className="flex items-center gap-0.5">
            {[1, 2, 3, 4, 5].map((s) => (
                <Star
                    key={s}
                    size={14}
                    className={s <= rating ? "text-amber-400 fill-amber-400" : "text-gray-200 fill-gray-200"}
                />
            ))}
        </div>
    );
}

function MessageCell({ message }: { message: string }) {
    const [expanded, setExpanded] = useState(false);
    return (
        <div className="max-w-[280px]">
            <p className={expanded ? "text-sm text-[#6C6580] leading-relaxed whitespace-pre-wrap" : "text-sm text-[#6C6580] line-clamp-2"}>
                {message}
            </p>
            <button
                onClick={() => setExpanded((e) => !e)}
                className="mt-1 text-xs font-medium text-[#6A3DB0] hover:underline"
            >
                {expanded ? "Show less" : "Show more"}
            </button>
        </div>
    );
}

const typeVariant = (type: string): "blue" | "green" | "purple" | "red" => {
    const map: Record<string, "blue" | "green" | "purple" | "red"> = {
        bug: "red",
        feature: "blue",
        other: "purple",
        review: "green",
    };
    return map[type.toLowerCase()] ?? "purple";
};

export default function AllFeedback() {
    const dispatch = useAppDispatch();
    const { feedbacks, pagination, loading } = useAppSelector((state) => state.feedback);

    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(10);

    useEffect(() => {
        dispatch(getFeedbacks({ page, limit }));
    }, [dispatch, page, limit]);

    return (
        <DashboardLayout>
            <div className="et-page">

                <PageHeader
                    title="Feedback"
                    description="What parents tell us from the app: bug reports, feature ideas and reviews."
                />

                <div className="et-panel overflow-hidden">
                    <div className="w-full overflow-x-auto">
                        <table className="et-table min-w-[1000px]">
                            <TableHeader
                                showCheckbox={false}
                                columns={[
                                    { label: "ID" },
                                    { label: "Type" },
                                    { label: "Subject" },
                                    { label: "Message" },
                                    { label: "Rating" },
                                    { label: "Username" },
                                    { label: "Email" },
                                    { label: "Sent" },
                                ]}
                            />
                            <tbody>
                                {loading ? (
                                    <TableSkeleton rows={limit} />
                                ) : feedbacks.length > 0 ? (
                                    feedbacks.map((fb) => (
                                        <tr key={fb.feedback_id}>
                                            <td className="et-id">
                                                #{fb.feedback_id}
                                            </td>
                                            <td>
                                                <Tags
                                                    text={fb.feedback_type}
                                                    variant={typeVariant(fb.feedback_type)}
                                                />
                                            </td>
                                            <td className="max-w-[180px] font-medium text-[#221A30]">
                                                <p className="line-clamp-2">{fb.subject}</p>
                                            </td>
                                            <td>
                                                <MessageCell message={fb.message} />
                                            </td>
                                            <td>
                                                <StarRating rating={fb.overall_rating} />
                                            </td>
                                            <td className="font-medium text-[#221A30]">
                                                {fb.user?.username ?? "-"}
                                            </td>
                                            <td className="text-[#6C6580]">
                                                {fb.user?.email ?? "-"}
                                            </td>
                                            <td>
                                                <DateTime
                                                    date={new Date(fb.createdAt).toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" })}
                                                    time={new Date(fb.createdAt).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true })}
                                                />
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan={8} className="!p-0">
                                            <EmptyState
                                                icon={<SearchX size={24} />}
                                                title="No feedback yet"
                                                body="When a parent sends feedback from the app, it shows up here."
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
