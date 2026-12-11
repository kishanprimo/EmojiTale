"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import DashboardLayout from "@/layouts/DashboardLayout";
import TableHeader from "@/components/common/TableHeader";
import Pagination from "@/components/common/Pagination";
import TableSkeleton from "@/components/common/TableSkeleton";
import DateTime from "@/components/common/DateTime";
import Tags from "@/components/common/Tag";
import { Bell, Plus } from "lucide-react";
import { PageHeader, EmptyState } from "@/components/ui/kit";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { getNotifications } from "@/store/slices/NotificationSlices/notificationThunk";

export default function AllNotifications() {
    const dispatch = useAppDispatch();
    const router = useRouter();
    const { notifications, pagination, loading } = useAppSelector((state) => state.notifications);

    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(10);

    useEffect(() => {
        dispatch(getNotifications({ page, limit }));
    }, [dispatch, page, limit]);

    return (
        <DashboardLayout>
            <div className="et-page">

                <PageHeader
                    title="Notifications"
                    description="Push notifications sent to app users from this panel, newest first."
                    actions={
                        <button
                            onClick={() => router.push("/notifications/add")}
                            className="et-btn et-btn-primary"
                        >
                            <Plus size={16} /> Send notification
                        </button>
                    }
                />

                {/* Table */}
                <div className="et-panel overflow-hidden">
                    <div className="w-full overflow-x-auto">
                        <table className="et-table min-w-[1100px]">
                            <TableHeader
                                showCheckbox={false}
                                columns={[
                                    { label: "ID" },
                                    { label: "Notification" },
                                    { label: "Platform" },
                                    { label: "Sent by" },
                                    { label: "Created" },
                                    { label: "Updated" },
                                ]}
                            />
                            <tbody>
                                {loading ? (
                                    <TableSkeleton rows={limit} />
                                ) : notifications.length > 0 ? (
                                    notifications.map((n) => (
                                        <tr key={n.broadcast_id}>
                                            <td className="align-top">
                                                <span className="et-id">#{n.broadcast_id}</span>
                                            </td>
                                            <td className="max-w-[420px] align-top">
                                                <p className="line-clamp-2 font-semibold text-[#221A30]">{n.title}</p>
                                                <p className="mt-0.5 line-clamp-2 text-[13.5px] leading-snug text-[#6C6580]">{n.message}</p>
                                            </td>
                                            <td className="align-top">
                                                <div className="flex flex-wrap gap-1.5">
                                                    <Tags
                                                        text={n.platform}
                                                        variant={n.platform === "ios" ? "blue" : n.platform === "android" ? "green" : "purple"}
                                                    />
                                                    {n.important && <Tags text="important" variant="orange" />}
                                                </div>
                                            </td>
                                            <td className="align-top">
                                                <p className="font-medium text-[#221A30]">{n.admin?.full_name ?? "N/A"}</p>
                                                <p className="text-[12.5px] text-[#8A8399]">{n.admin?.email ?? "—"}</p>
                                            </td>
                                            <td className="align-top">
                                                <DateTime
                                                    date={new Date(n.createdAt).toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" })}
                                                    time={new Date(n.createdAt).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true })}
                                                />
                                            </td>
                                            <td className="align-top">
                                                <DateTime
                                                    date={new Date(n.updatedAt).toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" })}
                                                    time={new Date(n.updatedAt).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true })}
                                                />
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan={6} className="!p-0">
                                            <EmptyState
                                                icon={<Bell size={24} />}
                                                title="No notifications sent yet"
                                                body="Use Send notification to write your first push to app users."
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
