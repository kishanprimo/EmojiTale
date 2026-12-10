"use client";

import { useRouter, useSearchParams } from "next/navigation";
import DashboardLayout from "@/layouts/DashboardLayout";
import SpeciesTab from "./SpeciesTab";
import AccessoriesTab from "./AccessoriesTab";
import EventsTab from "./EventsTab";
import SettingsTab from "./SettingsTab";
import InsightsTab from "./InsightsTab";
import { PageHeader } from "@/components/ui/kit";

const TABS = [
    { key: "species", label: "Pets", Comp: SpeciesTab },
    { key: "accessories", label: "Accessories", Comp: AccessoriesTab },
    { key: "events", label: "Events", Comp: EventsTab },
    { key: "settings", label: "Growth", Comp: SettingsTab },
    { key: "insights", label: "Insights", Comp: InsightsTab },
] as const;

export default function PetsHome() {
    const router = useRouter();
    const params = useSearchParams();
    const active = TABS.find((t) => t.key === params.get("tab")) ?? TABS[0];

    return (
        <DashboardLayout>
            <div className="et-page">
                <PageHeader
                    title="Story Pets"
                    description="Children feed their pet by reading every day; surprises dress it up."
                />
                <div className="mb-7 max-w-full overflow-x-auto">
                    <div className="et-tabs flex-nowrap" role="tablist">
                        {TABS.map((t) => (
                            <button
                                key={t.key}
                                role="tab"
                                aria-selected={active.key === t.key}
                                data-active={active.key === t.key}
                                onClick={() => router.replace(`/pets?tab=${t.key}`)}
                                className="et-tab whitespace-nowrap"
                            >
                                {t.label}
                            </button>
                        ))}
                    </div>
                </div>
                <active.Comp key={active.key} />
            </div>
        </DashboardLayout>
    );
}
