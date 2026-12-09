"use client";

import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Pencil, Plus, Trash2, X } from "lucide-react";
import { apiError, Billing, CostExpense, costsApi, EXPENSE_CATEGORIES, isoDay, usd } from "@/lib/costsApi";

const INPUT = "w-full rounded-xl border border-gray-300 bg-white px-3 py-2.5 text-sm text-[#101828] outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20";
const LABEL = "mb-1 block text-sm font-medium text-[#344054]";
export const PRIMARY = "inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#1D4ED8] disabled:opacity-60";
export const SECONDARY = "inline-flex items-center gap-2 rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50";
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
                    <p className="text-sm text-gray-500">Costs the app can&apos;t measure by itself. Enter amounts in US dollars.</p>
                    <p className="mt-1 text-sm text-gray-900">
                        Running now: <b>{usd(monthly)}</b> per month
                    </p>
                </div>
                <button className={PRIMARY} onClick={() => open(null, blank())}>
                    <Plus size={16} /> Add expense
                </button>
            </div>

            {editing && (
                <div className="rounded-2xl border border-[#2563EB]/20 bg-white p-5 shadow-sm">
                    <div className="mb-4 flex items-center justify-between">
                        <h3 className="font-bold text-gray-900">{editing.id ? "Edit expense" : "New expense"}</h3>
                        <button onClick={() => setEditing(null)} className="text-gray-400 hover:text-gray-700" aria-label="Close">
                            <X size={18} />
                        </button>
                    </div>
                    {!editing.id && (
                        <div className="mb-4 flex flex-wrap gap-2">
                            {SUGGESTIONS.map((s) => (
                                <button
                                    key={s.name}
                                    onClick={() => set({ ...blank(), ...s, start_date: editing.draft.start_date })}
                                    className="rounded-full border border-gray-200 px-3 py-1 text-xs text-gray-700 hover:border-[#2563EB] hover:text-[#2563EB]"
                                >
                                    {s.name}
                                </button>
                            ))}
                        </div>
                    )}
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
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
                            <select className={INPUT} value={editing.draft.category} onChange={(e) => set({ category: e.target.value })}>
                                {Object.entries(EXPENSE_CATEGORIES).map(([k, v]) => (
                                    <option key={k} value={k}>
                                        {v}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className={LABEL}>Amount (USD)</label>
                            <input className={INPUT} type="number" min="0" step="0.01" value={editing.draft.amount_usd} onChange={(e) => set({ amount_usd: e.target.value })} />
                        </div>
                        <div>
                            <label className={LABEL}>Paid</label>
                            <select className={INPUT} value={editing.draft.billing} onChange={(e) => set({ billing: e.target.value as Billing })}>
                                {Object.entries(BILLING_LABELS).map(([k, v]) => (
                                    <option key={k} value={k}>
                                        {v}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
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
                    <p className="mt-3 text-xs text-gray-500">
                        Leave &ldquo;Until&rdquo; empty while you still pay it. A yearly cost counts as a twelfth each month. If you add a flat AI plan here (such as
                        ElevenLabs), set that provider&apos;s rate to 0 on the Rates tab so it isn&apos;t counted twice.
                    </p>
                    <div className="mt-4 flex justify-end gap-2">
                        <button className={SECONDARY} onClick={() => setEditing(null)}>
                            Cancel
                        </button>
                        <button className={PRIMARY} onClick={save} disabled={saving}>
                            {saving ? "Saving…" : "Save"}
                        </button>
                    </div>
                </div>
            )}

            <div className="overflow-x-auto rounded-2xl border border-gray-100 bg-white shadow-sm">
                {!items ? (
                    <div className="h-40 animate-pulse bg-gray-50" />
                ) : items.length === 0 ? (
                    <p className="p-10 text-center text-sm text-gray-500">No fixed costs yet. Add your server, store accounts and tools to see your full monthly cost.</p>
                ) : (
                    <table className="w-full text-sm">
                        <thead className="bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500">
                            <tr>
                                <th className="px-4 py-3">Name</th>
                                <th className="px-4 py-3">Category</th>
                                <th className="px-4 py-3">Paid</th>
                                <th className="px-4 py-3">Dates</th>
                                <th className="px-4 py-3 text-right">Amount</th>
                                <th className="px-4 py-3" />
                            </tr>
                        </thead>
                        <tbody>
                            {items.map((e) => {
                                const ended = !!e.end_date && e.end_date < isoDay(new Date());
                                return (
                                    <tr key={e.expense_id} className={`border-t border-gray-50 ${ended ? "text-gray-400" : "text-gray-800"}`}>
                                        <td className="px-4 py-3">
                                            <p className="font-semibold">{e.name}</p>
                                            {(e.vendor || e.notes) && <p className="text-xs text-gray-500">{[e.vendor, e.notes].filter(Boolean).join(" · ")}</p>}
                                        </td>
                                        <td className="px-4 py-3">{EXPENSE_CATEGORIES[e.category] ?? e.category}</td>
                                        <td className="px-4 py-3">{BILLING_LABELS[e.billing]}</td>
                                        <td className="px-4 py-3 text-xs">
                                            {e.billing === "one_time" ? e.start_date : `${e.start_date} → ${e.end_date ?? "now"}`}
                                            {ended && " (ended)"}
                                        </td>
                                        <td className="px-4 py-3 text-right font-semibold">{usd(e.amount_usd)}</td>
                                        <td className="px-4 py-3">
                                            <div className="flex justify-end gap-2">
                                                <button
                                                    aria-label="Edit"
                                                    className="text-gray-400 hover:text-[#2563EB]"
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
                                                <button aria-label="Delete" className="text-gray-400 hover:text-red-600" onClick={() => remove(e)}>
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
