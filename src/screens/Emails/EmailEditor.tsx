"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import { ArrowLeft, ImageUp } from "lucide-react";
import DashboardLayout from "@/layouts/DashboardLayout";
import { PageHeader, Panel } from "@/components/ui/kit";
import { apiError } from "@/lib/costsApi";
import { siteContentApi } from "@/lib/siteContentApi";
import { emailsApi, type EmailKind, type EmailSettings, type Fields, type TemplateKind } from "@/lib/emailsApi";
import DevicePreviews from "./DevicePreviews";
import { ALL_KINDS, languageName } from "./emailKinds";

const COMEBACK: EmailKind[] = ["unfinished", "new_stories", "picked"];

const OWN = [
    { key: "subject", label: "Subject" },
    { key: "heading", label: "Heading" },
    { key: "body", label: "Text", long: true },
    { key: "button", label: "Button" },
];
const SHARED = [
    { key: "greeting", label: "Greeting" },
    { key: "signoff", label: "Sign-off", long: true },
    { key: "preview", label: "Under the button, when only the first pages are free" },
    { key: "more", label: "Above the other stories" },
    { key: "last", label: "Note in the last comeback email", long: true },
    { key: "why", label: "Why they get this email", long: true },
    { key: "unsubscribe", label: "Unsubscribe link" },
];

interface Text {
    original: Fields;
    saved: Fields;
    draft: Fields;
}
type Part = "own" | "common" | "layout" | "design";
type Texts = Record<Part, Text>;
const PARTS: Part[] = ["own", "common", "layout", "design"];

const COLOURS = [
    { key: "button_color", label: "Button" },
    { key: "background", label: "Background" },
];
const same = (a: Fields, b: Fields) => Object.keys(b).every((k) => a[k] === b[k]);

const sampleOf = (kind: EmailKind, lang: string, t: Texts) => ({
    kind, lang, fields: t.own.draft, common: t.common.draft, layout: t.layout.draft, design: t.design.draft,
});

function ColourField({ id, label, value, onChange }: { id: string; label: string; value?: string; onChange: (colour: string) => void }) {
    return (
        <div>
            <label htmlFor={id} className="et-label">{label}</label>
            <div className="flex items-center gap-2">
                <input type="color" aria-label={`Pick a colour: ${label}`} disabled={!value} className="h-9 w-11 flex-none cursor-pointer rounded-[8px] border border-[var(--color-line)] bg-white p-1" value={value && /^#[0-9a-f]{6}$/i.test(value) ? value : "#ffffff"} onChange={(e) => onChange(e.target.value.toUpperCase())} />
                <input id={id} maxLength={7} disabled={value === undefined} className="et-input max-w-[130px]" value={value ?? ""} onChange={(e) => onChange(e.target.value)} />
            </div>
        </div>
    );
}

/** An uploaded picture; empty means the built-in one. */
function ImageField({ label, help, value, required, onChange }: { label: string; help: string; value?: string; required?: boolean; onChange: (url: string) => void }) {
    const input = useRef<HTMLInputElement>(null);
    const [uploading, setUploading] = useState(false);
    const upload = async (file: File) => {
        setUploading(true);
        try {
            onChange(await siteContentApi.upload(file));
        } catch (e) {
            toast.error(apiError(e, "Couldn't upload the picture"));
        } finally {
            setUploading(false);
            if (input.current) input.current.value = "";
        }
    };
    return (
        <div>
            <p className="et-label">{label}</p>
            <div className="flex flex-wrap items-center gap-3">
                {value ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={value} alt="" className="h-14 max-w-[180px] rounded-[8px] border border-[var(--color-line)] bg-white object-contain p-1" />
                ) : null}
                <input ref={input} type="file" accept="image/png,image/jpeg,image/gif,image/webp" hidden onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
                <button type="button" className="et-btn et-btn-secondary et-btn-sm" disabled={uploading || value === undefined} onClick={() => input.current?.click()}>
                    <ImageUp className="h-3.5 w-3.5" aria-hidden="true" /> {uploading ? "Uploading…" : value ? "Change" : "Upload picture"}
                </button>
                {value && !required ? (
                    <button type="button" className="et-btn et-btn-secondary et-btn-sm" onClick={() => onChange("")}>Remove</button>
                ) : null}
            </div>
            <p className="et-help mt-1.5">{help}</p>
        </div>
    );
}

