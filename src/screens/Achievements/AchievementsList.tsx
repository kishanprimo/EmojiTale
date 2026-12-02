"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { Pencil, Plus, SearchX, Trash2 } from "lucide-react";
import DashboardLayout from "@/layouts/DashboardLayout";
import CategoriesDeleteModal from "@/components/common/CategoriesDeleteModal";
import Search from "@/components/common/Search";
import TableHeader from "@/components/common/TableHeader";
import Tags from "@/components/common/Tag";
import TogglableSwitch from "@/components/common/TogglableSwitch";
import { apiError } from "@/lib/petsApi";
import { Achievement, achievementArt, achievementsApi, CONDITIONS, defaultColor, RARITY_TAG } from "@/lib/achievementsApi";
import Medal from "./Medal";

const COLUMNS = ["Medal", "Name", "Condition", "Count", "Colour", "Rarity", "Earned by", "Status", "Type", "Action"].map((label) => ({ label, className: "!px-3" }));
const ACTION = "flex h-8 w-8 items-center justify-center rounded-lg border border-gray-200 text-[#667085] transition-colors";

export default function AchievementsList() {
    const router = useRouter();
    const [rows, setRows] = useState<Achievement[] | null>(null);
    const [failed, setFailed] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");
    const [deleting, setDeleting] = useState<Achievement | null>(null);
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        achievementsApi
            .list()
            .then(setRows)
            .catch((e) => {
                setRows([]);
                setFailed(true);
                toast.error(apiError(e));
            });
    }, []);

    const toggle = async (a: Achievement) => {
        try {
            const saved = await achievementsApi.toggle(a.badge_id);
            setRows((all) => all?.map((r) => (r.badge_id === saved.badge_id ? saved : r)) ?? null);
        } catch (e) {
            toast.error(apiError(e));
        }
    };

    const remove = async () => {
        if (!deleting) return;
        setBusy(true);
        try {
            await achievementsApi.remove(deleting.badge_id);
            setRows((all) => all?.filter((r) => r.badge_id !== deleting.badge_id) ?? null);
            toast.success("Achievement deleted");
            setDeleting(null);
        } catch (e) {
            toast.error(apiError(e));
        } finally {
            setBusy(false);
        }
    };

    const q = searchTerm.trim().toLowerCase();
    const shown = rows?.filter((a) => `${a.name} ${a.description} ${CONDITIONS[a.unlock_condition]?.label ?? ""}`.toLowerCase().includes(q));

    return (
        <DashboardLayout>
            <div className="px-4 sm:px-8 pt-4 pb-12 font-inter">
                <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <h1 className="text-[28px] font-semibold text-[#101828] font-poppins">Achievements</h1>
                    <div className="flex items-center gap-3 w-full lg:w-auto lg:flex-1 lg:max-w-xl lg:justify-end">
                        <div className="flex-1 lg:max-w-sm">
                            <Search searchTerm={searchTerm} setSearchTerm={setSearchTerm} placeholder="Search achievements..." />
                        </div>
                        <button
                            onClick={() => router.push("/achievements/new")}
                            className="flex shrink-0 items-center gap-2 rounded-[10px] bg-[#2563EB] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#1D4ED8]"
                        >
                            <Plus size={18} />
                            Add Achievement
                        </button>
                    </div>
                </div>

                <div className="mt-7 overflow-hidden rounded-[10px] border border-gray-200 bg-white">
                    <div className="w-full overflow-x-auto">
                        <table className="min-w-[1040px] w-full border-collapse text-left">
                            <TableHeader showCheckbox={false} columns={COLUMNS} />
                            <tbody className="divide-y divide-gray-100">
                                {!shown ? (
                                    Array.from({ length: 6 }).map((_, i) => (
                                        <tr key={i}>
                                            <td colSpan={COLUMNS.length} className="px-6 py-4">
                                                <div className="h-14 animate-pulse rounded bg-gray-100" />
                                            </td>
                                        </tr>
                                    ))
                                ) : shown.length ? (
                                    shown.map((a) => {
                                        const condition = CONDITIONS[a.unlock_condition];
                                        const color = a.color ?? defaultColor(a.badge_key);
                                        return (
                                            <tr key={a.badge_id} className="transition-all duration-200 hover:bg-[#F9FAFB]">
                                                <td className="px-3 py-3">
                                                    <Medal color={color} art={achievementArt(a)} size={60} />
                                                </td>
                                                <td className="px-3 py-3">
                                                    <p className="whitespace-nowrap text-sm font-semibold text-[#101828]">{a.name}</p>
                                                    <p className="mt-0.5 text-[13px] text-[#667085]">{a.description || condition?.text(a.requirement_value)}</p>
                                                </td>
                                                <td className="px-3 py-3 text-sm text-[#475467] whitespace-nowrap">{condition?.label ?? a.unlock_condition}</td>
                                                <td className="px-3 py-3 text-sm font-semibold text-[#101828]">{a.requirement_value}</td>
                                                <td className="px-3 py-3">
                                                    <span className="flex items-center gap-2 text-sm text-[#475467]">
                                                        <span className="h-4 w-4 rounded-[5px]" style={{ background: color }} />
                                                        {color}
                                                    </span>
                                                </td>
                                                <td className="px-3 py-3">
                                                    <Tags text={a.rarity} variant={RARITY_TAG[a.rarity]} className="capitalize" />
                                                </td>
                                                <td className="px-3 py-3 text-sm text-[#475467]">{a.earned_by}</td>
                                                <td className="px-3 py-3">
                                                    <TogglableSwitch isActive={a.is_active} onToggle={() => toggle(a)} showLabel={false} />
                                                </td>
                                                <td className="px-3 py-3 text-sm text-[#667085] whitespace-nowrap">{a.is_builtin ? "Built-in" : "Custom"}</td>
                                                <td className="px-3 py-3">
                                                    <div className="flex gap-2">
                                                        <button
                                                            onClick={() => router.push(`/achievements/${a.badge_id}`)}
                                                            aria-label={`Edit ${a.name}`}
                                                            className={`${ACTION} hover:border-[#2563EB] hover:bg-[#EFF6FF] hover:text-[#2563EB]`}
                                                        >
                                                            <Pencil size={14} />
                                                        </button>
                                                        {!a.is_builtin && (
                                                            <button
                                                                onClick={() => setDeleting(a)}
                                                                aria-label={`Delete ${a.name}`}
                                                                className={`${ACTION} hover:border-red-500 hover:bg-red-50 hover:text-red-500`}
                                                            >
                                                                <Trash2 size={14} />
                                                            </button>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })
                                ) : (
                                    <tr>
                                        <td colSpan={COLUMNS.length} className="py-20">
                                            <div className="flex flex-col items-center justify-center">
                                                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#EFF6FF]">
                                                    <SearchX size={30} className="text-[#2563EB]" />
                                                </div>
                                                <h3 className="mt-5 text-xl font-semibold text-[#101828]">{failed ? "Could not load achievements" : "No achievements found"}</h3>
                                                <p className="mt-2 text-[15px] text-[#667085]">
                                                    {failed ? "Reload the page to try again." : q ? `No results for "${searchTerm}"` : "Add the first one."}
                                                </p>
                                            </div>
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {deleting && (
                <CategoriesDeleteModal
                    title={`Delete ${deleting.name}?`}
                    message={
                        deleting.earned_by
                            ? `Children who earned it: ${deleting.earned_by}. They will lose this medal, and it can't be undone. To keep their medals, turn it off instead.`
                            : "No child has earned it yet. This can't be undone."
                    }
                    loading={busy}
                    onClose={() => setDeleting(null)}
                    onConfirm={remove}
                />
            )}
        </DashboardLayout>
    );
}
