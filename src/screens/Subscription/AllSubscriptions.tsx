"use client";

import React, { useEffect, useState } from "react";
import DashboardLayout from "@/layouts/DashboardLayout";
import TableHeader from "@/components/common/TableHeader";
import Pagination from "@/components/common/Pagination";
import TableSkeleton from "@/components/common/TableSkeleton";
import DateTime from "@/components/common/DateTime";
import Tags from "@/components/common/Tag";
import { SearchX } from "lucide-react";
import { PageHeader, EmptyState } from "@/components/ui/kit";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { getSubscriptions } from "@/store/slices/SubscriptionSlices/subscriptionThunk";

const statusVariant = (status: string): "green" | "red" | "blue" | "purple" => {
    const map: Record<string, "green" | "red" | "blue" | "purple"> = {
        active: "green",
        expired: "red",
        cancelled: "red",
        trial: "blue",
        pending: "purple",
    };
    return map[status.toLowerCase()] ?? "purple";
};

const platformVariant = (platform: string): "blue" | "green" | "purple" => {
    if (platform === "ios") return "blue";
    if (platform === "android") return "green";
    return "purple";
};

export default function AllSubscriptions() {
    const dispatch = useAppDispatch();
    const { subscriptions, pagination, loading } = useAppSelector((state) => state.subscription);

    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(10);

    useEffect(() => {
        dispatch(getSubscriptions({ page, limit }));
    }, [dispatch, page, limit]);

    return (
        <DashboardLayout>
            <div className="et-page">

                <PageHeader
                    title="Subscriptions"
                    description="Every paid plan bought through the App Store or Google Play, newest first."
                />

                <div className="et-panel overflow-hidden">
                    <div className="w-full overflow-x-auto">
                        <table className="et-table min-w-[1100px]">
                            <TableHeader
                                showCheckbox={false}
                                columns={[
                                    { label: "ID" },
                                    { label: "User" },
                                    { label: "Plan" },
                                    { label: "Platform" },
                                    { label: "Status" },
                                    { label: "Renewals" },
                                    { label: "Started" },
                                    { label: "Ends" },
                                ]}
                            />
                            <tbody>
                                {loading ? (
                                    <TableSkeleton rows={limit} />
                                ) : subscriptions.length > 0 ? (
                                    subscriptions.map((sub) => (
                                        <tr key={sub.subscription_id}>
                                            <td className="et-id">
                                                #{sub.subscription_id}
                                            </td>
                                            <td>
                                                <p className="text-sm font-medium text-[#221A30]">
                                                    {sub.user?.fullname ?? sub.user?.username ?? "—"}
                                                </p>
                                                <p className="text-xs text-[#6C6580]">{sub.user?.email}</p>
                                            </td>
                                            <td>
                                                <p className="text-sm font-medium text-[#221A30] capitalize">
                                                    {sub.plan?.plan_type ?? "—"}
                                                </p>
                                                <p className="text-xs text-[#6C6580]">
                                                    {sub.plan?.price} {sub.plan?.currency}
                                                </p>
                                            </td>
                                            <td>
                                                <Tags
                                                    text={sub.platform}
                                                    variant={platformVariant(sub.platform)}
                                                />
                                            </td>
                                            <td>
                                                <Tags
                                                    text={sub.status}
                                                    variant={statusVariant(sub.status)}
                                                />
                                            </td>
                                            <td className="tabular-nums font-medium text-[#221A30]">
                                                {sub.renewal_count}
                                            </td>
                                            <td>
                                                <DateTime
                                                    date={new Date(sub.start_date).toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" })}
                                                    time={new Date(sub.start_date).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true })}
                                                />
                                            </td>
                                            <td>
                                                <DateTime
                                                    date={new Date(sub.end_date).toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" })}
                                                    time={new Date(sub.end_date).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true })}
                                                />
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan={8} className="!p-0">
                                            <EmptyState
                                                icon={<SearchX size={24} />}
                                                title="No subscriptions yet"
                                                body="Subscriptions appear here as soon as a parent buys a plan in the app."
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
