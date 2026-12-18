"use client";

import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import DashboardLayout from "@/layouts/DashboardLayout";
import PageLoading from "@/components/common/PageLoading";
import { PageHeader } from "@/components/ui/kit";
import { apiError } from "@/lib/costsApi";
import { emailsApi, type EmailOverview, type EmailSettings } from "@/lib/emailsApi";
import EmailListTab from "./EmailListTab";
import ResultsTab from "./ResultsTab";
import SettingsTab from "./SettingsTab";

const TABS = [
    { id: "emails", label: "Emails" },
    { id: "results", label: "Results" },
    { id: "settings", label: "Settings" },
] as const;
type Tab = (typeof TABS)[number]["id"];

export default function EmailsHome() {
    const [tab, setTab] = useState<Tab>("emails");
    const [overview, setOverview] = useState<EmailOverview | null>(null);
    const [saving, setSaving] = useState(false);

    const load = useCallback(() => {
        emailsApi
            .overview()
            .then(setOverview)
            .catch((e) => toast.error(apiError(e, "Couldn't load the emails")));
    }, []);
    useEffect(load, [load]);

    const save = async (change: Partial<EmailSettings>, message = "Saved") => {
        setSaving(true);
        try {
            const settings = await emailsApi.saveSettings(change);
            setOverview((o) => (o ? { ...o, settings } : o));
            toast.success(message);
            return true;
        } catch (e) {
            toast.error(apiError(e, "Couldn't save"));
            return false;
        } finally {
            setSaving(false);
        }
    };

    const switchAll = () => {
        if (!overview) return;
        const { enabled, postal_address } = overview.settings;
        if (!enabled && !postal_address) {
            toast.error("Add the company postal address first");
            setTab("settings");
            return;
        }
        if (!enabled && !window.confirm("Switch emails to parents on? The first ones go out to real people from their next morning.")) return;
        void save({ enabled: !enabled }, enabled ? "Emails to parents are off" : "Emails to parents are on");
    };

    if (!overview) {
        return (
            <DashboardLayout>
                <PageLoading />
            </DashboardLayout>
        );
    }
    const { enabled } = overview.settings;

    return (
        <DashboardLayout>
            <div className="et-page">
                <PageHeader
                    title="Emails"
                    description="Every email EmoTales sends: who gets it, when, and what it says."
                    actions={
                        <div className="flex items-center gap-2.5">
                            <span id="emails-on" className="text-[13.5px] font-medium">
                                Emails to parents are {enabled ? "on" : "off"}
                            </span>
                            <button type="button" role="switch" aria-checked={enabled} aria-labelledby="emails-on" className="et-switch" disabled={saving} onClick={switchAll} />
                        </div>
                    }
                />
                <div className="et-tabs mb-6 overflow-x-auto" role="tablist">
                    {TABS.map((t) => (
                        <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} className="et-tab" onClick={() => setTab(t.id)}>
                            {t.label}
                        </button>
                    ))}
                </div>
                {tab === "emails" ? <EmailListTab overview={overview} saving={saving} save={save} /> : null}
                {tab === "results" ? <ResultsTab stats={overview.stats} /> : null}
                {tab === "settings" ? <SettingsTab settings={overview.settings} saving={saving} save={save} /> : null}
            </div>
        </DashboardLayout>
    );
}
