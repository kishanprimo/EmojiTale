"use client";

import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Check, Plus } from "lucide-react";
import { apiError, CostRate, costsApi, CostUnit, UNIT_LABELS } from "@/lib/costsApi";
import { PRIMARY } from "./ExpensesTab";

const CELL_INPUT = "w-28 rounded-lg border border-gray-300 px-2 py-1.5 text-right text-sm outline-none focus:border-[#2563EB]";
const INPUT = "w-full rounded-xl border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#2563EB]";

type Edits = Record<number, { input_price: string; output_price: string }>;

export default function RatesTab() {
    const [rates, setRates] = useState<CostRate[] | null>(null);
    const [edits, setEdits] = useState<Edits>({});
    const [adding, setAdding] = useState(false);
    const [draft, setDraft] = useState({ provider: "openai", model: "", unit: "tokens" as CostUnit, input_price: "", output_price: "", note: "" });

    const load = () => costsApi.rates().then(setRates).catch((e) => toast.error(apiError(e)));
    useEffect(() => {
        load();
    }, []);

    const value = (r: CostRate, k: "input_price" | "output_price") => edits[r.rate_id]?.[k] ?? String(r[k]);
    const dirty = (r: CostRate) => !!edits[r.rate_id] && (Number(value(r, "input_price")) !== r.input_price || Number(value(r, "output_price")) !== r.output_price);
    const edit = (r: CostRate, k: "input_price" | "output_price", v: string) =>
        setEdits((e) => ({ ...e, [r.rate_id]: { input_price: value(r, "input_price"), output_price: value(r, "output_price"), [k]: v } }));

    const save = async (r: CostRate) => {
        try {
            await costsApi.saveRate(r.rate_id, { input_price: Number(value(r, "input_price")), output_price: Number(value(r, "output_price")), note: r.note });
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
                <div className="max-w-3xl space-y-1 text-sm text-gray-500">
                    <p>
                        The prices the server uses to cost every AI call, in US dollars. A model matches its closest name (&ldquo;gpt-4o-mini&rdquo; also prices
                        &ldquo;gpt-4o-mini-2024-07-18&rdquo;); <code>*</code> covers every model of that provider.
                    </p>
                    <p>A change applies to calls from now on (within a minute). Past calls keep the price they were made at. Check providers&apos; price pages now and then.</p>
                </div>
                <button className={PRIMARY} onClick={() => setAdding((a) => !a)}>
                    <Plus size={16} /> Add rate
                </button>
            </div>

            {adding && (
                <div className="grid grid-cols-1 gap-3 rounded-2xl border border-[#2563EB]/20 bg-white p-5 shadow-sm md:grid-cols-6">
                    <select className={INPUT} value={draft.provider} onChange={(e) => setDraft({ ...draft, provider: e.target.value })}>
                        {["openai", "groq", "elevenlabs"].map((p) => (
                            <option key={p}>{p}</option>
                        ))}
                    </select>
                    <input className={`${INPUT} md:col-span-2`} placeholder="Model, e.g. gpt-6-luna" value={draft.model} onChange={(e) => setDraft({ ...draft, model: e.target.value })} />
                    <select className={INPUT} value={draft.unit} onChange={(e) => setDraft({ ...draft, unit: e.target.value as CostUnit })}>
                        {Object.entries(UNIT_LABELS).map(([k, v]) => (
                            <option key={k} value={k}>
                                {v}
                            </option>
                        ))}
                    </select>
                    <input className={INPUT} type="number" min="0" step="any" placeholder={draft.unit === "tokens" ? "Input $" : "Price $"} value={draft.input_price} onChange={(e) => setDraft({ ...draft, input_price: e.target.value })} />
                    {draft.unit === "tokens" ? (
                        <input className={INPUT} type="number" min="0" step="any" placeholder="Output $" value={draft.output_price} onChange={(e) => setDraft({ ...draft, output_price: e.target.value })} />
                    ) : (
                        <span />
                    )}
                    <div className="md:col-span-6 flex justify-end">
                        <button className={PRIMARY} onClick={add} disabled={!draft.model || draft.input_price === ""}>
                            Save rate
                        </button>
                    </div>
                </div>
            )}

            <div className="overflow-x-auto rounded-2xl border border-gray-100 bg-white shadow-sm">
                {!rates ? (
                    <div className="h-40 animate-pulse bg-gray-50" />
                ) : (
                    <table className="w-full text-sm">
                        <thead className="bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500">
                            <tr>
                                <th className="px-4 py-3">Provider</th>
                                <th className="px-4 py-3">Model</th>
                                <th className="px-4 py-3">Priced</th>
                                <th className="px-4 py-3 text-right">Input / price ($)</th>
                                <th className="px-4 py-3 text-right">Output ($)</th>
                                <th className="px-4 py-3" />
                            </tr>
                        </thead>
                        <tbody>
                            {rates.map((r) => (
                                <tr key={r.rate_id} className="border-t border-gray-50 text-gray-800">
                                    <td className="px-4 py-2.5">{r.provider}</td>
                                    <td className="px-4 py-2.5">
                                        <p className="font-semibold">{r.model === "*" ? "All models (*)" : r.model}</p>
                                        {r.note && r.note !== UNIT_LABELS[r.unit] && <p className="max-w-md text-xs text-gray-500">{r.note}</p>}
                                    </td>
                                    <td className="px-4 py-2.5 text-xs text-gray-600">{UNIT_LABELS[r.unit]}</td>
                                    <td className="px-4 py-2.5 text-right">
                                        <input className={CELL_INPUT} type="number" min="0" step="any" value={value(r, "input_price")} onChange={(e) => edit(r, "input_price", e.target.value)} />
                                    </td>
                                    <td className="px-4 py-2.5 text-right">
                                        {r.unit === "tokens" ? (
                                            <input className={CELL_INPUT} type="number" min="0" step="any" value={value(r, "output_price")} onChange={(e) => edit(r, "output_price", e.target.value)} />
                                        ) : (
                                            <span className="text-gray-400">—</span>
                                        )}
                                    </td>
                                    <td className="px-4 py-2.5 text-right">
                                        {dirty(r) && (
                                            <button onClick={() => save(r)} className="inline-flex items-center gap-1 rounded-lg bg-[#2563EB] px-3 py-1.5 text-xs font-bold text-white">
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
