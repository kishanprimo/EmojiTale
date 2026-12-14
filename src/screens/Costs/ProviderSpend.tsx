"use client";

import Link from "next/link";
import { CostSummary, featureLabel, PROVIDERS, providerColor, providerLabel, usd } from "@/lib/costsApi";

type Row = NonNullable<CostSummary["by_provider"]>[number];

/** Providers in display order: known ones first (Claude always, so its spend is visible even at $0), then any other. */
const rowsFor = (data: CostSummary): Row[] => {
    const rows = data.by_provider ?? [];
    const known = Object.entries(PROVIDERS)
        .filter(([key, p]) => p.always || rows.some((r) => r.provider === key))
        .map(([key]) => rows.find((r) => r.provider === key) ?? { provider: key, calls: 0, cost_usd: 0, features: [] });
    const other = rows.filter((r) => !(r.provider in PROVIDERS));
    return [...known, ...other];
};

const pct = (part: number, whole: number) => (whole > 0 ? Math.round((part / whole) * 100) : 0);

/** "AI spend by provider": one share bar, then a card per company (Claude kept separate), then the total. */
export default function ProviderSpend({ data, who }: { data: CostSummary; who: string }) {
    const rows = rowsFor(data);
    const total = data.metered_usd;
    const calls = data.calls;

    return (
        <section className="et-panel p-[22px]" aria-labelledby="provider-spend-title">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
                <div>
                    <h3 id="provider-spend-title" className="et-section-title">
                        AI spend by provider
                    </h3>
                    <p className="et-section-sub">
                        Which AI company the money went to{data.source ? ` (${who} only)` : ""}. Claude is used only for story translation, so its cost stays separate.
                    </p>
                </div>
                <p className="text-right text-[13px] tabular-nums text-[#6C6580]">
                    <span className="block font-[family-name:var(--font-display)] text-[22px] font-semibold leading-tight text-[#221A30]">{usd(total)}</span>
                    {calls.toLocaleString()} AI calls in this range
                </p>
            </div>

            {/* Share bar: each provider's part of the AI spend. */}
            <div className="mb-2 flex h-3 w-full overflow-hidden rounded-full bg-[#EFEBF5]" role="img" aria-label={rows.map((r) => `${providerLabel(r.provider)} ${pct(r.cost_usd, total)}%`).join(", ")}>
                {total > 0 &&
                    rows
                        .filter((r) => r.cost_usd > 0)
                        .map((r) => (
                            <span
                                key={r.provider}
                                title={`${providerLabel(r.provider)}: ${usd(r.cost_usd)} (${pct(r.cost_usd, total)}%)`}
                                className="h-full first:rounded-l-full last:rounded-r-full"
                                style={{ width: `${Math.max(0.75, (r.cost_usd / total) * 100)}%`, background: providerColor(r.provider) }}
                            />
                        ))}
            </div>
            <div className="mb-5 flex flex-wrap gap-x-4 gap-y-1 text-[12.5px] text-[#6C6580]">
                {rows.map((r) => (
                    <span key={r.provider} className="inline-flex items-center gap-1.5 tabular-nums">
                        <span className="h-2 w-2 rounded-full" style={{ background: providerColor(r.provider) }} aria-hidden />
                        {providerLabel(r.provider)} {pct(r.cost_usd, total)}%
                    </span>
                ))}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-[repeat(auto-fit,minmax(200px,1fr))]">
                {rows.map((r) => (
                    <ProviderCard key={r.provider} row={r} total={total} />
                ))}
                <div className="flex flex-col justify-between rounded-[14px] border border-[#D9CBF0] bg-[#F6F1FD] p-4">
                    <div>
                        <p className="text-[14px] font-semibold text-[#552F92]">All providers</p>
                        <p className="mt-2 font-[family-name:var(--font-display)] text-2xl font-semibold tabular-nums text-[#552F92]">{usd(total)}</p>
                        <p className="text-[12.5px] tabular-nums text-[#6C6580]">{calls.toLocaleString()} calls · AI usage only</p>
                    </div>
                    <p className="mt-3 text-[12.5px] leading-snug text-[#8A8399]">Fixed costs (server, stores, tools) are added on top in Total spend.</p>
                </div>
            </div>
        </section>
    );
}

function ProviderCard({ row, total }: { row: Row; total: number }) {
    const meta = PROVIDERS[row.provider];
    const isClaude = row.provider === "anthropic";
    const top = row.features.slice(0, 2);

    return (
        <div className={`flex flex-col rounded-[14px] border p-4 ${isClaude ? "border-[#F0CDBE] bg-[#FDF7F4]" : "border-[#E8E4EF] bg-[#FCFBFE]"}`}>
            <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ background: providerColor(row.provider) }} aria-hidden />
                    <p className="text-[14px] font-semibold text-[#221A30]">{providerLabel(row.provider)}</p>
                </div>
                {isClaude && <span className="rounded-full bg-[#F7E1D7] px-2 py-0.5 text-[11.5px] font-semibold text-[#9A4A2C]">Translation</span>}
            </div>

            <p className="mt-2 font-[family-name:var(--font-display)] text-2xl font-semibold tabular-nums text-[#221A30]">{usd(row.cost_usd)}</p>
            <p className="text-[12.5px] tabular-nums text-[#6C6580]">
                {row.calls.toLocaleString()} calls · {pct(row.cost_usd, total)}% of AI spend
            </p>

            <div className="mt-3 flex-1 text-[12.5px] leading-snug text-[#6C6580]">
                {top.length ? (
                    <ul className="space-y-1">
                        {top.map((f) => (
                            <li key={f.feature} className="flex justify-between gap-2">
                                <span className="truncate">{featureLabel(f.feature)}</span>
                                <span className="shrink-0 tabular-nums text-[#3E3650]">{usd(f.cost_usd)}</span>
                            </li>
                        ))}
                        {row.features.length > 2 && <li className="text-[#8A8399]">+ {row.features.length - 2} more</li>}
                    </ul>
                ) : (
                    <p className="text-[#8A8399]">{isClaude ? "No stories translated with Claude in this range." : `Not used in this range. ${meta?.hint ? `Used for ${meta.hint}.` : ""}`}</p>
                )}
            </div>

            <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-[13px] font-semibold">
                {row.calls > 0 && (
                    <Link href={`/costs?tab=log&provider=${encodeURIComponent(row.provider)}`} className="text-[#6A3DB0] hover:underline">
                        See calls →
                    </Link>
                )}
                {isClaude && (
                    <Link href="/admin-config/all" className="text-[#9A4A2C] hover:underline">
                        On/off switch →
                    </Link>
                )}
            </div>
        </div>
    );
}
