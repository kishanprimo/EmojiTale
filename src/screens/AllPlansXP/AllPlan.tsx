"use client";

import React, { useEffect, useState } from "react";
import DashboardLayout from "@/layouts/DashboardLayout";
import Search from "@/components/common/Search";
import TableHeader from "@/components/common/TableHeader";
import Pagination from "@/components/common/Pagination";
import TableSkeleton from "@/components/common/TableSkeleton";
import DateTime from "@/components/common/DateTime";
import Tags from "@/components/common/Tag";
import { PageHeader, EmptyState } from "@/components/ui/kit";

import {
    Download,
    ChevronDown,
    SearchX,
} from "lucide-react";

import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

import axios from "@/lib/axiosConfiguration";

import { useAppDispatch, useAppSelector } from "@/store/hooks";

import { getPlans } from "@/store/slices/PlanSlices/planThunk";
import { useDebounce } from "@/hooks/useDebounce";

export default function AllPlan() {

    const dispatch = useAppDispatch();

    const {
        plans,
        pagination,
        loading,
    } = useAppSelector((state) => state.plans);

    const [searchTerm, setSearchTerm] = useState("");

    const debouncedSearch = useDebounce(searchTerm, 1000);

    const [page, setPage] = useState(1);

    const [limit, setLimit] = useState(20);

    const [exportOpen, setExportOpen] = useState(false);

    // ----------------------------
    // Fetch Plans
    // ----------------------------

    useEffect(() => {
        dispatch(getPlans({ product_type: "subscription", page, limit }));
    }, [dispatch, page, limit]);

    // ----------------------------
    // Fetch All Plans (Export)
    // ----------------------------

    const fetchAllPlans = async () => {
        const response = await axios.post("/admin/xp-store", {
            product_type: "subscription",
            page: 1,
            limit: pagination.total,
        });
        return response.data.data.records;
    };

    // ----------------------------
    // Export PDF
    // ----------------------------

    const handleExportPDF = async () => {

        const allPlans =
            await fetchAllPlans();

        const doc =
            new jsPDF("landscape");

        doc.setFontSize(18);

        doc.text(
            "Subscription plan Report",
            14,
            18
        );

        doc.setFontSize(10);

        doc.text(
            `Generated : ${new Date().toLocaleString()}`,
            14,
            26
        );

        autoTable(doc, {

            startY: 34,

            head: [[
                "Plan ID",
                "Plan Type",
                "XP Reward",
                "RevenueCat ID",
                "Status",
                "Created At",
                "Updated At",
            ]],

            body: allPlans.map((plan: any) => [
                plan.plan_id,
                plan.plan_type,
                plan.xp_reward,
                plan.revenuecat_product_id,
                plan.is_deleted ? "Deleted" : plan.is_active ? "Active" : "Inactive",
                new Date(plan.createdAt).toLocaleString(),
                new Date(plan.updatedAt).toLocaleString(),
            ]),
            headStyles: {

                fillColor: [37, 99, 235],

            },

            styles: {

                fontSize: 9,

                cellPadding: 3,

            },

        });

        doc.save("Plan_XP_Report.pdf");

    };

    // ----------------------------
    // Export CSV
    // ----------------------------

    const handleExportCSV = async () => {

        const allPlans =
            await fetchAllPlans();

        const headers = [
            "Plan ID",
            "Plan Type",
            "XP Reward",
            "RevenueCat ID",
            "Status",
            "Created At",
            "Updated At",
        ];

        const rows = allPlans.map((plan: any) => [
            plan.plan_id,
            plan.plan_type,
            plan.xp_reward,
            plan.revenuecat_product_id,
            plan.is_deleted ? "Deleted" : plan.is_active ? "Active" : "Inactive",
            new Date(plan.createdAt).toLocaleString(),
            new Date(plan.updatedAt).toLocaleString(),
        ]);

        const csvContent = [

            headers,

            ...rows,

        ]

            .map((row) =>
                row
                    .map((value: any) =>
                        `"${String(value).replace(/"/g, '""')}"`
                    )
                    .join(",")
            )

            .join("\n");

        const blob = new Blob(
            [csvContent],
            {
                type: "text/csv;charset=utf-8;",
            }
        );

        const url =
            window.URL.createObjectURL(blob);

        const link =
            document.createElement("a");

        link.href = url;

        link.download =
            "Plan_XP_Report.csv";

        link.click();

        window.URL.revokeObjectURL(url);

    };

    // ----------------------------
    // Temporary Client Search
    // (Remove when backend supports search)
    // ----------------------------

        const filteredPlans = plans.filter((plan) => {
        if (!debouncedSearch) return true;
        const search = debouncedSearch.toLowerCase();
        return (
            plan.plan_type.toLowerCase().includes(search) ||
            plan.revenuecat_product_id.toLowerCase().includes(search) ||
            String(plan.plan_id).includes(search)
        );
    });

    return (

        <DashboardLayout>

            <div className="et-page">

                <PageHeader
                    title="Subscription plans"
                    description="The Pro plans sold in the app, the XP each one grants, and the RevenueCat product it maps to."
                    actions={
                        <div className="relative shrink-0">

                            <button
                                type="button"
                                onClick={() =>
                                    setExportOpen(!exportOpen)
                                }
                                aria-haspopup="menu"
                                aria-expanded={exportOpen}
                                className="et-btn et-btn-secondary"
                            >

                                <Download size={17} />

                                Export

                                <ChevronDown
                                    size={16}
                                    className={`transition ${exportOpen
                                        ? "rotate-180"
                                        : ""
                                        }`}
                                />

                            </button>

                            {exportOpen && (

                                <div className="absolute right-0 z-50 mt-2 w-44 overflow-hidden rounded-xl border border-[#E8E4EF] bg-white py-1 shadow-[0_12px_32px_-12px_rgba(34,26,48,0.25)]">

                                    <button
                                        onClick={() => {

                                            handleExportPDF();

                                            setExportOpen(false);

                                        }}
                                        className="w-full px-4 py-2.5 text-left text-sm font-medium text-[#3E3650] transition-colors hover:bg-[#F6F2FC] hover:text-[#221A30]"
                                    >
                                        Export as PDF
                                    </button>

                                    <button
                                        onClick={() => {

                                            handleExportCSV();

                                            setExportOpen(false);

                                        }}
                                        className="w-full px-4 py-2.5 text-left text-sm font-medium text-[#3E3650] transition-colors hover:bg-[#F6F2FC] hover:text-[#221A30]"
                                    >
                                        Export as CSV
                                    </button>

                                </div>

                            )}

                        </div>
                    }
                />

                {/* Filters */}

                <div className="mb-4 flex flex-wrap items-center gap-3">

                    <div className="w-full sm:w-80">

                        <Search
                            searchTerm={searchTerm}
                            setSearchTerm={setSearchTerm}
                            placeholder="Search by plan, product or ID"
                        />

                    </div>

                </div>

                {/* Table */}

                <div className="et-panel overflow-hidden">

                    <div className="w-full overflow-x-auto">

                        <table className="et-table min-w-[1100px]">

                            <TableHeader
                                columns={[
                                    { label: "ID" },
                                    { label: "Plan" },
                                    { label: "XP reward", className: "text-right" },
                                    { label: "RevenueCat product" },
                                    { label: "Status" },
                                    { label: "Created" },
                                    { label: "Updated" },
                                ]}
                            />

                            <tbody>
                                {loading ? (

                                    <TableSkeleton rows={limit} />

                                ) : filteredPlans.length > 0 ? (

                                    filteredPlans.map((plan) => (

                                        <tr key={plan.plan_id}>

                                            {/* Plan ID */}

                                            <td>
                                                <span className="et-id">#{plan.plan_id}</span>
                                            </td>

                                            {/* Plan Type */}

                                            <td>
                                                <span className="font-[family-name:var(--font-display)] text-[15px] font-semibold capitalize text-[#221A30]">
                                                    {plan.plan_type}
                                                </span>
                                            </td>

                                            {/* XP Reward */}

                                            <td className="text-right">
                                                <span className="text-[15px] font-semibold tabular-nums text-[#221A30]">
                                                    {plan.xp_reward}
                                                </span>
                                                <span className="ml-1 text-[12px] font-medium text-[#8A8399]">XP</span>
                                            </td>

                                            {/* RevenueCat */}

                                            <td>
                                                <code className="rounded-md bg-[#F6F4F9] px-2 py-1 font-mono text-[12.5px] text-[#544C66]">
                                                    {plan.revenuecat_product_id}
                                                </code>
                                            </td>

                                            {/* Status */}

                                            <td>

                                                <Tags
                                                    text={
                                                        plan.is_deleted
                                                            ? "Deleted"
                                                            : plan.is_active
                                                                ? "Active"
                                                                : "Inactive"
                                                    }
                                                    variant={
                                                        plan.is_deleted
                                                            ? "red"
                                                            : plan.is_active
                                                                ? "green"
                                                                : "orange"
                                                    }
                                                />

                                            </td>

                                            {/* Created At */}

                                            <td>
                                                <DateTime
                                                    date={new Date(plan.createdAt).toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" })}
                                                    time={new Date(plan.createdAt).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true })}
                                                />
                                            </td>

                                            {/* Updated At */}

                                            <td>
                                                <DateTime
                                                    date={new Date(plan.updatedAt).toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" })}
                                                    time={new Date(plan.updatedAt).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true })}
                                                />
                                            </td>

                                        </tr>

                                    ))

                                ) : (

                                    <tr>
                                        <td colSpan={7} className="!p-0">
                                            <EmptyState
                                                icon={<SearchX size={24} />}
                                                title="No plans found"
                                                body={
                                                    debouncedSearch
                                                        ? `Nothing matches "${debouncedSearch}". Try a plan name, product ID or plan number.`
                                                        : "Subscription plans appear here once they are set up in the XP store."
                                                }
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
                        onPageChange={(newPage) => {
                            setPage(newPage);
                        }}
                        onRowsPerPageChange={(rows) => {
                            setLimit(rows);
                            setPage(1);
                        }}
                        rowsPerPageOptions={[5, 10, 20, 50]}
                        showRowsPerPage
                        showPageInfo
                    />
                </div>

            </div>

        </DashboardLayout>

    );

}
