"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import {
    ArrowLeft,
    Coins,
    Download,
} from "lucide-react";

import DashboardLayout from "@/layouts/DashboardLayout";
import { PageHeader, EmptyState } from "@/components/ui/kit";

import Pagination from "@/components/common/Pagination";
import TableHeader from "@/components/common/TableHeader";
import TableSkeleton from "@/components/common/TableSkeleton";
import Tags from "@/components/common/Tag";
import DateTime from "@/components/common/DateTime";

import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { getXPHistory } from "@/store/slices/UserSlice/xpHistoryThunk";

interface Props {
    userId: number;
}

export default function UserXPHistory({
    userId,
}: Props) {

    const router = useRouter();

    const dispatch = useAppDispatch();

    const {
        history,
        pagination,
        loading,
    } = useAppSelector(
        (state) => state.xpHistory
    );

    const [page, setPage] = useState(1);

    const [limit, setLimit] = useState(20);

    useEffect(() => {

        dispatch(
            getXPHistory({
                userId,
                page,
                limit,
            })
        );

    }, [
        dispatch,
        userId,
        page,
        limit,
    ]);

    const xpHistory = history[userId] ?? [];

    const getAmountColor = (amount: number) => {

        return amount >= 0
            ? "text-emerald-600"
            : "text-red-600";

    };

    const getTypeVariant = (type: string) => {

        switch (type) {

            case "consumable_purchase":
                return "green";

            case "story_deduction":
                return "red";

            case "language_translate":
                return "blue";

            default:
                return "purple";

        }

    };

    const getStatusVariant = (status: string) => {

        switch (status) {

            case "completed":
                return "green";

            case "pending":
                return "yellow";

            case "failed":
                return "red";

            default:
                return "blue";

        }

    };

    return (

        <DashboardLayout>

            <div className="et-page">

                <PageHeader
                    back={
                        <button
                            onClick={() => router.back()}
                            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#6A3DB0] hover:text-[#552F92]"
                        >
                            <ArrowLeft size={16} />
                            Back
                        </button>
                    }
                    title="XP history"
                    description="Every XP this member has earned, bought or spent, newest first."
                />

                {/* Table */}
                <div className="et-panel overflow-hidden">
                    <div className="w-full overflow-x-auto">
                        <table className="et-table min-w-[1300px]">
                            <TableHeader
                                showCheckbox={false}
                                columns={[
                                    { label: "Amount" },
                                    { label: "Balance after" },
                                    { label: "Type" },
                                    { label: "Status" },
                                    { label: "Product" },
                                    { label: "Price" },
                                    { label: "Currency" },
                                    { label: "Note" },
                                    { label: "Date" },
                                ]}
                            />

                            <tbody>
                                {loading ? (
                                    <TableSkeleton rows={limit} />
                                ) : xpHistory.length > 0 ? (
                                    xpHistory.map((item) => (
                                        <tr key={item.xp_transaction_id}>

                                            {/* Amount */}
                                            <td>
                                                <span
                                                    className={`tabular-nums font-semibold ${getAmountColor(item.amount)}`}
                                                >
                                                    {item.amount > 0 ? "+" : ""}
                                                    {item.amount}
                                                </span>
                                            </td>

                                            {/* Balance */}
                                            <td className="tabular-nums font-medium text-[#221A30]">
                                                {item.balance_after}
                                            </td>

                                            {/* Type */}
                                            <td>
                                                <Tags
                                                    text={item.type.replaceAll("_", " ")}
                                                    variant={getTypeVariant(item.type)}
                                                />
                                            </td>

                                            {/* Status */}
                                            <td>
                                                <Tags
                                                    text={
                                                        item.status
                                                            ? "Active"
                                                            : "Inactive"
                                                    }
                                                    variant={
                                                        item.status
                                                            ? "green"
                                                            : "red"
                                                    }
                                                />
                                            </td>

                                            {/* Product */}
                                            <td className="text-[#544C66]">
                                                {item.product_id ?? "—"}
                                            </td>

                                            {/* Price */}
                                            <td className="tabular-nums text-[#544C66]">
                                                {item.price ?? "—"}
                                            </td>

                                            {/* Currency */}
                                            <td className="text-[#544C66]">
                                                {item.currency ?? "—"}
                                            </td>

                                            {/* Note */}
                                            <td>
                                                <div className="max-w-[260px]">
                                                    <p className="line-clamp-2 text-[#544C66]">
                                                        {item.note || "—"}
                                                    </p>
                                                </div>
                                            </td>

                                            {/* Created */}
                                            <td>
                                                <DateTime
                                                    date={new Date(item.createdAt).toLocaleDateString(
                                                        "en-US",
                                                        {
                                                            day: "2-digit",
                                                            month: "short",
                                                            year: "numeric",
                                                        }
                                                    )}
                                                    time={new Date(item.createdAt).toLocaleTimeString(
                                                        "en-US",
                                                        {
                                                            hour: "numeric",
                                                            minute: "2-digit",
                                                            hour12: true,
                                                        }
                                                    )}
                                                />
                                            </td>

                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan={9} className="!p-0">
                                            <EmptyState
                                                icon={<Coins size={24} />}
                                                title="No XP activity yet"
                                                body="XP purchases, rewards and story spending for this member will be listed here."
                                            />
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                <div className="mt-4">

                    <Pagination
                        currentPage={
                            pagination?.total
                                ? pagination.page
                                : 1
                        }
                        totalPages={
                            pagination?.total
                                ? Math.ceil(
                                    pagination.total / pagination.limit
                                )
                                : 1
                        }
                        rowsPerPage={limit}
                        onPageChange={(newPage) => {

                            setPage(newPage);

                        }}
                        onRowsPerPageChange={(rows) => {

                            setLimit(rows);

                            setPage(1);

                        }}
                        rowsPerPageOptions={[
                            5,
                            10,
                            20,
                            50,
                        ]}
                        showRowsPerPage
                        showPageInfo
                    />

                </div>

            </div>

        </DashboardLayout>

    );

}