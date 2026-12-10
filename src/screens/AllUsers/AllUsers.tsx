"use client";
import React from "react";
import Image from "next/image";
import { proxiedImage } from "@/lib/imageProxy";
import axios from "@/lib/axiosConfiguration";
import DateTime from "@/components/common/DateTime";
import { useState, useEffect } from "react";
import DashboardLayout from "@/layouts/DashboardLayout";
import { useRouter } from "next/navigation";
import Search from "@/components/common/Search";

import TableHeader from "@/components/common/TableHeader";

import Tags from "@/components/common/Tag";
import Action from "@/components/common/Action";
import Pagination from "@/components/common/Pagination";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { getUsers } from "@/store/slices/UserSlice/userThunk";
import TableSkeleton from "@/components/common/TableSkeleton";
import {
    Users,
    UserCheck,
    Globe,
    MessageSquare,
    Download,
    ChevronDown,
    SearchX,
    ChevronRight
} from "lucide-react";
import InfoModal from "@/components/common/InfoModal";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { getMembers } from "@/store/slices/UserSlice/memberThunk";
import { useDebounce } from "@/hooks/useDebounce";
import { PageHeader, EmptyState } from "@/components/ui/kit";

export default function AllUsers() {
    const [searchTerm, setSearchTerm] = useState("");
    const debouncedSearch = useDebounce(searchTerm, 1000);
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(20);
    const [exportOpen, setExportOpen] = useState(false);
    const [showInfoModal, setShowInfoModal] = useState(false);
    const [selectedUsers, setSelectedUsers] = useState<number[]>([]);
    const router = useRouter();
    const dispatch = useAppDispatch();

    const {
        users,
        cards,
        pagination,
        loading,
    } = useAppSelector((state) => state.users);
    const {
        members,
    } = useAppSelector((state) => state.members);
    const handleExportPDF = async () => {
        const allUsers = await fetchAllUsers();
        const doc = new jsPDF("landscape");

        doc.setFontSize(18);
        doc.text("All Users Report", 14, 18);
        doc.setFontSize(10);
        doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 26);

        autoTable(doc, {
            startY: 34,
            head: [[
                "Full Name",
                "Username",
                "Email",
                "Platform",
                "Plan",
                "Status",
                "XP",
                "Created At",
            ]],
            body: allUsers.map((user: {
                name: string | null;
                username: string | null;
                email: string;
                platform: string | null;
                is_premium: boolean;
                is_deleted: boolean;
                xp: number;
                createdAt?: string | null;
            }) => [
                    user.name || "N/A",
                    user.username || "—",
                    user.email,
                    user.platform || "—",
                    user.is_premium ? "Premium" : "Free",
                    user.is_deleted ? "Inactive" : "Active",
                    user.xp,
                    user.createdAt
                        ? new Date(user.createdAt).toLocaleString("en-US", {
                            day: "2-digit", month: "short", year: "numeric",
                            hour: "numeric", minute: "2-digit", hour12: true,
                        })
                        : "-",
                ]),
            headStyles: { fillColor: [37, 99, 235] },
            styles: { fontSize: 9, cellPadding: 3 },
        });

        doc.save("All_Users_Report.pdf");
    };
    const handleExportCSV = async () => {
        const allUsers = await fetchAllUsers();
        const headers = [
            "Full Name",
            "Username",
            "Email",
            "Platform",
            "Plan",
            "Status",
            "XP",
            "Created At",
        ];

        const rows = allUsers.map((user: {
            name: string | null;
            username: string | null;
            email: string;
            platform: string | null;
            is_premium: boolean;
            is_deleted: boolean;
            xp: number;
            createdAt?: string | null;
        }) => [
                user.name || "N/A",
                user.username || "—",
                user.email,
                user.platform || "—",
                user.is_premium ? "Premium" : "Free",
                user.is_deleted ? "Inactive" : "Active",
                user.xp,
                user.createdAt ? new Date(user.createdAt).toLocaleString() : "-",
            ]);

        const csvContent = [
            headers,
            ...rows,
        ]
            .map((row) =>
                row
                    .map((value: any) => `"${String(value).replace(/"/g, '""')}"`)
                    .join(",")
            )
            .join("\n");

        const blob = new Blob([csvContent], {
            type: "text/csv;charset=utf-8;",
        });

        const url = window.URL.createObjectURL(blob);

        const link = document.createElement("a");
        link.href = url;
        link.download = "All_Users_Report.csv";
        link.click();

        window.URL.revokeObjectURL(url);
    };
    const fetchAllUsers = async () => {
        const response = await axios.post("/admin/users", {
            page: 1,
            limit: pagination.total,
            search: debouncedSearch,
        });
        return response.data.data.records;
    };
    const stats = [
        {
            label: "Total Users",
            value: cards.total_users.total.toString(),
            change: cards.total_users.percentChange,
            icon: <Users size={24} className="text-[#6A3DB0]" />,
            bg: "bg-[#F3EEFB]",
        },

        {
            label: "Active Users",
            value: cards.active_users.total.toString(),

            icon: <UserCheck size={24} className="text-emerald-600" />,
            bg: "bg-[#ECFDF5]",
        },

        {
            label: "All Conversations",
            value: cards.total_conversations.total.toString(),
            change: cards.total_conversations.percentChange,
            icon: (
                <MessageSquare
                    size={24}
                    className="text-violet-600"
                />
            ),
            bg: "bg-violet-50",
        },

        {
            label: "Domains",
            value: cards.total_domains.total.toString(),

            icon: <Globe size={24} className="text-orange-600" />,
            bg: "bg-[#FFF7ED]",
        },
    ];
    useEffect(() => {
        setSelectedUsers([]);

        dispatch(
            getUsers({
                page,
                limit,
                search: debouncedSearch,
            })
        );
    }, [dispatch, page, limit, debouncedSearch]);
    const isAllSelected =
        users.length > 0 &&
        selectedUsers.length === users.length;

    const isIndeterminate =
        selectedUsers.length > 0 &&
        selectedUsers.length < users.length;
    const [expandedRows, setExpandedRows] = useState<number[]>([]);
    const toggleRow = (id: number) => {

        if (expandedRows.includes(id)) {

            setExpandedRows(
                expandedRows.filter((x) => x !== id)
            );

            return;
        }

        setExpandedRows([...expandedRows, id]);

        if (!members[id]) {

            dispatch(
                getMembers({
                    userId: id,
                    page: 1,
                    limit: 10,
                })
            );

        }

    };
    const dummyMembers = [
        {
            id: 1,
            avatar: "",
            name: "John Doe",
            gender: "Male",
            age_group: "18-25",
            relationship: "Friend",
            current_streak: 12,
            last_story_at: "09 Jul 2026",
            streak_updated_at: "09 Jul 2026",
            created_at: "01 Jul 2026",
            updated_at: "09 Jul 2026",
        },
        {
            id: 2,
            avatar: "",
            name: "Emily Watson",
            gender: "Female",
            age_group: "26-35",
            relationship: "Sister",
            current_streak: 4,
            last_story_at: "08 Jul 2026",
            streak_updated_at: "09 Jul 2026",
            created_at: "02 Jul 2026",
            updated_at: "09 Jul 2026",
        },
        {
            id: 3,
            avatar: "",
            name: "Michael Brown",
            gender: "Male",
            age_group: "36-45",
            relationship: "Father",
            current_streak: 31,
            last_story_at: "07 Jul 2026",
            streak_updated_at: "09 Jul 2026",
            created_at: "03 Jul 2026",
            updated_at: "09 Jul 2026",
        },
        {
            id: 4,
            avatar: "",
            name: "Sophia Wilson",
            gender: "Female",
            age_group: "18-25",
            relationship: "Friend",
            current_streak: 6,
            last_story_at: "09 Jul 2026",
            streak_updated_at: "09 Jul 2026",
            created_at: "05 Jul 2026",
            updated_at: "09 Jul 2026",
        },
        {
            id: 5,
            avatar: "",
            name: "David Lee",
            gender: "Male",
            age_group: "46-55",
            relationship: "Brother",
            current_streak: 18,
            last_story_at: "06 Jul 2026",
            streak_updated_at: "09 Jul 2026",
            created_at: "04 Jul 2026",
            updated_at: "09 Jul 2026",
        },
    ];
    return (
        <DashboardLayout>
            <div className="et-page">

                <PageHeader
                    title="Users"
                    description="Every parent account in EmoTales. Open a row to see their children, or view the full profile."
                />

                {/* Search and export */}
                <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="w-full sm:max-w-sm">
                        <Search
                            searchTerm={searchTerm}
                            setSearchTerm={setSearchTerm}
                            placeholder="Search users by name"
                        />
                    </div>

                    <div className="relative shrink-0">
                        <button
                            onClick={() => setExportOpen(!exportOpen)}
                            className="et-btn et-btn-secondary"
                        >
                            <Download size={16} />
                            Export
                            <ChevronDown
                                size={16}
                                className={`transition ${exportOpen ? "rotate-180" : ""
                                    }`}
                            />
                        </button>

                        {exportOpen && (
                            <div className="absolute right-0 z-50 mt-2 w-44 overflow-hidden rounded-[14px] border border-[#E8E4EF] bg-white py-1 shadow-[0_8px_24px_rgba(34,26,48,0.08)]">
                                <button
                                    onClick={() => {
                                        handleExportPDF();
                                        setExportOpen(false);
                                    }}
                                    className="w-full px-4 py-2.5 text-left text-sm font-medium text-[#3E3650] transition-colors hover:bg-[#FAF8FC] hover:text-[#221A30]"
                                >
                                    Export as PDF
                                </button>

                                <button
                                    onClick={() => {
                                        handleExportCSV();
                                        setExportOpen(false);
                                    }}
                                    className="w-full px-4 py-2.5 text-left text-sm font-medium text-[#3E3650] transition-colors hover:bg-[#FAF8FC] hover:text-[#221A30]"
                                >
                                    Export as CSV
                                </button>
                            </div>
                        )}
                    </div>
                </div>

                <div className="et-panel overflow-hidden">
                    <div className="w-full overflow-x-auto">
                        <table className="et-table min-w-[1200px]">

                            <TableHeader
                                columns={[
                                    { label: "Avatar" },
                                    { label: "Name" },
                                    { label: "Platform" },
                                    { label: "Location" },
                                    { label: "Plan" },
                                    { label: "Status" },
                                    { label: "Stories" },
                                    { label: "XP" },
                                    { label: "Joined" },
                                    { label: "Action", className: "text-center" },
                                ]}
                                isAllSelected={isAllSelected}
                                isIndeterminate={isIndeterminate}
                                onSelectAll={() => {
                                    if (isAllSelected) {
                                        setSelectedUsers([]);
                                    } else {
                                        setSelectedUsers(users.map((user) => user.user_id));
                                    }
                                }}
                            />
                            <tbody>

                                {loading ? (

                                    <TableSkeleton rows={limit} />

                                ) : users.length > 0 ? (
                                    users.map((user) => (
                                        <React.Fragment key={user.user_id}>
                                            <tr
                                                className={expandedRows.includes(user.user_id)
                                                    ? "bg-[#FAF8FC]"
                                                    : ""
                                                }
                                            >
                                                {/* Expand */}
                                                <td className="!pr-0">
                                                    <button
                                                        onClick={() => toggleRow(user.user_id)}
                                                        aria-label={expandedRows.includes(user.user_id) ? "Hide children" : "Show children"}
                                                        className="et-icon-btn"
                                                    >
                                                        <ChevronRight
                                                            size={18}
                                                            className={`transition-transform duration-300 ${expandedRows.includes(user.user_id)
                                                                ? "rotate-90 text-[#6A3DB0]"
                                                                : "text-[#8A8399]"
                                                                }`}
                                                        />
                                                    </button>
                                                </td>
                                                {/* // NOTE:
                                                // Previously `avatar` was expected to be a string URL.
                                                // The API response has changed to:
                                                // {
                                                //   avatar: {
                                                //     avatar_media: "...",
                                                //     avatar_id: ...,
                                                //     name: ...
                                                //   }
                                                // }
                                                // Passing the entire object to `proxiedImage()` caused
                                                // "url.startsWith is not a function".
                                                // Therefore we pass `avatar.avatar_media` instead. */}
                                                {/* Avatar */}
                                                <td>
                                                    {/* {user.avatar ? (
                                                        <Image
                                                            src={proxiedImage(user.avatar)!}
                                                            width={40}
                                                            height={40}
                                                            className="w-10 h-10 rounded-full object-cover border border-gray-200 shadow-sm"
                                                            alt="avatar"
                                                        />
                                                    ) : ( */}

                                                    {
                                                        user.avatar?.avatar_media ? (
                                                            <Image
                                                                src={proxiedImage(user.avatar.avatar_media)!}
                                                                width={40}
                                                                height={40}
                                                                className="h-10 w-10 rounded-full object-cover ring-1 ring-[#E8E4EF]"
                                                                alt="avatar"
                                                            />
                                                        ) : (
                                                            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F1ECFA] font-[family-name:var(--font-display)] text-sm font-semibold text-[#552F92]">
                                                                {(user.name || user.username || "U").charAt(0).toUpperCase()}
                                                            </div>
                                                        )
                                                    }
                                                </td>

                                                {/* Name */}
                                                <td>
                                                    <p className="font-medium text-[#221A30]">
                                                        {user.name || "N/A"}
                                                    </p>
                                                    <p className="mt-0.5 text-xs text-[#6C6580]">
                                                        {user.email || "—"}
                                                    </p>
                                                </td>


                                                {/* Platform */}
                                                <td className="capitalize text-[#544C66]">
                                                    {user.platform || "—"}
                                                </td>

                                                {/* Address */}
                                                <td className="text-[#544C66]">
                                                    {[user.city, user.region, user.country].filter(Boolean).join(", ") || "—"}
                                                    {user.postal_code && (
                                                        <span className="block text-xs text-[#A39DB3]">{user.postal_code}</span>
                                                    )}
                                                </td>


                                                {/* Plan */}
                                                <td>
                                                    <Tags
                                                        text={user.is_premium ? "Premium" : "Free"}
                                                        variant={user.is_premium ? "emerald" : "blue"}
                                                    />
                                                </td>

                                                {/* Deleted */}
                                                <td>
                                                    <Tags
                                                        text={user.is_deleted ? "Inactive" : "Active"}
                                                        variant={user.is_deleted ? "red" : "green"}
                                                    />
                                                </td>

                                                {/* Story Count */}
                                                <td className="tabular-nums font-medium text-[#221A30]">
                                                    {user.story_count ?? 0}
                                                </td>

                                                {/* XP */}
                                                <td className="tabular-nums font-medium text-[#221A30]">
                                                    {user.xp}
                                                </td>

                                                {/* Created At */}
                                                <td>
                                                    {user.createdAt ? (
                                                        <DateTime
                                                            date={new Date(user.createdAt).toLocaleDateString(
                                                                "en-US",
                                                                {
                                                                    month: "short",
                                                                    day: "2-digit",
                                                                    year: "numeric",
                                                                }
                                                            )}
                                                            time={new Date(user.createdAt).toLocaleTimeString(
                                                                "en-US",
                                                                {
                                                                    hour: "numeric",
                                                                    minute: "2-digit",
                                                                    hour12: true,
                                                                }
                                                            )}
                                                        />
                                                    ) : (
                                                        <span className="text-[#A39DB3]">
                                                            N/A
                                                        </span>
                                                    )}
                                                </td>


                                                {/* Action */}
                                                <td className="text-center">
                                                    <Action
                                                        showView
                                                        showDelete={false}
                                                        showEdit={false}
                                                        onView={() => router.push(`/users/view/${user.user_id}`)}
                                                    />
                                                </td>
                                            </tr>
                                            {expandedRows.includes(user.user_id) && (
                                                <tr className="hover:bg-transparent">
                                                    <td colSpan={14} className="!px-6 !pt-1 !pb-6 bg-[#FAF8FC]">
                                                        <div className="overflow-hidden rounded-[16px] border border-[#E8E4EF] bg-white">
                                                            <div className="flex items-center justify-between border-b border-[#F2EFF6] px-5 py-3.5">
                                                                <div>
                                                                    <h3 className="font-[family-name:var(--font-display)] text-sm font-semibold text-[#221A30]">
                                                                        Children
                                                                    </h3>
                                                                    <p className="text-xs text-[#6C6580]">
                                                                        {(members[user.user_id] || []).length} on this account
                                                                    </p>
                                                                </div>
                                                            </div>
                                                            {(members[user.user_id] || []).length === 0 ? (
                                                                <div className="flex flex-col items-center justify-center py-10 text-center">
                                                                    <p className="text-sm font-medium text-[#3E3650]">No children yet</p>
                                                                    <p className="mt-1 text-xs text-[#8A8399]">This parent hasn&apos;t added a child profile in the app.</p>
                                                                </div>
                                                            ) : (
                                                                <div className="overflow-x-auto">
                                                                    <table className="et-table min-w-[1300px]">
                                                                        <thead>
                                                                            <tr>
                                                                                <th>Avatar</th>
                                                                                <th>Name</th>
                                                                                <th>Gender</th>
                                                                                <th>Age group</th>
                                                                                <th>Relationship</th>
                                                                                <th>Current streak</th>
                                                                                <th>Last story</th>
                                                                                <th>Streak updated</th>
                                                                                <th>Created</th>
                                                                                <th>Updated</th>
                                                                            </tr>
                                                                        </thead>

                                                                        <tbody>
                                                                            {(members[user.user_id] || []).map((member) => (
                                                                                <tr key={member.member_id}>
                                                                                    <td>
                                                                                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F1ECFA] font-[family-name:var(--font-display)] text-sm font-semibold text-[#552F92]">
                                                                                            {member.fullname.charAt(0)}
                                                                                        </div>
                                                                                    </td>

                                                                                    <td className="font-medium text-[#221A30]">
                                                                                        {member.fullname}
                                                                                    </td>

                                                                                    <td>
                                                                                        <Tags
                                                                                            text={member.gender}
                                                                                            variant={member.gender === "Male" ? "blue" : "purple"}
                                                                                        />
                                                                                    </td>

                                                                                    <td className="text-[#544C66]">{member.age_group ?? "N/A"}</td>

                                                                                    <td>
                                                                                        <Tags
                                                                                            text={member.relationships?.relationship_type ?? "N/A"}
                                                                                            variant="emerald"
                                                                                        />
                                                                                    </td>

                                                                                    <td className="tabular-nums font-semibold text-[#6A3DB0]">
                                                                                        {member.current_streak}
                                                                                    </td>

                                                                                    <td className="text-[#544C66]">
                                                                                        {member.last_story_at
                                                                                            ? new Date(member.last_story_at).toLocaleDateString("en-US", { day: "2-digit", month: "short", year: "numeric" })
                                                                                            : "—"}
                                                                                    </td>

                                                                                    <td className="text-[#544C66]">
                                                                                        {member.streak_updated_at
                                                                                            ? new Date(member.streak_updated_at).toLocaleDateString("en-US", { day: "2-digit", month: "short", year: "numeric" })
                                                                                            : "—"}
                                                                                    </td>

                                                                                    <td className="text-[#544C66]">
                                                                                        {member.createdAt
                                                                                            ? new Date(member.createdAt).toLocaleDateString("en-US", { day: "2-digit", month: "short", year: "numeric" })
                                                                                            : "—"}
                                                                                    </td>

                                                                                    <td className="text-[#544C66]">
                                                                                        {member.updatedAt
                                                                                            ? new Date(member.updatedAt).toLocaleDateString("en-US", { day: "2-digit", month: "short", year: "numeric" })
                                                                                            : "—"}
                                                                                    </td>
                                                                                </tr>
                                                                            ))}
                                                                        </tbody>
                                                                    </table>
                                                                </div>
                                                            )}

                                                        </div>
                                                    </td>
                                                </tr>
                                            )}
                                        </React.Fragment>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan={15} className="!p-0">
                                            <EmptyState
                                                icon={<SearchX size={24} />}
                                                title="No users found"
                                                body={<>Nobody matches <span className="font-semibold text-[#221A30]">&quot;{debouncedSearch}&quot;</span>. Try another name.</>}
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
            <InfoModal
                open={showInfoModal}
                onClose={() => setShowInfoModal(false)}
                title="View Unavailable"
                message="Viewing details is not available for agent accounts."
            />
        </DashboardLayout>
    );
}