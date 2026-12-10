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
import { EmptyState, PageHeader } from "@/components/ui/kit";

const COLUMNS = ["Medal", "Name", "Condition", "Count", "Colour", "Rarity", "Earned by", "Status", "Type", "Action"].map((label) => ({ label, className: "!px-4" }));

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
            <div className="et-page">
                <PageHeader
                    title="Achievements"
                    description="Medals children earn in the app for reading, creating and keeping streaks."
                    actions={
                        <button onClick={() => router.push("/achievements/new")} className="et-btn et-btn-primary">
                            <Plus size={18} />
                            Add achievement
                        </button>
                    }
                />

                <div className="mb-4 max-w-sm">
                    <Search searchTerm={searchTerm} setSearchTerm={setSearchTerm} placeholder="Search achievements..." />
                </div>

                <div className="et-panel overflow-hidden">
                    <div className="w-full overflow-x-auto">
                        <table className="et-table min-w-[1120px]">
                            <TableHeader showCheckbox={false} columns={COLUMNS} />
                            <tbody>
                                {!shown ? (
                                    Array.from({ length: 6 }).map((_, i) => (
                                        <tr key={i}>
                                            <td colSpan={COLUMNS.length}>
                                                <div className="h-14 animate-pulse rounded-[12px] bg-[#EFEBF5]" />
                                            </td>
                                        </tr>
                                    ))
                                ) : shown.length ? (
                                    shown.map((a) => {
                                        const condition = CONDITIONS[a.unlock_condition];
                                        const color = a.color ?? defaultColor(a.badge_key);
                                        return (
                                            <tr key={a.badge_id}>
                                                <td className="!px-4">
                                                    <Medal color={color} art={achievementArt(a)} size={60} />
                                                </td>
                                                <td className="!px-4">
                                                    <p className="whitespace-nowrap font-medium text-[#221A30]">{a.name}</p>
                                                    <p className="mt-0.5 text-[13px] text-[#6C6580]">{a.description || condition?.text(a.requirement_value)}</p>
                                                </td>
                                                <td className="!px-4 whitespace-nowrap text-[#544C66]">{condition?.label ?? a.unlock_condition}</td>
                                                <td className="!px-4 font-medium tabular-nums">{a.requirement_value}</td>
                                                <td className="!px-4">
                                                    <span className="flex items-center gap-2 font-mono text-[13px] text-[#544C66]">
                                                        <span className="h-4 w-4 rounded-[5px]" style={{ background: color }} />
                                                        {color}
                                                    </span>
                                                </td>
                                                <td className="!px-4">
                                                    <Tags text={a.rarity} variant={RARITY_TAG[a.rarity]} className="capitalize" />
                                                </td>
                                                <td className="!px-4 tabular-nums text-[#544C66]">{a.earned_by}</td>
                                                <td className="!px-4">
                                                    <TogglableSwitch isActive={a.is_active} onToggle={() => toggle(a)} showLabel={false} />
                                                </td>
                                                <td className="!px-4 whitespace-nowrap text-[#6C6580]">{a.is_builtin ? "Built-in" : "Custom"}</td>
                                                <td className="!px-4">
                                                    <div className="flex gap-1">
                                                        <button
                                                            onClick={() => router.push(`/achievements/${a.badge_id}`)}
                                                            aria-label={`Edit ${a.name}`}
                                                            className="et-icon-btn"
                                                        >
                                                            <Pencil size={14} />
                                                        </button>
                                                        {!a.is_builtin && (
                                                            <button
                                                                onClick={() => setDeleting(a)}
                                                                aria-label={`Delete ${a.name}`}
                                                                className="et-icon-btn danger"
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
                                        <td colSpan={COLUMNS.length} className="!p-0">
                                            <EmptyState
                                                icon={<SearchX size={24} />}
                                                title={failed ? "Could not load achievements" : "No achievements found"}
                                                body={failed ? "Reload the page to try again." : q ? `No results for "${searchTerm}". Try another word.` : "Add the first one with the Add achievement button."}
                                            />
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
