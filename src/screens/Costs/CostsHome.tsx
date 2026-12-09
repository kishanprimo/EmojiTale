"use client";

import { useRouter, useSearchParams } from "next/navigation";
import DashboardLayout from "@/layouts/DashboardLayout";
import OverviewTab from "./OverviewTab";
import ExpensesTab from "./ExpensesTab";
import RatesTab from "./RatesTab";
import LogTab from "./LogTab";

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
            <div className="mx-auto max-w-7xl">
                <h1 className="text-2xl font-bold text-gray-900">Costs</h1>
                <p className="mb-5 text-sm text-gray-500">What the app costs to run: every AI call the server makes, plus the fixed costs you add.</p>
                <div className="mb-6 flex gap-1 overflow-x-auto rounded-xl bg-gray-100 p-1">
                    {TABS.map((t) => (
                        <button
                            key={t.key}
                            onClick={() => router.replace(`/costs?tab=${t.key}`)}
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
