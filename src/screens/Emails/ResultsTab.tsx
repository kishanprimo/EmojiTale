import { useEffect, useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import { EmptyState, Panel } from "@/components/ui/kit";
import { apiError } from "@/lib/costsApi";
import { emailsApi, type DryRun, type EmailLogRow, type EmailStats } from "@/lib/emailsApi";
import { kindName, languageName } from "./emailKinds";

/** Fewer people than this in a group and the difference is mostly chance. */
const ENOUGH = 100;

const STATUS: Record<EmailLogRow["status"], { label: string; tone: string }> = {
    sent: { label: "Sent", tone: "sun" },
    pending: { label: "Sending", tone: "mist" },
    holdout: { label: "Not sent, comparison group", tone: "mist" },
    failed: { label: "Failed", tone: "coral" },
    rejected: { label: "Address refused", tone: "coral" },
};

const SKIPPED: Record<string, string> = {
    too_soon: "had an email too recently",
    monthly_limit: "reached the 30-day limit",
    recent_push: "just got a push notification",
    nothing_to_show: "have no story to show",
};

const BLOCKED: Record<string, string> = {
    disabled: "Emails are off, so nothing goes out yet.",
    no_postal_address: "Nothing goes out until the postal address is filled in.",
    mail_server_refused: "The mail server refused an email, so sending is paused for a few hours.",
    already_running: "Emails are going out right now.",
};

const when = (iso: string) => new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
const percent = (n: number | null) => (n === null ? "–" : `${n}%`);

function Stat({ label, value, note }: { label: string; value: string | number; note?: string }) {
    return (
        <div>
            <p className="text-[13px] text-[#6C6580]">{label}</p>
            <p className="et-kpi mt-1">{value}</p>
            {note ? <p className="et-help mt-1">{note}</p> : null}
        </div>
    );
}

export default function ResultsTab({ stats }: { stats: EmailStats }) {
    const [page, setPage] = useState(1);
    const [log, setLog] = useState<{ emails: EmailLogRow[]; meta: { total: number; limit: number } } | null>(null);
    const [dry, setDry] = useState<DryRun | null>(null);
    const [checking, setChecking] = useState(false);

    useEffect(() => {
        let current = true;
        emailsApi
            .log(page)
            .then((d) => current && setLog(d))
            .catch((e) => toast.error(apiError(e, "Couldn't load the sent emails")));
        return () => {
            current = false;
        };
    }, [page]);

    const check = async () => {
        setChecking(true);
        try {
            setDry(await emailsApi.dryRun());
        } catch (e) {
            toast.error(apiError(e, "Couldn't check"));
        } finally {
            setChecking(false);
        }
    };

    const { mailed, holdout, lift_pct } = stats.comeback;
    const enough = mailed.judged >= ENOUGH && holdout.judged >= ENOUGH;
    const pages = log ? Math.max(1, Math.ceil(log.meta.total / log.meta.limit)) : 1;

    return (
        <div className="space-y-5">
            <Panel title={`Last ${stats.days} days`}>
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                    <Stat label="Emails sent" value={stats.sent} />
                    <Stat label="Unsubscribed" value={stats.unsubscribed} note={stats.unsubscribed_pct === null ? undefined : `${stats.unsubscribed_pct}% of emails sent`} />
                    <Stat label="Came back after an email" value={percent(mailed.returned_pct)} note={`${mailed.returned} of ${mailed.judged} within 7 days`} />
                    <Stat label="Came back without one" value={percent(holdout.returned_pct)} note={`${holdout.returned} of ${holdout.judged} within 7 days`} />
                </div>
                <p className="mt-5 text-[14px] text-[#4A4458]">
                    {enough && lift_pct !== null
                        ? lift_pct > 0
                            ? `The emails bring back about ${lift_pct} more families in every 100.`
                            : "So far the emails don't bring back more families than sending nothing."
                        : `Too early to say whether the emails work. It takes about ${ENOUGH} families in each group.`}
                </p>
            </Panel>

            <Panel
                title="Who would get an email now"
                description="Only a check. Nothing is sent."
                actions={
                    <button type="button" className="et-btn et-btn-secondary et-btn-sm" disabled={checking} onClick={check}>
                        {checking ? "Checking…" : "Check"}
                    </button>
                }
            >
                {dry ? (
                    <div className="space-y-3 text-[14px] text-[#4A4458]">
                        <p>
                            {dry.sent} {dry.sent === 1 ? "person is" : "people are"} due an email, each in their own morning. {dry.holdout} more are in the comparison group.
                            {dry.blocked ? ` ${BLOCKED[dry.blocked] ?? ""}` : ""}
                        </p>
                        {Object.keys(dry.skipped).length ? (
                            <p>Left out: {Object.entries(dry.skipped).map(([why, n]) => `${n} ${SKIPPED[why] ?? why}`).join(", ")}.</p>
                        ) : null}
                        {dry.preview.length ? (
                            <div className="overflow-x-auto">
                                <table className="et-table">
                                    <thead><tr><th>User</th><th>Email</th><th>Story</th><th>Language</th></tr></thead>
                                    <tbody>
                                        {dry.preview.filter((p) => !p.holdout).map((p) => (
                                            <tr key={p.user_id}><td>#{p.user_id}</td><td>{kindName(p.kind)}</td><td>{p.story}</td><td>{languageName(p.language)}</td></tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        ) : null}
                    </div>
                ) : (
                    <p className="text-[14px] text-[#6C6580]">Press Check to see the list.</p>
                )}
            </Panel>

            <Panel title="Recent emails" bodyClassName="overflow-x-auto">
                {log && !log.emails.length ? (
                    <EmptyState title="Nothing sent yet" body="Emails show up here once they start going out." action={<Link href="/emails/welcome" className="et-btn et-btn-secondary et-btn-sm">Look at the welcome email</Link>} />
                ) : (
                    <table className="et-table">
                        <thead><tr><th>When</th><th>To</th><th>Email</th><th>Language</th><th>Status</th><th>Came back</th></tr></thead>
                        <tbody>
                            {log?.emails.map((e) => (
                                <tr key={e.email_id}>
                                    <td className="whitespace-nowrap">{when(e.at)}</td>
                                    <td>{e.email ?? `#${e.user_id}`}</td>
                                    <td>{kindName(e.kind)}</td>
                                    <td>{languageName(e.language)}</td>
                                    <td><span className={`et-tag ${STATUS[e.status].tone}`} title={e.error ?? undefined}>{STATUS[e.status].label}</span></td>
                                    <td className="whitespace-nowrap">{e.returned_at ? when(e.returned_at) : "–"}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
                {pages > 1 ? (
                    <div className="flex items-center justify-end gap-3 p-3 text-[13px] text-[#6C6580]">
                        <button type="button" className="et-btn et-btn-secondary et-btn-sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Newer</button>
                        Page {page} of {pages}
                        <button type="button" className="et-btn et-btn-secondary et-btn-sm" disabled={page >= pages} onClick={() => setPage(page + 1)}>Older</button>
                    </div>
                ) : null}
            </Panel>
        </div>
    );
}
