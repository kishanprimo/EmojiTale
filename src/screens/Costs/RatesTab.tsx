"use client";

import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Check, Plus } from "lucide-react";
import { apiError, CostRate, costsApi, CostUnit, UNIT_LABELS, PROVIDERS, providerLabel } from "@/lib/costsApi";
import { PRIMARY } from "./ExpensesTab";

const CELL_INPUT = "et-input !min-h-[36px] w-28 !rounded-[10px] !px-2.5 !py-1.5 text-right tabular-nums";
const INPUT = "et-input";
const SELECT = "et-select";

type PriceKey = "input_price" | "output_price" | "cached_price";
type Edits = Record<number, Record<PriceKey, string>>;
const asText = (n: number | null) => (n === null || n === undefined ? "" : String(n));

export default function RatesTab() {
    const [rates, setRates] = useState<CostRate[] | null>(null);
    const [edits, setEdits] = useState<Edits>({});
    const [adding, setAdding] = useState(false);
    const [draft, setDraft] = useState({ provider: "openai", model: "", unit: "tokens" as CostUnit, input_price: "", output_price: "", note: "" });

    const load = () => costsApi.rates().then(setRates).catch((e) => toast.error(apiError(e)));
    useEffect(() => {
        load();
    }, []);

    const value = (r: CostRate, k: PriceKey) => edits[r.rate_id]?.[k] ?? asText(r[k]);
    const dirty = (r: CostRate) =>
        !!edits[r.rate_id] &&
        (Number(value(r, "input_price")) !== r.input_price ||
            Number(value(r, "output_price")) !== r.output_price ||
            value(r, "cached_price") !== asText(r.cached_price));
    const edit = (r: CostRate, k: PriceKey, v: string) =>
        setEdits((e) => ({
            ...e,
            [r.rate_id]: { input_price: value(r, "input_price"), output_price: value(r, "output_price"), cached_price: value(r, "cached_price"), [k]: v },
        }));

    const save = async (r: CostRate) => {
        try {
            const cached = value(r, "cached_price");
            await costsApi.saveRate(r.rate_id, {
                input_price: Number(value(r, "input_price")),
                output_price: Number(value(r, "output_price")),
                cached_price: cached === "" ? null : Number(cached),
                note: r.note,
            });
            toast.success(`${r.model} price saved`);
            setEdits((e) => {
                const rest = { ...e };
                delete rest[r.rate_id];
                return rest;
            });
            load();
        } catch (e) {
            toast.error(apiError(e));
        }
    };

    const add = async () => {
        try {
            await costsApi.saveRate(null, {
                provider: draft.provider,
                model: draft.model,
                unit: draft.unit,
                input_price: Number(draft.input_price),
                output_price: draft.unit === "tokens" ? Number(draft.output_price || 0) : 0,
                note: draft.note || UNIT_LABELS[draft.unit],
            });
            toast.success("Rate added");
            setAdding(false);
            setDraft({ provider: "openai", model: "", unit: "tokens", input_price: "", output_price: "", note: "" });
            load();
        } catch (e) {
            toast.error(apiError(e));
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="max-w-3xl space-y-1.5 text-[14px] leading-relaxed text-[#6C6580]">
                    <p>
                        The prices the server uses to cost every AI call, in US dollars. A model matches its closest name (&ldquo;gpt-4o-mini&rdquo; also prices
                        &ldquo;gpt-4o-mini-2024-07-18&rdquo;); <code>*</code> covers every model of that provider.
                    </p>
                    <p>A change applies to calls from now on (within a minute). Past calls keep the price they were made at. Check providers&apos; price pages now and then.</p>
                    <p>
                        <b className="font-semibold text-[#3E3650]">Cached input</b>: OpenAI charges less for the part of a prompt it has seen recently. Leave it empty to charge cached tokens at the normal input
                        price.
                    </p>
                </div>
                <button className={PRIMARY} onClick={() => setAdding((a) => !a)}>
                    <Plus size={16} /> Add rate
                </button>
            </div>

            {adding && (
                <div className="et-panel">
                    <div className="et-panel-head">
                        <div>
                            <h3 className="et-section-title">New rate</h3>
                            <p className="et-section-sub">Prices in US dollars, per the unit you pick.</p>
                        </div>
                    </div>
                    <div className="et-panel-body grid grid-cols-1 gap-3 md:grid-cols-6">
                    <select aria-label="Provider" className={SELECT} value={draft.provider} onChange={(e) => setDraft({ ...draft, provider: e.target.value })}>
                        {Object.keys(PROVIDERS).map((p) => (
                            <option key={p} value={p}>
                            {providerLabel(p)}
                        </option>
                        ))}
                    </select>
                    <input aria-label="Model" className={`${INPUT} md:col-span-2`} placeholder="Model, e.g. gpt-6-luna" value={draft.model} onChange={(e) => setDraft({ ...draft, model: e.target.value })} />
                    <select aria-label="Priced per" className={SELECT} value={draft.unit} onChange={(e) => setDraft({ ...draft, unit: e.target.value as CostUnit })}>
                        {Object.entries(UNIT_LABELS).map(([k, v]) => (
                            <option key={k} value={k}>
                                {v}
                            </option>
                        ))}
                    </select>
                    <input aria-label={draft.unit === "tokens" ? "Input price in dollars" : "Price in dollars"} className={`${INPUT} tabular-nums`} type="number" min="0" step="any" placeholder={draft.unit === "tokens" ? "Input $" : "Price $"} value={draft.input_price} onChange={(e) => setDraft({ ...draft, input_price: e.target.value })} />
                    {draft.unit === "tokens" ? (
                        <input aria-label="Output price in dollars" className={`${INPUT} tabular-nums`} type="number" min="0" step="any" placeholder="Output $" value={draft.output_price} onChange={(e) => setDraft({ ...draft, output_price: e.target.value })} />
                    ) : (
                        <span />
                    )}
                    </div>
                    <div className="et-panel-foot">
                        <button className={PRIMARY} onClick={add} disabled={!draft.model || draft.input_price === ""}>
                            Save rate
                        </button>
                    </div>
                </div>
            )}

            <div className="et-panel overflow-x-auto">
                {!rates ? (
                    <div className="h-40 animate-pulse bg-[#FAF8FC]" />
                ) : (
                    <table className="et-table min-w-[860px]">
                        <thead>
                            <tr>
                                <th>Provider</th>
                                <th>Model</th>
                                <th>Priced per</th>
                                <th className="text-right">Input / price ($)</th>
                                <th className="text-right">Cached input ($)</th>
                                <th className="text-right">Output ($)</th>
                                <th><span className="sr-only">Save</span></th>
                            </tr>
                        </thead>
                        <tbody>
                            {rates.map((r) => (
                                <tr key={r.rate_id} className={dirty(r) ? "!bg-[#FBF8FF]" : ""}>
                                    <td><span className="et-chip">{providerLabel(r.provider)}</span></td>
                                    <td>
                                        <p className="font-semibold text-[#221A30]">{r.model === "*" ? "All models (*)" : r.model}</p>
                                        {r.note && r.note !== UNIT_LABELS[r.unit] && <p className="mt-0.5 max-w-md text-[12.5px] text-[#8A8399]">{r.note}</p>}
                                    </td>
                                    <td className="text-[13px] text-[#6C6580]">{UNIT_LABELS[r.unit]}</td>
                                    <td className="text-right">
                                        <input className={CELL_INPUT} type="number" min="0" step="any" value={value(r, "input_price")} onChange={(e) => edit(r, "input_price", e.target.value)} />
                                    </td>
                                    <td className="text-right">
                                        {r.unit === "tokens" ? (
                                            <input
                                                className={CELL_INPUT}
                                                type="number"
                                                min="0"
                                                step="any"
                                                placeholder="= input"
                                                value={value(r, "cached_price")}
                                                onChange={(e) => edit(r, "cached_price", e.target.value)}
                                            />
                                        ) : (
                                            <span className="text-[#A6A0B5]">—</span>
                                        )}
                                    </td>
                                    <td className="text-right">
                                        {r.unit === "tokens" ? (
                                            <input className={CELL_INPUT} type="number" min="0" step="any" value={value(r, "output_price")} onChange={(e) => edit(r, "output_price", e.target.value)} />
                                        ) : (
                                            <span className="text-[#A6A0B5]">—</span>
                                        )}
                                    </td>
                                    <td className="text-right">
                                        {dirty(r) && (
                                            <button onClick={() => save(r)} className="et-btn et-btn-primary et-btn-sm">
                                                <Check size={14} /> Save
                                            </button>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>
        </div>
    );
}
