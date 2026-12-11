"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import type { JSONContent } from "@tiptap/react";
import { ArrowLeft, ExternalLink } from "lucide-react";
import DashboardLayout from "@/layouts/DashboardLayout";
import { FormRow, PageHeader, Panel } from "@/components/ui/kit";
import PageLoading from "@/components/common/PageLoading";
import { apiError } from "@/lib/costsApi";
import { WEBSITE_URL, legalApi } from "@/lib/legalApi";
import { LEGAL_PAGES, type LegalDocumentContent, type LegalSlug } from "@/types/legal";
import { TextListEditor } from "./LegalBlocks";
import LegalDocEditor from "./LegalDocEditor";
import { docToSections, sectionsToDoc } from "./legalDocConvert";

const slugify = (text: string) =>
    text
        .normalize("NFKD")
        .toLowerCase()
        .replace(/[̀-ͯ]/g, "")
        .replace(/['’]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");

type Top = Pick<LegalDocumentContent, "title" | "introduction" | "summaryTitle" | "summaryItems">;

const topOf = (c: LegalDocumentContent): Top => ({
    title: c.title,
    introduction: c.introduction,
    summaryTitle: c.summaryTitle,
    summaryItems: c.summaryItems,
});

/** Same rules as the backend for the parts above the body, plus link checks in the body. */
function checkContent(c: LegalDocumentContent): string[] {
    const out: string[] = [];
    const blank = (s: string) => !s || !s.trim();
    if (blank(c.title)) out.push("Page title is empty.");
    if (blank(c.introduction)) out.push("Introduction is empty.");
    if (blank(c.summaryTitle)) out.push("Summary box title is empty.");
    if (!c.summaryItems.length || c.summaryItems.some(blank)) out.push("Summary box needs at least one point, and no empty points.");
    for (const s of c.sections) {
        for (const b of s.blocks) {
            if (b.type === "paragraph" && b.link && !/^(https?:\/\/|mailto:|\/)/i.test(b.link.href)) {
                out.push(`In “${s.title}”: the link “${b.link.label}” must start with https://, mailto: or /.`);
            }
            if (b.type === "table" && b.headers.some(blank)) out.push(`In “${s.title}”: every table column needs a heading in the first row.`);
        }
    }
    return out;
}

export default function LegalEditor({ slug }: { slug: LegalSlug }) {
    const page = LEGAL_PAGES.find((p) => p.slug === slug)!;
    const [saved, setSaved] = useState<LegalDocumentContent | null>(null);
    const [top, setTop] = useState<Top | null>(null);
    const [initialDoc, setInitialDoc] = useState<JSONContent | null>(null);
    const [doc, setDoc] = useState<JSONContent | null>(null);
    const [editorKey, setEditorKey] = useState(0);
    const [saving, setSaving] = useState(false);
    const [problems, setProblems] = useState<string[]>([]);

    const load = (content: LegalDocumentContent) => {
        const d = sectionsToDoc(content.sections);
        setSaved(content);
        setTop(topOf(content));
        setInitialDoc(d);
        setDoc(d);
        setEditorKey((k) => k + 1);
        setProblems([]);
    };

    useEffect(() => {
        legalApi
            .get(slug)
            .then((d) => load(d.content))
            .catch((e) => toast.error(apiError(e, "Couldn't load this page")));
    }, [slug]);

    const dirty = useMemo(
        () => !!saved && (JSON.stringify(top) !== JSON.stringify(topOf(saved)) || JSON.stringify(doc) !== JSON.stringify(initialDoc)),
        [saved, top, doc, initialDoc],
    );

    useEffect(() => {
        if (!dirty) return;
        const warn = (e: BeforeUnloadEvent) => e.preventDefault();
        window.addEventListener("beforeunload", warn);
        return () => window.removeEventListener("beforeunload", warn);
    }, [dirty]);

    if (!saved || !top || !initialDoc || !doc) {
        return (
            <DashboardLayout>
                <PageLoading />
            </DashboardLayout>
        );
    }

    const save = async () => {
        const converted = docToSections(doc, saved.sections);
        // Section link ids: keep known ones, make new ones from the title, keep them unique.
        const used = new Set<string>();
        const sections = converted.sections.map((s, i) => {
            const base = s.id || slugify(s.title) || `section-${i + 1}`;
            let id = base;
            for (let n = 2; used.has(id); n += 1) id = `${base}-${n}`;
            used.add(id);
            return { ...s, id };
        });
        const content: LegalDocumentContent = { ...top, sections };
        const found = [...converted.problems, ...checkContent(content)];
        setProblems(found);
        if (found.length) {
            toast.error(`Fix ${found.length} problem${found.length === 1 ? "" : "s"} before saving`);
            return;
        }
        setSaving(true);
        try {
            const result = await legalApi.save(slug, content);
            load(result.content);
            toast.success("Saved. The website shows it within 5 minutes.");
        } catch (e) {
            toast.error(apiError(e, "Couldn't save"));
        } finally {
            setSaving(false);
        }
    };

    return (
        <DashboardLayout>
            <div className="et-page">
                <PageHeader
                    back={
                        <Link href="/legal-pages" className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#6C6580] hover:text-[#552F92]">
                            <ArrowLeft className="h-3.5 w-3.5" /> Legal pages
                        </Link>
                    }
                    title={page.name}
                    description="Edit it like a document. The website shows your changes within 5 minutes of saving; the app and the stores link to this page."
                    actions={
                        <>
                            <a href={`${WEBSITE_URL}/${slug}`} target="_blank" rel="noreferrer" className="et-btn et-btn-secondary">
                                <ExternalLink className="h-4 w-4" /> View on website
                            </a>
                            <button type="button" className="et-btn et-btn-secondary" disabled={!dirty || saving} onClick={() => load(saved)}>
                                Discard changes
                            </button>
                            <button type="button" className="et-btn et-btn-primary" disabled={!dirty || saving} onClick={save}>
                                {saving ? "Saving…" : dirty ? "Save" : "Saved"}
                            </button>
                        </>
                    }
                />

                {problems.length ? (
                    <div role="alert" className="et-panel mb-5 border-[#F1C9D0] bg-[#FDF1F3] p-4 text-[14px] text-[#8E1F33]">
                        <p className="font-semibold">Not saved yet. Please fix:</p>
                        <ul className="mt-2 list-disc space-y-1 pl-5">
                            {problems.slice(0, 12).map((p, i) => (
                                <li key={i}>{p}</li>
                            ))}
                        </ul>
                        {problems.length > 12 ? <p className="mt-1">…and {problems.length - 12} more.</p> : null}
                    </div>
                ) : null}

                <Panel title="Top of the page" className="mb-5">
                    <FormRow label="Page title" required>
                        <input className="et-input" value={top.title} onChange={(e) => setTop({ ...top, title: e.target.value })} />
                    </FormRow>
                    <FormRow label="Introduction" help="The short line under the title." required>
                        <textarea className="et-textarea min-h-[80px]" value={top.introduction} onChange={(e) => setTop({ ...top, introduction: e.target.value })} />
                    </FormRow>
                    <FormRow label="Summary box title" required>
                        <input className="et-input" value={top.summaryTitle} onChange={(e) => setTop({ ...top, summaryTitle: e.target.value })} />
                    </FormRow>
                    <FormRow label="Summary points" help="The quick summary shown before the sections." required>
                        <TextListEditor items={top.summaryItems} onChange={(summaryItems) => setTop({ ...top, summaryItems })} addLabel="Add point" />
                    </FormRow>
                </Panel>

                <Panel
                    title="Page text"
                    description={
                        <>
                            The whole page in one place. Each <b>Section</b> heading starts a numbered section on the website. In a bullet, a <b>bold</b> start shows
                            bold; a <b>Note</b> box needs a bold first line as its title; a line made only of <b>Tags</b> shows as tag chips.
                        </>
                    }
                >
                    <LegalDocEditor key={editorKey} initial={initialDoc} onChange={setDoc} />
                </Panel>
            </div>
        </DashboardLayout>
    );
}
