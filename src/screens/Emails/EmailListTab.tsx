import { useEffect, useState } from "react";
import Link from "next/link";
import { Pencil } from "lucide-react";
import { Panel } from "@/components/ui/kit";
import { apiError } from "@/lib/costsApi";
import { emailsApi, type EmailKind, type EmailOverview, type EmailSettings } from "@/lib/emailsApi";
import { ALL_KINDS, KIND_GROUPS, SERVICE_EMAILS, languageName } from "./emailKinds";
import MailThumb, { type Device } from "./MailThumb";

type Mails = Partial<Record<EmailKind, { subject: string; html: string }>>;

export default function EmailListTab({
    overview,
    saving,
    save,
}: {
    overview: EmailOverview;
    saving: boolean;
    save: (change: Partial<EmailSettings>, message?: string) => Promise<boolean>;
}) {
    const { settings, stats } = overview;
    const [lang, setLang] = useState("en");
    const [device, setDevice] = useState<Device>("phone");
    const [mails, setMails] = useState<Mails>({});
    const [problem, setProblem] = useState<string | null>(null);

    useEffect(() => {
        let current = true;
        Promise.all(ALL_KINDS.map(({ kind }) => emailsApi.preview({ kind, lang }).then((m) => [kind, m] as const)))
            .then((list) => current && setMails(Object.fromEntries(list)))
            .catch((e) => current && setProblem(apiError(e, "Couldn't make the previews")));
        return () => {
            current = false;
        };
    }, [lang]);

    const changeLanguage = (next: string) => {
        setMails({});
        setProblem(null);
        setLang(next);
    };

    const toggle = (kind: EmailKind, name: string) => {
        const on = !settings.off_kinds.includes(kind);
        void save(
            { off_kinds: on ? [...settings.off_kinds, kind] : settings.off_kinds.filter((k) => k !== kind) },
            `“${name}” is ${on ? "off" : "on"}`,
        );
    };

    return (
        <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-3">
                <label htmlFor="preview-language" className="text-[13.5px] font-medium">Show emails in</label>
                <select id="preview-language" className="et-select w-auto" value={lang} onChange={(e) => changeLanguage(e.target.value)}>
                    {overview.languages.map((l) => (
                        <option key={l} value={l}>{languageName(l)}</option>
                    ))}
                </select>
                <div className="et-tabs" role="tablist" aria-label="Screen size">
                    {(["phone", "computer"] as const).map((d) => (
                        <button key={d} type="button" role="tab" aria-selected={device === d} className="et-tab" onClick={() => setDevice(d)}>
                            {d === "phone" ? "Phone" : "Computer"}
                        </button>
                    ))}
                </div>
                {problem ? <p role="alert" className="et-error">{problem}</p> : null}
            </div>
            {KIND_GROUPS.map((group) => (
                <Panel key={group.title} title={group.title} description={group.description}>
                    <div className="grid gap-x-8 gap-y-8 [grid-template-columns:repeat(auto-fill,minmax(min(100%,280px),280px))]">
                        {group.kinds.map(({ kind, name, when }) => {
                            const on = !settings.off_kinds.includes(kind);
                            const mail = mails[kind];
                            const edit = `/emails/${kind}?lang=${lang}`;
                            return (
                                <article key={kind} className="flex flex-col">
                                    {problem ? null : (
                                        <Link href={edit} aria-label={`Edit “${name}”`} className="mb-3 block">
                                            <MailThumb html={mail?.html ?? null} title={`Preview of “${name}”`} device={device} />
                                        </Link>
                                    )}
                                    <div className="flex items-center justify-between gap-3">
                                        <h3 className="text-[14.5px] font-semibold">{name}</h3>
                                        <button type="button" role="switch" aria-checked={on} aria-label={`Send “${name}”`} className="et-switch" disabled={saving} onClick={() => toggle(kind, name)} />
                                    </div>
                                    <p className="et-help mt-1 flex-1">{when(settings)}</p>
                                    <div className="mt-3 flex items-center justify-between gap-3">
                                        <span className="text-[13px] tabular-nums text-[#6C6580]">{stats.sent_by_kind[kind]} sent in {stats.days} days</span>
                                        <Link href={edit} className="et-btn et-btn-primary et-btn-sm">
                                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" /> Edit
                                        </Link>
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                </Panel>
            ))}
            <Panel title="Account emails" description="Always sent, because people need them to use their account. Their text can't be changed here.">
                {SERVICE_EMAILS.map((e) => (
                    <div key={e.name} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b border-[#F2EFF6] py-4 first:pt-0 last:border-b-0 last:pb-0">
                        <div>
                            <p className="text-[14.5px] font-semibold">{e.name}</p>
                            <p className="et-help mt-0.5">{e.when}</p>
                        </div>
                        <span className="et-tag mist">Always on</span>
                    </div>
                ))}
            </Panel>
        </div>
    );
}
