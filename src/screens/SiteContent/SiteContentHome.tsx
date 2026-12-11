"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import toast from "react-hot-toast";
import { ExternalLink, RotateCcw } from "lucide-react";
import DashboardLayout from "@/layouts/DashboardLayout";
import PageLoading from "@/components/common/PageLoading";
import { PageHeader, Panel } from "@/components/ui/kit";
import { apiError } from "@/lib/costsApi";
import { WEBSITE_URL } from "@/lib/legalApi";
import { apiProblems, siteContentApi } from "@/lib/siteContentApi";
import type { SiteSection, SiteValue } from "@/types/siteContent";
import { SpecFields } from "./SpecForm";

const formatDate = (iso: string) => new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });

export default function SiteContentHome() {
    const router = useRouter();
    const params = useSearchParams();
    const [sections, setSections] = useState<SiteSection[] | null>(null);
    const [draft, setDraft] = useState<SiteValue | null>(null);
    const [saving, setSaving] = useState(false);
    const [problems, setProblems] = useState<string[]>([]);

    useEffect(() => {
        siteContentApi
            .list()
            .then(setSections)
            .catch((e) => toast.error(apiError(e, "Couldn't load the website content")));
    }, []);

    const activeKey = params.get("key") ?? sections?.[0]?.key ?? null;
    const active = sections?.find((s) => s.key === activeKey) ?? null;
    const value = draft ?? active?.content ?? null;
    const dirty = !!draft && !!active && JSON.stringify(draft) !== JSON.stringify(active.content);

    useEffect(() => {
        if (!dirty) return;
        const warn = (e: BeforeUnloadEvent) => e.preventDefault();
        window.addEventListener("beforeunload", warn);
        return () => window.removeEventListener("beforeunload", warn);
    }, [dirty]);

    const groups = useMemo(() => {
        const map = new Map<string, SiteSection[]>();
        for (const s of sections ?? []) map.set(s.group, [...(map.get(s.group) ?? []), s]);
        return [...map.entries()];
    }, [sections]);

    const open = (key: string) => {
        if (dirty && !window.confirm("You have unsaved changes in this section. Leave without saving?")) return;
        setDraft(null);
        setProblems([]);
        router.replace(`/website-content?key=${encodeURIComponent(key)}`, { scroll: false });
    };

    const applySaved = (key: string, saved: { content: SiteValue; updated_at: string; updated_by: number | null }) => {
        setSections((prev) => prev?.map((s) => (s.key === key ? { ...s, ...saved } : s)) ?? prev);
        setDraft(null);
        setProblems([]);
    };

    const save = async () => {
        if (!active || !draft) return;
        setSaving(true);
        try {
            applySaved(active.key, await siteContentApi.save(active.key, draft));
            toast.success("Saved. The website shows it within 5 minutes.");
        } catch (e) {
            setProblems(apiProblems(e));
            toast.error(apiError(e, "Couldn't save"));
        } finally {
            setSaving(false);
        }
    };

    const reset = async () => {
        if (!active) return;
        if (!window.confirm(`Put “${active.label}” back to the original website text? Your edits to this section will be replaced.`)) return;
        try {
            applySaved(active.key, await siteContentApi.reset(active.key));
            toast.success("Original text restored.");
        } catch (e) {
            toast.error(apiError(e, "Couldn't restore"));
        }
    };

    return (
        <DashboardLayout>
            <div className="et-page">
                <PageHeader
                    title="Website content"
                    description="Every text, picture and link on emotales.com. Pick a section, edit it and save; the website shows the change within 5 minutes."
                />
                {!sections ? (
                    <PageLoading />
                ) : (
                    <div className="grid gap-5 lg:grid-cols-[280px_1fr]">
                        <nav aria-label="Website sections" className="et-panel h-fit p-2 lg:sticky lg:top-4">
                            {groups.map(([group, items]) => (
                                <div key={group} className="mb-2 last:mb-0">
                                    <p className="px-3 pt-2 pb-1 text-[11px] font-semibold tracking-[0.08em] text-[#A39DB3] uppercase">{group}</p>
                                    {items.map((s) => (
                                        <button
                                            key={s.key}
                                            type="button"
                                            onClick={() => open(s.key)}
                                            aria-current={s.key === activeKey ? "page" : undefined}
                                            className={`block w-full rounded-lg px-3 py-2 text-left text-[14px] transition-colors ${
                                                s.key === activeKey ? "bg-[#F1ECFA] font-semibold text-[#552F92]" : "text-[#4A4458] hover:bg-[#FAF8FC]"
                                            }`}
                                        >
                                            {s.label}
                                            {s.updated_by ? <span className="ml-1.5 text-[11px] font-medium text-[#1F8A57]">edited</span> : null}
                                        </button>
                                    ))}
                                </div>
                            ))}
                        </nav>

                        {active && value ? (
                            <div className="min-w-0">
                                {problems.length ? (
                                    <div role="alert" className="et-panel mb-4 border-[#F1C9D0] bg-[#FDF1F3] p-4 text-[14px] text-[#8E1F33]">
                                        <p className="font-semibold">Not saved yet. Please fix:</p>
                                        <ul className="mt-2 list-disc space-y-1 pl-5">
                                            {problems.slice(0, 15).map((p, i) => (
                                                <li key={i}>{p}</li>
                                            ))}
                                        </ul>
                                    </div>
                                ) : null}
                                <Panel
                                    title={active.label}
                                    description={active.description}
                                    actions={
                                        <>
                                            <a href={`${WEBSITE_URL}${active.path}`} target="_blank" rel="noreferrer" className="et-btn et-btn-secondary et-btn-sm">
                                                <ExternalLink className="h-3.5 w-3.5" /> View on website
                                            </a>
                                            <button type="button" className="et-btn et-btn-secondary et-btn-sm" onClick={reset} disabled={saving}>
                                                <RotateCcw className="h-3.5 w-3.5" /> Original text
                                            </button>
                                        </>
                                    }
                                    footer={
                                        <div className="flex flex-wrap items-center justify-between gap-3">
                                            <span className="text-[13px] text-[#6C6580]">
                                                {active.updated_by ? `Last saved ${formatDate(active.updated_at)}` : "Original website text, not edited yet"}
                                            </span>
                                            <div className="flex gap-2">
                                                <button type="button" className="et-btn et-btn-secondary" disabled={!dirty || saving} onClick={() => { setDraft(null); setProblems([]); }}>
                                                    Discard changes
                                                </button>
                                                <button type="button" className="et-btn et-btn-primary" disabled={!dirty || saving} onClick={save}>
                                                    {saving ? "Saving…" : dirty ? "Save" : "Saved"}
                                                </button>
                                            </div>
                                        </div>
                                    }
                                >
                                    <SpecFields key={active.key} fields={active.fields} value={value} onChange={setDraft} />
                                </Panel>
                            </div>
                        ) : null}
                    </div>
                )}
            </div>
        </DashboardLayout>
    );
}
