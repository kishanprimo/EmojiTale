"use client";

import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Pencil, Plus, Trash2, X } from "lucide-react";
import { apiError, Billing, CostExpense, costsApi, EXPENSE_CATEGORIES, isoDay, usd } from "@/lib/costsApi";

const INPUT = "et-input";
const SELECT = "et-select";
const LABEL = "et-label";
export const PRIMARY = "et-btn et-btn-primary";
export const SECONDARY = "et-btn et-btn-secondary";
const BILLING_LABELS: Record<Billing, string> = { monthly: "Every month", yearly: "Every year", one_time: "One time" };

type Draft = { name: string; vendor: string; category: string; amount_usd: string; billing: Billing; start_date: string; end_date: string; notes: string };

const blank = (): Draft => ({ name: "", vendor: "", category: "server", amount_usd: "", billing: "monthly", start_date: isoDay(new Date()), end_date: "", notes: "" });

/** Common running costs for an app like this; the amount is left for you unless the price is fixed. */
const SUGGESTIONS: Partial<Draft>[] = [
    { name: "API server", vendor: "Hetzner", category: "server", billing: "monthly" },
    { name: "Database backups", vendor: "", category: "server", billing: "monthly" },
    { name: "Media storage (R2)", vendor: "Cloudflare", category: "storage", billing: "monthly" },
    { name: "Apple Developer Program", vendor: "Apple", category: "app_store", billing: "yearly", amount_usd: "99" },
    { name: "Google Play developer account", vendor: "Google", category: "app_store", billing: "one_time", amount_usd: "25" },
    { name: "ElevenLabs plan", vendor: "ElevenLabs", category: "ai_plan", billing: "monthly" },
    { name: "RevenueCat", vendor: "RevenueCat", category: "tools", billing: "monthly" },
    { name: "Domain", vendor: "", category: "tools", billing: "yearly" },
];

