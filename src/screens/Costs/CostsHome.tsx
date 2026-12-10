"use client";

import { useRouter, useSearchParams } from "next/navigation";
import DashboardLayout from "@/layouts/DashboardLayout";
import OverviewTab from "./OverviewTab";
import ExpensesTab from "./ExpensesTab";
import RatesTab from "./RatesTab";
import LogTab from "./LogTab";
import { PageHeader } from "@/components/ui/kit";

const TABS = [
    { key: "overview", label: "Overview", Comp: OverviewTab },
    { key: "expenses", label: "Fixed costs", Comp: ExpensesTab },
    { key: "rates", label: "AI rates", Comp: RatesTab },
    { key: "log", label: "Call log", Comp: LogTab },
] as const;

export default function CostsHome() {
    const router = useRouter();
    const params = useSearchParams();
    const active = TABS.find((t) => t.key === params.get("tab")) ?? TABS[0];

    return (
        <DashboardLayout>
            <div className="et-page">
                <PageHeader title="Costs" description="What the app costs to run: every AI call the server makes, plus the fixed costs you add." />
                <div className="et-tabs mb-6 overflow-x-auto" role="tablist">
                    {TABS.map((t) => (
                        <button
                            key={t.key}
                            role="tab"
                            aria-selected={active.key === t.key}
                            data-active={active.key === t.key}
                            onClick={() => router.replace(`/costs?tab=${t.key}`)}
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
