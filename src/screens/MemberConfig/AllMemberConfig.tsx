"use client";

import React, { useEffect, useState } from "react";
import DashboardLayout from "@/layouts/DashboardLayout";
import Search from "@/components/common/Search";
import TableHeader from "@/components/common/TableHeader";
import TableSkeleton from "@/components/common/TableSkeleton";
import DateTime from "@/components/common/DateTime";
import Tags from "@/components/common/Tag";
import { SearchX, Pencil, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { useDispatch, useSelector } from "react-redux";
import type { AppDispatch, RootState } from "@/store/store";
import { getMemberLevelConfigs } from "@/store/slices/MemberConfigSlices/member_level_config_thunk";
import { EmptyState, PageHeader } from "@/components/ui/kit";

export default function AllMemberConfig() {
    const router = useRouter();
    const [searchTerm, setSearchTerm] = useState("");
    const [expandedRows, setExpandedRows] = useState<number[]>([]);
    const dispatch = useDispatch<AppDispatch>();
    useEffect(() => {
        dispatch(getMemberLevelConfigs());
    }, [dispatch]);
    const {
        configs,
        loading,
    } = useSelector((state: RootState) => state.memberLevelConfig);

    const filtered = searchTerm
        ? configs.filter(
            (c) =>
                c.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                c.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
                String(c.level).includes(searchTerm)
        )
        : configs;
    const toggleDescription = (configId: number) => {
        setExpandedRows((prev) =>
            prev.includes(configId)
                ? prev.filter((id) => id !== configId)
                : [...prev, configId]
        );
    };
    return (
        <DashboardLayout>
            <div className="et-page">

                {/* Header */}
                <PageHeader
                    title="Badges list"
                    description="Member levels children move up through as they read more stories."
                    actions={
                        <button
                            onClick={() => router.push("/member-config/add")}
                            className="et-btn et-btn-primary"
                        >
                            <Plus size={18} />
                            Add config
                        </button>
                    }
                />

                <div className="mb-4 max-w-sm">
                    <Search
                        searchTerm={searchTerm}
                        setSearchTerm={setSearchTerm}
                        placeholder="Search member configs..."
                    />
                </div>

                {/* Table */}
                <div className="et-panel overflow-hidden">
                    <div className="w-full overflow-x-auto">
                        <table className="et-table min-w-[1280px]">
                            <TableHeader
                                showCheckbox={false}
                                columns={[
                                    { label: "Config ID" },
                                    { label: "Level Image" },
                                    { label: "Level" },
                                    { label: "Title" },
                                    { label: "Stories Required" },
                                    { label: "Display Order" },
                                    { label: "Status" },
                                    { label: "Description" },
                                    { label: "Created At" },
                                    { label: "Updated At" },
                                    { label: "Action" },
                                ]}
                            />
                            <tbody>
                                {loading ? (
                                    <TableSkeleton rows={5} />
                                ) : filtered.length > 0 ? (
                                    filtered.map((config) => (
                                        <tr key={config.config_id}>
                                            <td className="et-id">
                                                #{config.config_id}
                                            </td>
                                            <td>
                                                <div className="et-well h-11 w-11 overflow-hidden rounded-[8px] p-0.5">
                                                    <Image
                                                        src={config.level_image}
                                                        alt={config.title}
                                                        width={56}
                                                        height={56}
                                                        className="h-full w-full object-contain"
                                                    />
                                                </div>
                                            </td>

                                            <td className="font-medium tabular-nums">
                                                {config.level}
                                            </td>
                                            <td className="font-medium">
                                                {config.title}
                                            </td>
                                            <td className="tabular-nums text-[#544C66]">
                                                {config.stories_required}
                                            </td>
                                            <td className="tabular-nums text-[#544C66]">
                                                {config.display_order}
                                            </td>
                                            <td>
                                                <Tags
                                                    text={config.is_active ? "Active" : "Inactive"}
                                                    variant={config.is_active ? "emerald" : "red"}
                                                />
                                            </td>
                                            <td className="max-w-[280px] text-[#6C6580]">
                                                <p
                                                    className={
                                                        expandedRows.includes(config.config_id)
                                                            ? ""
                                                            : "line-clamp-2"
                                                    }
                                                >
                                                    {config.description}
                                                </p>

                                                {config.description.length > 60 && (
                                                    <button
                                                        type="button"
                                                        onClick={() => toggleDescription(config.config_id)}
                                                        className="mt-1 text-[13px] font-medium text-[#6A3DB0] hover:underline"
                                                    >
                                                        {expandedRows.includes(config.config_id)
                                                            ? "Show less"
                                                            : "Read more"}
                                                    </button>
                                                )}
                                            </td>
                                            <td>
                                                <DateTime
                                                    date={new Date(config.createdAt).toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" })}
                                                    time={new Date(config.createdAt).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true })}
                                                />
                                            </td>
                                            <td>
                                                <DateTime
                                                    date={new Date(config.updatedAt).toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" })}
                                                    time={new Date(config.updatedAt).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true })}
                                                />
                                            </td>
                                            <td>
                                                <button
                                                    onClick={() => router.push(`/member-config/edit/${config.config_id}`)}
                                                    aria-label={`Edit ${config.title}`}
                                                    className="et-icon-btn"
                                                >
                                                    <Pencil size={16} />
                                                </button>
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan={11} className="!p-0">
                                            <EmptyState
                                                icon={<SearchX size={24} />}
                                                title="No configs found"
                                                body={searchTerm ? `No results for "${searchTerm}". Try another word.` : "No member configurations yet. Add the first one with Add config."}
                                            />
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

            </div>
        </DashboardLayout>
    );
}
