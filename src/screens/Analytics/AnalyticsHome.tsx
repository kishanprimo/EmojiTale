"use client";

import { useRouter, useSearchParams } from "next/navigation";
import DashboardLayout from "@/layouts/DashboardLayout";
import { PageHeader } from "@/components/ui/kit";
import OverviewTab from "./OverviewTab";
import ErrorsTab from "./ErrorsTab";
import FunnelsTab from "./FunnelsTab";
import ScreensTab from "./ScreensTab";
import FeaturesTab from "./FeaturesTab";
import FeedbackTab from "./FeedbackTab";
import PeopleTab from "./PeopleTab";

const TABS = [
    { key: "overview", label: "Overview", Comp: OverviewTab },
    { key: "errors", label: "Errors", Comp: ErrorsTab },
    { key: "funnels", label: "Funnels", Comp: FunnelsTab },
    { key: "screens", label: "Where people leave", Comp: ScreensTab },
    { key: "features", label: "Features & retention", Comp: FeaturesTab },
    { key: "feedback", label: "Feedback", Comp: FeedbackTab },
    { key: "people", label: "One person", Comp: PeopleTab },
] as const;

export default function AnalyticsHome() {
    const router = useRouter();
    const params = useSearchParams();
    const active = TABS.find((t) => t.key === params.get("tab")) ?? TABS[0];
    const go = (tab: string) => {
        const next = new URLSearchParams();
        next.set("tab", tab);
        const range = params.get("range");
        if (range) next.set("range", range);
        router.replace(`/analytics?${next.toString()}`);
    };

    return (
        <DashboardLayout>
            <div className="et-page">
                <PageHeader
                    title="Analytics"
                    description="Our own tracking, stored on our server only (no Google or Meta): what breaks, where people drop off, and what keeps them coming back."
                />
                <div className="et-tabs mb-6 overflow-x-auto" role="tablist">
                    {TABS.map((t) => (
                        <button
                            key={t.key}
                            role="tab"
                            aria-selected={active.key === t.key}
                            data-active={active.key === t.key}
                            onClick={() => go(t.key)}
                            className="et-tab whitespace-nowrap"
                        >
                            {t.label}
                        </button>
                    ))}
                </div>
                <active.Comp key={active.key} />
            </div>
        </DashboardLayout>
    );
}
