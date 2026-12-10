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
import { getReferrals } from "@/store/slices/ReferralSlices/referralThunk";

export default function AllReferrals() {
    const dispatch = useAppDispatch();
    const { referrals, pagination, loading } = useAppSelector((state) => state.referrals);

    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(20);

    useEffect(() => {
        dispatch(getReferrals({ page, limit }));
    }, [dispatch, page, limit]);

    const statusVariant = (status: string): "emerald" | "orange" | "red" => {
        if (status === "completed") return "emerald";
        if (status === "pending") return "orange";
        return "red";
    };

    return (
        <DashboardLayout>
            <div className="et-page">

                <PageHeader
                    title="Referrals"
                    description="Who invited whom, and whether the invite reward has been paid out."
                />

                <div className="et-panel overflow-hidden">
                    <div className="w-full overflow-x-auto">
                        <table className="et-table min-w-[1000px]">
                            <TableHeader
                                showCheckbox={false}
                                columns={[
                                    { label: "Code" },
                                    { label: "Referrer" },
                                    { label: "Referred user" },
                                    { label: "Referred XP" },
                                    { label: "Status" },
                                    { label: "Reward" },
                                    { label: "Created" },
                                ]}
                            />
                            <tbody>
                                {loading ? (
                                    <TableSkeleton rows={limit} />
                                ) : referrals.length > 0 ? (
                                    referrals.map((ref) => (
                                        <tr key={ref.referral_id}>
                                            <td>
                                                <span className="et-chip !bg-[#F1ECFA] !text-[#552F92] font-mono tracking-wider">
                                                    {ref.referral_code}
                                                </span>
                                            </td>
                                            <td>
                                                <p className="font-medium text-[#221A30]">{ref.referrer.name}</p>
                                                <p className="text-xs text-[#6C6580]">{ref.referrer.email}</p>
                                                <p className="text-xs text-[#8A8399]">@{ref.referrer.username}</p>
                                            </td>
                                            <td>
                                                <p className="font-medium text-[#221A30]">{ref.referred_user.name}</p>
                                                <p className="text-xs text-[#6C6580]">{ref.referred_user.email}</p>
                                            </td>
                                            <td className="tabular-nums font-semibold text-[#221A30]">
                                                {ref.referred_user.xp ?? 0}
                                            </td>
                                            <td>
                                                <Tags
                                                    text={ref.status.charAt(0).toUpperCase() + ref.status.slice(1)}
                                                    variant={statusVariant(ref.status)}
                                                />
                                            </td>
                                            <td>
                                                <Tags
                                                    text={ref.reward_granted ? "Granted" : "Pending"}
                                                    variant={ref.reward_granted ? "emerald" : "orange"}
                                                />
                                            </td>
                                            <td>
                                                <DateTime
                                                    date={new Date(ref.createdAt).toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" })}
                                                    time={new Date(ref.createdAt).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true })}
                                                />
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan={7} className="!p-0">
                                            <EmptyState
                                                icon={<SearchX size={24} />}
                                                title="No referrals yet"
                                                body="When a parent joins with someone's invite code, the pair shows up here."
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
                        rowsPerPageOptions={[10, 20, 50]}
                        showRowsPerPage
                        showPageInfo
                    />
                </div>
            </div>
        </DashboardLayout>
    );
}