export default function EmailEditor({ kind, startLang }: { kind: EmailKind; startLang: string }) {
    const info = ALL_KINDS.find((k) => k.kind === kind)!;
    const [languages, setLanguages] = useState<string[]>([startLang]);
    const [settings, setSettings] = useState<EmailSettings | null>(null);
    const [lang, setLang] = useState(startLang);
    const [texts, setTexts] = useState<Texts | null>(null);
    const [view, setView] = useState({ free: false, last: false });
    const [mail, setMail] = useState<{ subject: string; html: string } | null>(null);
    const [problem, setProblem] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);
    const [to, setTo] = useState("");
    const [testing, setTesting] = useState(false);

    useEffect(() => {
        emailsApi
            .overview()
            .then((o) => {
                setLanguages(o.languages);
                setSettings(o.settings);
            })
            .catch((e) => toast.error(apiError(e, "Couldn't load the settings")));
    }, []);

    useEffect(() => {
        let current = true;
        const read = (k: TemplateKind, l: string) =>
            emailsApi.template(k, l).then((t): Text => ({ original: t.original, saved: t.fields, draft: t.fields }));
        Promise.all([read(kind, lang), read("common", lang), read(kind, "all"), read("design", "all")])
            .then(([own, common, layout, design]) => current && setTexts({ own, common, layout, design }))
            .catch((e) => toast.error(apiError(e, "Couldn't load this email")));
        return () => {
            current = false;
        };
    }, [kind, lang]);

    // The preview is made by the server, so it is exactly what gets sent.
    useEffect(() => {
        if (!texts) return;
        let current = true;
        const timer = setTimeout(() => {
            emailsApi
                .preview({ ...sampleOf(kind, lang, texts), free: view.free, last: view.last })
                .then((m) => {
                    if (!current) return;
                    setMail(m);
                    setProblem(null);
                })
                .catch((e) => current && setProblem(apiError(e, "Couldn't make the preview")));
        }, 350);
        return () => {
            current = false;
            clearTimeout(timer);
        };
    }, [kind, lang, texts, view.free, view.last]);

    const changed = (part: Part) => !!texts && !same(texts[part].draft, texts[part].saved);
    const dirty = PARTS.some(changed);

    useEffect(() => {
        if (!dirty) return;
        const warn = (e: BeforeUnloadEvent) => e.preventDefault();
        window.addEventListener("beforeunload", warn);
        return () => window.removeEventListener("beforeunload", warn);
    }, [dirty]);

    const edit = (part: Part, change: Fields) =>
        setTexts((t) => (t ? { ...t, [part]: { ...t[part], draft: { ...t[part].draft, ...change } } } : t));

    const changeLanguage = (next: string) => {
        if (dirty && !window.confirm("You have unsaved changes. Leave without saving them?")) return;
        setTexts(null);
        setMail(null);
        setLang(next);
    };

    const save = async () => {
        if (!texts) return;
        setSaving(true);
        try {
            const places: Record<Part, [TemplateKind, string]> = { own: [kind, lang], common: ["common", lang], layout: [kind, "all"], design: ["design", "all"] };
            for (const part of PARTS.filter(changed)) {
                const saved = await emailsApi.saveTemplate(...places[part], texts[part].draft);
                setTexts((t) => (t ? { ...t, [part]: { ...t[part], saved, draft: saved } } : t));
            }
            toast.success("Saved. The next emails look like this.");
        } catch (e) {
            toast.error(apiError(e, "Couldn't save"));
        } finally {
            setSaving(false);
        }
    };

    const test = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!texts) return;
        setTesting(true);
        try {
            await emailsApi.test({ ...sampleOf(kind, lang, texts), free: view.free, last: view.last, to: to.trim() });
            toast.success(`Test email sent to ${to.trim()}`);
        } catch (err) {
            toast.error(apiError(err, "Couldn't send the test email"));
        } finally {
            setTesting(false);
        }
    };

    const fields = (part: Part, list: typeof OWN) =>
        list.map((f) => {
            const id = `${part}-${f.key}`;
            const common = {
                id,
                dir: lang === "ar" ? "rtl" : "ltr",
                value: texts?.[part].draft[f.key] ?? "",
                disabled: !texts,
                onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => edit(part, { [f.key]: e.target.value }),
            };
            return (
                <div key={f.key}>
                    <label htmlFor={id} className="et-label">{f.label}</label>
                    {"long" in f && f.long ? <textarea rows={f.key === "body" ? 9 : 3} className="et-textarea" {...common} /> : <input className="et-input" {...common} />}
                </div>
            );
        });

    const reset = (part: Part) =>
        texts && !same(texts[part].draft, texts[part].original) ? (
            <button type="button" className="et-btn et-btn-secondary et-btn-sm" onClick={() => edit(part, texts[part].original)}>
                Use original
            </button>
        ) : null;

    return (
        <DashboardLayout>
            <div className="et-page">
                <PageHeader
                    back={
                        <Link href="/emails" className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#6C6580] hover:text-[#552F92]">
                            <ArrowLeft className="h-3.5 w-3.5" /> Emails
                        </Link>
                    }
                    title={info.name}
                    description={settings ? info.when(settings) : "\u00A0"}
                    actions={
                        <>
                            <select aria-label="Language" className="et-select w-auto" value={lang} onChange={(e) => changeLanguage(e.target.value)}>
                                {languages.map((l) => (
                                    <option key={l} value={l}>{languageName(l)}</option>
                                ))}
                            </select>
                            <button type="button" className="et-btn et-btn-primary" disabled={!dirty || saving} onClick={save}>
                                {saving ? "Saving…" : "Save"}
                            </button>
                        </>
                    }
                />
                <div className="grid items-start gap-5 min-[1400px]:grid-cols-[minmax(0,1fr)_778px]">
                    <div className="order-2 space-y-5 min-[1400px]:order-1">
                        <Panel title="This email" description="Write {title} where the story's title should go. An empty line starts a new paragraph." actions={reset("own")}>
                            <div className="space-y-4">{fields("own", OWN)}</div>
                        </Panel>
                        <Panel title="Picture and button" description="For this email, in every language." actions={reset("layout")}>
                            <div className="space-y-4">
                                <ColourField id="layout-scene" label="Colour behind the picture" value={texts?.layout.draft.scene} onChange={(scene) => edit("layout", { scene })} />
                                <ImageField label="Your own picture" help="Replaces the whole picture at the top. A wide one, 1040 by 600 pixels, works best." value={texts?.layout.draft.image} onChange={(image) => edit("layout", { image })} />
                                <div>
                                    <label htmlFor="layout-link" className="et-label">Button opens</label>
                                    <input id="layout-link" type="url" className="et-input" placeholder="The story in this email" disabled={!texts} value={texts?.layout.draft.link ?? ""} onChange={(e) => edit("layout", { link: e.target.value })} />
                                    <p className="et-help mt-1">Leave empty to open the story in the app.</p>
                                </div>
                                {kind !== "unfinished" ? (
                                    <div className="flex items-center justify-between gap-4">
                                        <span id="layout-more" className="et-label mb-0">Show two more stories below</span>
                                        <button type="button" role="switch" aria-labelledby="layout-more" aria-checked={texts?.layout.draft.more === "1"} disabled={!texts} className="et-switch" onClick={() => edit("layout", { more: texts?.layout.draft.more === "1" ? "0" : "1" })} />
                                    </div>
                                ) : null}
                            </div>
                        </Panel>
                        <Panel title="Colours and logo" description="Shared by all parent emails, in every language." actions={reset("design")}>
                            <div className="space-y-4">
                                <div className="grid gap-4 sm:grid-cols-2">
                                    {COLOURS.map((c) => (
                                        <ColourField key={c.key} id={`design-${c.key}`} label={c.label} value={texts?.design.draft[c.key]} onChange={(colour) => edit("design", { [c.key]: colour })} />
                                    ))}
                                </div>
                                <ImageField label="Logo" help="Shown 36 pixels high." required value={texts?.design.draft.logo} onChange={(logo) => edit("design", { logo })} />
                            </div>
                        </Panel>
                        <Panel title="Texts all emails share" description={`A change here shows in every parent email in ${languageName(lang)}.`} actions={reset("common")}>
                            <div className="space-y-4">{fields("common", SHARED)}</div>
                        </Panel>
                        <Panel title="Send a test" description="Sends what you see in the preview, also before saving.">
                            <form onSubmit={test} className="flex flex-wrap gap-2.5">
                                <input type="email" required aria-label="Send the test to" placeholder="name@example.com" className="et-input min-w-[200px] flex-1" value={to} onChange={(e) => setTo(e.target.value)} />
                                <button type="submit" className="et-btn et-btn-secondary" disabled={testing || !mail || !!problem}>
                                    {testing ? "Sending…" : "Send test"}
                                </button>
                            </form>
                        </Panel>
                    </div>
                    <Panel
                        className="order-1 min-[1400px]:sticky min-[1400px]:top-[72px] min-[1400px]:order-2"
                        title="Preview"
                        actions={
                            <div className="flex flex-wrap gap-x-5 gap-y-2 text-[13.5px]">
                                <label className="inline-flex items-center gap-2">
                                    <input type="checkbox" className="h-4 w-4 accent-[#7C4DBE]" checked={view.free} onChange={(e) => setView({ ...view, free: e.target.checked })} /> Free account
                                </label>
                                {COMEBACK.includes(kind) ? (
                                    <label className="inline-flex items-center gap-2">
                                        <input type="checkbox" className="h-4 w-4 accent-[#7C4DBE]" checked={view.last} onChange={(e) => setView({ ...view, last: e.target.checked })} /> Last comeback email
                                    </label>
                                ) : null}
                            </div>
                        }
                    >
                        {problem ? <p role="alert" className="et-error mb-3">{problem}</p> : null}
                        {problem && !mail ? null : <DevicePreviews mail={mail} sender="support@emotales.com" />}
                    </Panel>
                </div>
            </div>
        </DashboardLayout>
    );
}
