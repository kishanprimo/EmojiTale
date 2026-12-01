"use client";

import { useRouter, useSearchParams } from "next/navigation";
import DashboardLayout from "@/layouts/DashboardLayout";
import SpeciesTab from "./SpeciesTab";
import AccessoriesTab from "./AccessoriesTab";
import EventsTab from "./EventsTab";
import SettingsTab from "./SettingsTab";
import InsightsTab from "./InsightsTab";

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
            <div className="mx-auto max-w-7xl">
                <h1 className="text-2xl font-bold text-gray-900">Story Pets</h1>
                <p className="mb-5 text-sm text-gray-500">Children feed their pet by reading every day; surprises dress it up.</p>
                <div className="mb-6 flex gap-1 overflow-x-auto rounded-xl bg-gray-100 p-1">
                    {TABS.map((t) => (
                        <button
                            key={t.key}
                            onClick={() => router.replace(`/pets?tab=${t.key}`)}
                            className={`whitespace-nowrap rounded-lg px-4 py-2 text-sm font-semibold transition ${active.key === t.key ? "bg-white text-[#2563EB] shadow-sm" : "text-gray-600 hover:text-gray-900"}`}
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
