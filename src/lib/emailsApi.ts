import axios from "@/lib/axiosConfiguration";

/** Emails to parents (backend: /api/admin/emails). */

export type EmailKind = "welcome" | "setup" | "unfinished" | "new_stories" | "picked" | "plan_ended";
export type TemplateKind = EmailKind | "common" | "design";
export type Fields = Record<string, string>;

export interface EmailSettings {
    enabled: boolean;
    off_kinds: EmailKind[];
    comeback_steps: number[];
    max_days_away: number;
    min_gap_days: number;
    max_per_30_days: number;
    window: string;
    daily_limit: number;
    holdout_pct: number;
    postal_address: string;
}

interface Group {
    total: number;
    /** Old enough to have had their 7 days. */
    judged: number;
    returned: number;
    returned_pct: number | null;
}

export interface EmailStats {
    days: number;
    sent: number;
    unsubscribed: number;
    unsubscribed_pct: number | null;
    failed: number;
    rejected: number;
    comeback: { mailed: Group; holdout: Group; lift_pct: number | null };
    sent_by_kind: Record<EmailKind, number>;
}

export interface EmailOverview {
    settings: EmailSettings;
    stats: EmailStats;
    languages: string[];
    edited: { kind: TemplateKind; language: string }[];
}

export interface EmailLogRow {
    email_id: number;
    user_id: number;
    email: string | null;
    kind: EmailKind;
    step: number | null;
    language: string;
    status: "pending" | "sent" | "holdout" | "failed" | "rejected";
    error: string | null;
    at: string;
    returned_at: string | null;
}

export interface DryRun {
    blocked?: string;
    sent: number;
    holdout: number;
    skipped: Record<string, number>;
    preview: { user_id: number; kind: EmailKind; step: number | null; language: string; story: string; holdout: boolean }[];
}

export interface SampleRequest {
    kind: EmailKind;
    lang: string;
    fields?: Fields;
    common?: Fields;
    design?: Fields;
    layout?: Fields;
    last?: boolean;
    free?: boolean;
}

const data = <T,>(p: Promise<{ data: { data: T } }>) => p.then((r) => r.data.data);

export const emailsApi = {
    overview: (days = 30) => data<EmailOverview>(axios.get("/admin/emails", { params: { days } })),
    saveSettings: (settings: Partial<EmailSettings>) =>
        data<{ settings: EmailSettings }>(axios.put("/admin/emails/settings", settings)).then((d) => d.settings),
    dryRun: () => data<DryRun>(axios.post("/admin/emails/dry-run")),
    log: (page: number) =>
        data<{ emails: EmailLogRow[]; meta: { total: number; limit: number } }>(axios.get("/admin/emails/log", { params: { page, limit: 20 } })),
    /** Wording: a language. Look: "all" ("design" for every email, a kind for that email's image, link and stories). */
    template: (kind: TemplateKind, lang: string) =>
        data<{ original: Fields; fields: Fields }>(axios.get(`/admin/emails/templates/${kind}/${lang}`)),
    saveTemplate: (kind: TemplateKind, lang: string, fields: Fields) =>
        data<{ fields: Fields }>(axios.put(`/admin/emails/templates/${kind}/${lang}`, { fields })).then((d) => d.fields),
    preview: (body: SampleRequest) => data<{ subject: string; html: string }>(axios.post("/admin/emails/preview", body)),
    test: (body: SampleRequest & { to: string }) => data<{ subject: string }>(axios.post("/admin/emails/test", body)),
};
