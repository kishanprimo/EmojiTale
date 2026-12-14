"use client";

import React, { useEffect, useState } from "react";
import DashboardLayout from "@/layouts/DashboardLayout";
import TableHeader from "@/components/common/TableHeader";
import TableSkeleton from "@/components/common/TableSkeleton";
import DateTime from "@/components/common/DateTime";
import { Download, ChevronDown, SearchX, Pencil, Loader2, RefreshCw } from "lucide-react";
import { PageHeader, EmptyState, Panel } from "@/components/ui/kit";
import TogglableSwitch from "@/components/common/TogglableSwitch";
import { useRouter } from "next/navigation";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import toast from "react-hot-toast";
import { isAxiosError } from "axios";
import axios from "@/lib/axiosConfiguration";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { getAdminConfigs } from "@/store/slices/AdminConfigSlices/adminConfigThunk";

const TRANSLATION_USE_CLAUDE_KEY = "translation_use_claude";

export default function AllAdminConfig() {
    const dispatch = useAppDispatch();
    const { configs, loading } = useAppSelector((state) => state.adminConfig);

    const router = useRouter();
    const [exportOpen, setExportOpen] = useState(false);
    const [syncing, setSyncing] = useState(false);
    const [savingClaude, setSavingClaude] = useState(false);

    // Story translation provider: Claude first (OpenAI fallback) or OpenAI only.
    const claudeConfig = configs.find((c) => c.key === TRANSLATION_USE_CLAUDE_KEY);
    // Shown while a change is saving, so the switch moves at once.
    const [pendingClaude, setPendingClaude] = useState<boolean | null>(null);
    const claudeOn = pendingClaude ?? (claudeConfig ? claudeConfig.value.trim().toLowerCase() !== "false" : null);

    const handleToggleClaude = async () => {
        if (claudeOn === null || savingClaude) return;
        const next = !claudeOn;
        setPendingClaude(next);
        setSavingClaude(true);
        try {
            await axios.post("/admin/config/update", { key: TRANSLATION_USE_CLAUDE_KEY, value: String(next) });
            await dispatch(getAdminConfigs());
            toast.success(next ? "Translation now uses Claude first" : "Translation now uses OpenAI only");
        } catch (error) {
            const message = isAxiosError(error) ? error.response?.data?.message : undefined;
            toast.error(message || "Failed to update translation setting");
        } finally {
            setPendingClaude(null);
            setSavingClaude(false);
        }
    };

    const handleSyncPlan = async () => {
        setSyncing(true);
        try {
            await axios.post("/admin/xp-store/sync-revenuecat");
            toast.success("Plan synced successfully!");
            dispatch(getAdminConfigs());
        } catch (error) {
            const message = isAxiosError(error) ? error.response?.data?.message : undefined;
            toast.error(message || "Failed to sync plan");
        } finally {
            setSyncing(false);
        }
    };

    useEffect(() => {
        dispatch(getAdminConfigs());
    }, [dispatch]);

        const handleExportPDF = () => {
        const doc = new jsPDF("landscape");
        doc.setFontSize(18);
        doc.text("Admin Configurations", 14, 18);
        doc.setFontSize(10);
        doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 26);
        autoTable(doc, {
            startY: 34,
            head: [["ID", "Key", "Value", "Description", "Created At", "Updated At"]],
            body: configs.map((c) => [
                c.config_id,
                c.key,
                c.value,
                c.description,
                new Date(c.createdAt).toLocaleString(),
                new Date(c.updatedAt).toLocaleString(),
            ]),
            headStyles: { fillColor: [37, 99, 235] },
            styles: { fontSize: 9, cellPadding: 3 },
        });
        doc.save("Admin_Configurations.pdf");
    };

    const handleExportCSV = () => {
        const headers = ["ID", "Key", "Value", "Description", "Created At", "Updated At"];
        const rows = configs.map((c) => [
            c.config_id,
            c.key,
            c.value,
            c.description,
            new Date(c.createdAt).toLocaleString(),
            new Date(c.updatedAt).toLocaleString(),
        ]);
        const csv = [headers, ...rows]
            .map((row) => row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))
            .join("\n");
        const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = "Admin_Configurations.csv";
        link.click();
        window.URL.revokeObjectURL(url);
    };

    return (
        <DashboardLayout>
            <div className="et-page">

                {/* Header */}
                <PageHeader
                    title="Admin configuration"
                    description="Server settings the app reads at runtime. Each key holds one value; edit a row to change it."
                    actions={
                        <>
                            <button
                                onClick={handleSyncPlan}
                                disabled={syncing}
                                className="et-btn et-btn-soft"
                            >
                                {syncing ? <Loader2 size={16} className="animate-spin" /> : <RefreshCw size={16} />}
                                {syncing ? "Updating…" : "Update plans from RevenueCat"}
                            </button>

                            {/* Export */}
                            <div className="relative shrink-0">
                                <button
                                    type="button"
                                    onClick={() => setExportOpen(!exportOpen)}
                                    aria-haspopup="menu"
                                    aria-expanded={exportOpen}
                                    className="et-btn et-btn-secondary"
                                >
                                    <Download size={17} />
                                    Export
                                    <ChevronDown size={16} className={`transition ${exportOpen ? "rotate-180" : ""}`} />
                                </button>
                                {exportOpen && (
                                    <div className="absolute right-0 z-50 mt-2 w-44 overflow-hidden rounded-xl border border-[#E8E4EF] bg-white py-1 shadow-[0_12px_32px_-12px_rgba(34,26,48,0.25)]">
                                        <button
                                            onClick={() => { handleExportPDF(); setExportOpen(false); }}
                                            className="w-full px-4 py-2.5 text-left text-sm font-medium text-[#3E3650] transition-colors hover:bg-[#F6F2FC] hover:text-[#221A30]"
                                        >
                                            Export as PDF
                                        </button>
                                        <button
                                            onClick={() => { handleExportCSV(); setExportOpen(false); }}
                                            className="w-full px-4 py-2.5 text-left text-sm font-medium text-[#3E3650] transition-colors hover:bg-[#F6F2FC] hover:text-[#221A30]"
                                        >
                                            Export as CSV
                                        </button>
                                    </div>
                                )}
                            </div>
                        </>
                    }
                />

                {/* Story translation provider */}
                <Panel
                    title="Story translation"
                    description="When on, Story Studio translates library stories with Claude, and uses OpenAI only if Claude fails. When off, it uses OpenAI only."
                    actions={
                        claudeOn === null ? (
                            <span className="text-[13px] text-[#7A7389]">
                                {loading ? "Loading…" : "Restart the API once to add this setting"}
                            </span>
                        ) : (
                            <div className="flex items-center gap-2">
                                {savingClaude ? <Loader2 size={16} className="animate-spin text-[#7A7389]" /> : null}
                                <TogglableSwitch
                                    isActive={claudeOn}
                                    onToggle={handleToggleClaude}
                                    activeLabel="Claude"
                                    inactiveLabel="OpenAI"
                                    inactiveClassName="text-[#3E3650] bg-[#F3F1F7]"
                                />
                            </div>
                        )
                    }
                    bodyClassName="hidden"
                />

                {/* Table */}
                <div className="et-panel overflow-hidden">
                    <div className="w-full overflow-x-auto">
                        <table className="et-table min-w-[900px]">
                            <TableHeader
                                columns={[
                                    { label: "ID" },
                                    { label: "Setting" },
                                    { label: "Value" },
                                    { label: "Created" },
                                    { label: "Updated" },
                                    { label: "Edit", className: "text-right" },
                                ]}
                            />
                            <tbody>
                                {loading ? (
                                    <TableSkeleton rows={5} />
                                ) : configs.length > 0 ? (
                                    configs.map((config) => (
                                        <tr key={config.config_id}>
                                            <td className="align-top">
                                                <span className="et-id">#{config.config_id}</span>
                                            </td>
                                            <td className="max-w-[380px] align-top">
                                                <code className="font-mono text-[13px] font-semibold text-[#221A30] break-all">{config.key}</code>
                                                {config.description ? (
                                                    <p className="mt-1 line-clamp-2 text-[13px] leading-snug text-[#7A7389]">{config.description}</p>
                                                ) : null}
                                            </td>
                                            <td className="max-w-[280px] align-top">
                                                <span className="inline-block max-w-full break-all rounded-[10px] border border-[#E8E4EF] bg-[#FAF8FC] px-2.5 py-1 font-mono text-[13px] font-medium tabular-nums text-[#3E3650]">
                                                    {config.value}
                                                </span>
                                            </td>
                                            <td className="align-top">
                                                <DateTime
                                                    date={new Date(config.createdAt).toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" })}
                                                    time={new Date(config.createdAt).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true })}
                                                />
                                            </td>
                                            <td className="align-top">
                                                <DateTime
                                                    date={new Date(config.updatedAt).toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" })}
                                                    time={new Date(config.updatedAt).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true })}
                                                />
                                            </td>
                                            <td className="align-top">
                                                <div className="flex justify-end">
                                                    <button
                                                        onClick={() => router.push(`/admin-config/edit/${encodeURIComponent(config.key)}?value=${encodeURIComponent(config.value)}`)}
                                                        aria-label={`Edit ${config.key}`}
                                                        className="et-icon-btn"
                                                    >
                                                        <Pencil size={16} />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan={6} className="!p-0">
                                            <EmptyState
                                                icon={<SearchX size={24} />}
                                                title="No settings yet"
                                                body="Settings appear here once the server creates them."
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