export default function ExpensesTab() {
    const [items, setItems] = useState<CostExpense[] | null>(null);
    const [editing, setEditing] = useState<{ id: number | null; draft: Draft } | null>(null);
    const [saving, setSaving] = useState(false);

    const load = () => costsApi.expenses().then(setItems).catch((e) => toast.error(apiError(e)));
    useEffect(() => {
        load();
    }, []);

    const open = (id: number | null, draft: Draft) => setEditing({ id, draft });
    const set = (patch: Partial<Draft>) => setEditing((e) => (e ? { ...e, draft: { ...e.draft, ...patch } } : e));

    const save = async () => {
        if (!editing) return;
        const d = editing.draft;
        setSaving(true);
        try {
            await costsApi.saveExpense(editing.id, {
                name: d.name,
                vendor: d.vendor || null,
                category: d.category,
                amount_usd: Number(d.amount_usd),
                billing: d.billing,
                start_date: d.start_date,
                end_date: d.end_date || null,
                notes: d.notes || null,
            });
            toast.success(editing.id ? "Expense updated" : "Expense added");
            setEditing(null);
            load();
        } catch (e) {
            toast.error(apiError(e));
        } finally {
            setSaving(false);
        }
    };

    const remove = async (e: CostExpense) => {
        if (!window.confirm(`Delete "${e.name}"? Past months will no longer include it.`)) return;
        try {
            await costsApi.removeExpense(e.expense_id);
            toast.success("Expense deleted");
            load();
        } catch (err) {
            toast.error(apiError(err));
        }
    };

    const monthly = (items ?? [])
        .filter((e) => e.billing !== "one_time" && (!e.end_date || e.end_date >= isoDay(new Date())) && e.start_date <= isoDay(new Date()))
        .reduce((a, e) => a + (e.billing === "yearly" ? e.amount_usd / 12 : e.amount_usd), 0);

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <p className="text-[14px] text-[#6C6580]">Costs the app can&apos;t measure by itself. Enter amounts in US dollars.</p>
                    <p className="mt-1.5 text-[14px] text-[#3E3650]">
                        Running now:{" "}
                        <b className="font-[family-name:var(--font-display)] text-[17px] font-semibold tabular-nums text-[#221A30]">{usd(monthly)}</b> per month
                    </p>
                </div>
                <button className={PRIMARY} onClick={() => open(null, blank())}>
                    <Plus size={16} /> Add expense
                </button>
            </div>

            {editing && (
                <div className="et-panel">
                    <div className="et-panel-head">
                        <h3 className="et-section-title">{editing.id ? "Edit expense" : "New expense"}</h3>
                        <button onClick={() => setEditing(null)} className="et-icon-btn" aria-label="Close">
                            <X size={18} />
                        </button>
                    </div>
                    <div className="et-panel-body">
                    {!editing.id && (
                        <div className="mb-5">
                        <p className="et-help mb-2 mt-0">Start from a common cost:</p>
                        <div className="flex flex-wrap gap-2">
                            {SUGGESTIONS.map((s) => (
                                <button
                                    key={s.name}
                                    onClick={() => set({ ...blank(), ...s, start_date: editing.draft.start_date })}
                                    className="rounded-full border border-[#E8E4EF] bg-white px-3 py-1.5 text-[13px] font-medium text-[#3E3650] transition hover:border-[#6A3DB0] hover:bg-[#F6F2FC] hover:text-[#552F92]"
                                >
                                    {s.name}
                                </button>
                            ))}
                        </div>
                        </div>
                    )}
                    <div className="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-3">
                        <div>
                            <label className={LABEL}>Name</label>
                            <input className={INPUT} value={editing.draft.name} onChange={(e) => set({ name: e.target.value })} placeholder="API server" />
                        </div>
                        <div>
                            <label className={LABEL}>Vendor</label>
                            <input className={INPUT} value={editing.draft.vendor} onChange={(e) => set({ vendor: e.target.value })} placeholder="Hetzner" />
                        </div>
                        <div>
                            <label className={LABEL}>Category</label>
                            <select className={SELECT} value={editing.draft.category} onChange={(e) => set({ category: e.target.value })}>
                                {Object.entries(EXPENSE_CATEGORIES).map(([k, v]) => (
                                    <option key={k} value={k}>
                                        {v}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className={LABEL}>Amount (USD)</label>
                            <input className={`${INPUT} tabular-nums`} type="number" min="0" step="0.01" value={editing.draft.amount_usd} onChange={(e) => set({ amount_usd: e.target.value })} />
                        </div>
                        <div>
                            <label className={LABEL}>Paid</label>
                            <select className={SELECT} value={editing.draft.billing} onChange={(e) => set({ billing: e.target.value as Billing })}>
                                {Object.entries(BILLING_LABELS).map(([k, v]) => (
                                    <option key={k} value={k}>
                                        {v}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className={LABEL}>{editing.draft.billing === "one_time" ? "Paid on" : "From"}</label>
                                <input className={INPUT} type="date" value={editing.draft.start_date} onChange={(e) => set({ start_date: e.target.value })} />
                            </div>
                            {editing.draft.billing !== "one_time" && (
                                <div>
                                    <label className={LABEL}>Until</label>
                                    <input className={INPUT} type="date" value={editing.draft.end_date} onChange={(e) => set({ end_date: e.target.value })} />
                                </div>
                            )}
                        </div>
                        <div className="md:col-span-3">
                            <label className={LABEL}>Notes</label>
                            <input className={INPUT} value={editing.draft.notes} onChange={(e) => set({ notes: e.target.value })} placeholder="Plan name, invoice number…" />
                        </div>
                    </div>
                    <p className="et-help mt-4">
                        Leave &ldquo;Until&rdquo; empty while you still pay it. A yearly cost counts as a twelfth each month. If you add a flat AI plan here (such as
                        ElevenLabs), set that provider&apos;s rate to 0 on the Rates tab so it isn&apos;t counted twice.
                    </p>
                    </div>
                    <div className="et-panel-foot">
                        <button className={SECONDARY} onClick={() => setEditing(null)}>
                            Cancel
                        </button>
                        <button className={PRIMARY} onClick={save} disabled={saving}>
                            {saving ? "Saving…" : "Save"}
                        </button>
                    </div>
                </div>
            )}

            <div className="et-panel overflow-x-auto">
                {!items ? (
                    <div className="h-40 animate-pulse bg-[#FAF8FC]" />
                ) : items.length === 0 ? (
                    <p className="et-empty text-[14px] text-[#6C6580]">No fixed costs yet. Add your server, store accounts and tools to see your full monthly cost.</p>
                ) : (
                    <table className="et-table min-w-[760px]">
                        <thead>
                            <tr>
                                <th>Name</th>
                                <th>Category</th>
                                <th>Paid</th>
                                <th>Dates</th>
                                <th className="text-right">Amount</th>
                                <th><span className="sr-only">Actions</span></th>
                            </tr>
                        </thead>
                        <tbody>
                            {items.map((e) => {
                                const ended = !!e.end_date && e.end_date < isoDay(new Date());
                                return (
                                    <tr key={e.expense_id} className={ended ? "text-[#A6A0B5]" : "text-[#3E3650]"}>
                                        <td>
                                            <p className={`font-semibold ${ended ? "" : "text-[#221A30]"}`}>{e.name}</p>
                                            {(e.vendor || e.notes) && <p className="mt-0.5 text-[12.5px] text-[#8A8399]">{[e.vendor, e.notes].filter(Boolean).join(" · ")}</p>}
                                        </td>
                                        <td>{EXPENSE_CATEGORIES[e.category] ?? e.category}</td>
                                        <td>{BILLING_LABELS[e.billing]}</td>
                                        <td className="whitespace-nowrap text-[13px] tabular-nums">
                                            {e.billing === "one_time" ? e.start_date : `${e.start_date} → ${e.end_date ?? "now"}`}
                                            {ended && " (ended)"}
                                        </td>
                                        <td className={`text-right font-semibold tabular-nums ${ended ? "" : "text-[#221A30]"}`}>{usd(e.amount_usd)}</td>
                                        <td>
                                            <div className="flex justify-end gap-1">
                                                <button
                                                    aria-label={`Edit ${e.name}`}
                                                    className="et-icon-btn"
                                                    onClick={() =>
                                                        open(e.expense_id, {
                                                            name: e.name,
                                                            vendor: e.vendor ?? "",
                                                            category: e.category,
                                                            amount_usd: String(e.amount_usd),
                                                            billing: e.billing,
                                                            start_date: e.start_date,
                                                            end_date: e.end_date ?? "",
                                                            notes: e.notes ?? "",
                                                        })
                                                    }
                                                >
                                                    <Pencil size={16} />
                                                </button>
                                                <button aria-label={`Delete ${e.name}`} className="et-icon-btn danger" onClick={() => remove(e)}>
                                                    <Trash2 size={16} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                )}
            </div>
        </div>
    );
}
