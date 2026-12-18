import { useState } from "react";
import { FormRow, Panel } from "@/components/ui/kit";
import type { EmailSettings } from "@/lib/emailsApi";

type Draft = Record<"postal_address" | "comeback_steps" | "max_days_away" | "min_gap_days" | "max_per_30_days" | "from" | "to" | "daily_limit" | "holdout_pct", string>;

const draftOf = (s: EmailSettings): Draft => {
    const [from = "", to = ""] = s.window.split("-").map((t) => t.trim().padStart(5, "0"));
    return {
        postal_address: s.postal_address,
        comeback_steps: s.comeback_steps.join(", "),
        max_days_away: String(s.max_days_away),
        min_gap_days: String(s.min_gap_days),
        max_per_30_days: String(s.max_per_30_days),
        from,
        to,
        daily_limit: String(s.daily_limit),
        holdout_pct: String(s.holdout_pct),
    };
};

const NUMBERS = [
    { key: "max_days_away", label: "Stop after", unit: "days away", help: "Families away longer than this are left alone." },
    { key: "min_gap_days", label: "Days between emails", unit: "days", help: "A comeback email waits at least this long after any earlier one." },
    { key: "max_per_30_days", label: "Most for one person", unit: "in 30 days", help: "All emails on this page counted together." },
    { key: "daily_limit", label: "Most in a day", unit: "emails", help: "Sign-in codes use the same mailbox. Keep this well below what your Hostinger plan allows." },
    { key: "holdout_pct", label: "Comparison group", unit: "% get no comeback email", help: "Shows whether the emails really bring people back. 0 sends to everyone." },
] as const;

export default function SettingsTab({
    settings,
    saving,
    save,
}: {
    settings: EmailSettings;
    saving: boolean;
    save: (change: Partial<EmailSettings>, message?: string) => Promise<boolean>;
}) {
    const [draft, setDraft] = useState(() => draftOf(settings));
    const dirty = JSON.stringify(draft) !== JSON.stringify(draftOf(settings));
    const set = (key: keyof Draft, value: string) => setDraft((d) => ({ ...d, [key]: value }));
    const numberOf = (text: string) => (text.trim() ? Number(text) : NaN);

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        void save({
            postal_address: draft.postal_address,
            comeback_steps: draft.comeback_steps.split(",").map(numberOf),
            max_days_away: numberOf(draft.max_days_away),
            min_gap_days: numberOf(draft.min_gap_days),
            max_per_30_days: numberOf(draft.max_per_30_days),
            window: `${draft.from}-${draft.to}`,
            daily_limit: numberOf(draft.daily_limit),
            holdout_pct: numberOf(draft.holdout_pct),
        });
    };

    return (
        <form onSubmit={submit}>
            <Panel
                title="Settings"
                footer={
                    <div className="flex justify-end">
                        <button type="submit" className="et-btn et-btn-primary" disabled={!dirty || saving}>
                            {saving ? "Saving…" : "Save"}
                        </button>
                    </div>
                }
            >
                <FormRow label="Company postal address" htmlFor="postal_address" required help="Shown at the bottom of each email. US law requires it, so nothing is sent without it.">
                    <input id="postal_address" className="et-input" maxLength={200} value={draft.postal_address} onChange={(e) => set("postal_address", e.target.value)} />
                </FormRow>
                <FormRow label="Comeback emails after" htmlFor="comeback_steps" help="Days without opening the app, separated by commas. After the last one we stay quiet until the family comes back.">
                    <div className="flex items-center gap-2.5">
                        <input id="comeback_steps" className="et-input max-w-[180px]" value={draft.comeback_steps} onChange={(e) => set("comeback_steps", e.target.value)} />
                        <span className="text-[13.5px] text-[#6C6580]">days</span>
                    </div>
                </FormRow>
                <FormRow label="Time of day" htmlFor="from" help="In each parent's own time zone.">
                    <div className="flex items-center gap-2.5">
                        <input id="from" type="time" aria-label="From" className="et-input max-w-[130px]" value={draft.from} onChange={(e) => set("from", e.target.value)} />
                        <span className="text-[13.5px] text-[#6C6580]">to</span>
                        <input type="time" aria-label="To" className="et-input max-w-[130px]" value={draft.to} onChange={(e) => set("to", e.target.value)} />
                    </div>
                </FormRow>
                {NUMBERS.map((n) => (
                    <FormRow key={n.key} label={n.label} htmlFor={n.key} help={n.help}>
                        <div className="flex items-center gap-2.5">
                            <input id={n.key} type="number" min={0} className="et-input max-w-[110px]" value={draft[n.key]} onChange={(e) => set(n.key, e.target.value)} />
                            <span className="text-[13.5px] text-[#6C6580]">{n.unit}</span>
                        </div>
                    </FormRow>
                ))}
            </Panel>
        </form>
    );
}
