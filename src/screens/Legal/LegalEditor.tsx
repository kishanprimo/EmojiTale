"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import { ArrowLeft, ChevronDown, ExternalLink, Plus } from "lucide-react";
import DashboardLayout from "@/layouts/DashboardLayout";
import { FormRow, PageHeader, Panel } from "@/components/ui/kit";
import PageLoading from "@/components/common/PageLoading";
import { apiError } from "@/lib/costsApi";
import { WEBSITE_URL, legalApi } from "@/lib/legalApi";
import {
    BLOCK_LABELS,
    LEGAL_PAGES,
    type LegalBlock,
    type LegalDocumentContent,
    type LegalSection,
    type LegalSlug,
} from "@/types/legal";
import { AddBlockMenu, BlockFields, MoveButtons, TextListEditor, emptyBlock, move, removeAt, replaceAt } from "./LegalBlocks";

const slugify = (text: string) =>
    text
        .normalize("NFKD")
        .toLowerCase()
        .replace(/[̀-ͯ]/g, "")
        .replace(/['’]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");

/** Gives every section a link id (from its title) and makes ids unique. */
function withSectionIds(content: LegalDocumentContent): LegalDocumentContent {
    const used = new Set<string>();
    return {
        ...content,
        sections: content.sections.map((s, i) => {
            let id = s.id.trim() || slugify(s.title) || `section-${i + 1}`;
            const base = id;
            for (let n = 2; used.has(id); n += 1) id = `${base}-${n}`;
            used.add(id);
            return { ...s, id };
        }),
    };
}

const blank = (s: string) => !s || !s.trim();

/** Same rules as the backend, but with messages that say where the problem is. */
function findProblems(c: LegalDocumentContent): { message: string; section?: number }[] {
    const out: { message: string; section?: number }[] = [];
    if (blank(c.title)) out.push({ message: "Page title is empty." });
    if (blank(c.introduction)) out.push({ message: "Introduction is empty." });
    if (blank(c.summaryTitle)) out.push({ message: "Summary box title is empty." });
    if (!c.summaryItems.length || c.summaryItems.some(blank)) out.push({ message: "Summary box needs at least one point, and no empty points." });
    if (!c.sections.length) out.push({ message: "The page needs at least one section." });
    c.sections.forEach((s, si) => {
        const where = `Section ${si + 1}${s.title.trim() ? ` (“${s.title.trim()}”)` : ""}`;
        if (blank(s.title)) out.push({ message: `${where}: title is empty.`, section: si });
        if (!s.blocks.length) out.push({ message: `${where}: add at least one block of text.`, section: si });
        s.blocks.forEach((b, bi) => {
            const at = `${where}, ${BLOCK_LABELS[b.type].toLowerCase()} ${bi + 1}`;
            const bad = (m: string) => out.push({ message: `${at}: ${m}`, section: si });
            switch (b.type) {
                case "paragraph":
                    if (blank(b.text)) bad("text is empty.");
                    if (b.link && (blank(b.link.label) || !/^(https?:\/\/|mailto:|\/)/i.test(b.link.href.trim())))
                        bad("the link needs text and an address starting with https://, mailto: or /.");
                    break;
                case "subheading":
                    if (blank(b.text)) bad("text is empty.");
                    break;
                case "callout":
                    if (blank(b.title) || blank(b.text)) bad("title and text are both needed.");
                    break;
                case "badges":
                    if (!b.items.length || b.items.some(blank)) bad("remove empty tags.");
                    break;
                case "list":
                    if (!b.items.length || b.items.some((it) => blank(typeof it === "string" ? it : it.text))) bad("remove empty points.");
                    break;
                case "table":
                    if (b.headers.some(blank)) bad("every column needs a heading.");
                    break;
            }
        });
    });
    return out;
}

export default function LegalEditor({ slug }: { slug: LegalSlug }) {
    const page = LEGAL_PAGES.find((p) => p.slug === slug)!;
    const [saved, setSaved] = useState<LegalDocumentContent | null>(null);
    const [content, setContent] = useState<LegalDocumentContent | null>(null);
    const [open, setOpen] = useState<Set<number>>(new Set());
    const [saving, setSaving] = useState(false);
    const [problems, setProblems] = useState<{ message: string; section?: number }[]>([]);

    useEffect(() => {
        legalApi
            .get(slug)
            .then((doc) => {
                setSaved(doc.content);
                setContent(doc.content);
            })
            .catch((e) => toast.error(apiError(e, "Couldn't load this page")));
    }, [slug]);

    const dirty = useMemo(() => JSON.stringify(saved) !== JSON.stringify(content), [saved, content]);

    useEffect(() => {
        if (!dirty) return;
        const warn = (e: BeforeUnloadEvent) => e.preventDefault();
        window.addEventListener("beforeunload", warn);
        return () => window.removeEventListener("beforeunload", warn);
    }, [dirty]);

    if (!content) {
        return (
            <DashboardLayout>
                <PageLoading />
            </DashboardLayout>
        );
    }

    const set = (patch: Partial<LegalDocumentContent>) => setContent({ ...content, ...patch });
    const setSection = (i: number, s: LegalSection) => set({ sections: replaceAt(content.sections, i, s) });
    const toggle = (i: number) =>
        setOpen((prev) => {
            const next = new Set(prev);
            if (next.has(i)) next.delete(i);
            else next.add(i);
            return next;
        });

    const save = async () => {
        const prepared = withSectionIds(content);
        const found = findProblems(prepared);
        setProblems(found);
        if (found.length) {
            setOpen((prev) => new Set([...prev, ...found.flatMap((p) => (p.section === undefined ? [] : [p.section]))]));
            toast.error(`Fix ${found.length} problem${found.length === 1 ? "" : "s"} before saving`);
            return;
        }
        setSaving(true);
        try {
            const doc = await legalApi.save(slug, prepared);
            setSaved(doc.content);
            setContent(doc.content);
            toast.success("Saved. The website shows it within 5 minutes.");
        } catch (e) {
            toast.error(apiError(e, "Couldn't save"));
        } finally {
            setSaving(false);
        }
    };

    const addSection = (at: number) => {
        const sections = [...content.sections];
        sections.splice(at, 0, { id: "", title: "", blocks: [emptyBlock("paragraph")] });
        set({ sections });
        setOpen(new Set([at]));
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
                    description="Plain text only. Changes go live on the website within 5 minutes of saving; the app and the stores link to this page."
                    actions={
                        <>
                            <a href={`${WEBSITE_URL}/${slug}`} target="_blank" rel="noreferrer" className="et-btn et-btn-secondary">
                                <ExternalLink className="h-4 w-4" /> View on website
                            </a>
                            <button type="button" className="et-btn et-btn-secondary" disabled={!dirty || saving} onClick={() => { setContent(saved); setProblems([]); }}>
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
                                <li key={i}>{p.message}</li>
                            ))}
                        </ul>
                        {problems.length > 12 ? <p className="mt-1">…and {problems.length - 12} more.</p> : null}
                    </div>
                ) : null}

                <Panel title="Top of the page" className="mb-5">
                    <FormRow label="Page title" required>
                        <input className="et-input" value={content.title} onChange={(e) => set({ title: e.target.value })} />
                    </FormRow>
                    <FormRow label="Introduction" help="The short line under the title." required>
                        <textarea className="et-textarea min-h-[90px]" value={content.introduction} onChange={(e) => set({ introduction: e.target.value })} />
                    </FormRow>
                    <FormRow label="Summary box title" required>
                        <input className="et-input" value={content.summaryTitle} onChange={(e) => set({ summaryTitle: e.target.value })} />
                    </FormRow>
                    <FormRow label="Summary points" help="The quick summary shown before the sections." required>
                        <TextListEditor items={content.summaryItems} onChange={(summaryItems) => set({ summaryItems })} addLabel="Add point" multiline />
                    </FormRow>
                </Panel>

                <Panel
                    title="Sections"
                    description="Each section is a numbered heading in the page and in its contents list. Open one to edit it."
                    actions={
                        <button type="button" className="et-btn et-btn-soft et-btn-sm" onClick={() => setOpen(open.size ? new Set() : new Set(content.sections.map((_, i) => i)))}>
                            {open.size ? "Close all" : "Open all"}
                        </button>
                    }
                >
                    <div className="space-y-3">
                        {content.sections.map((section, si) => {
                            const isOpen = open.has(si);
                            const hasProblem = problems.some((p) => p.section === si);
                            return (
                                <div key={si} className={`rounded-[14px] border ${hasProblem ? "border-[#F1C9D0]" : "border-[#EFEBF4]"} bg-white`}>
                                    <div className="flex items-center gap-2 px-3 py-2.5">
                                        <button type="button" className="flex min-w-0 flex-1 items-center gap-2 text-left" aria-expanded={isOpen} onClick={() => toggle(si)}>
                                            <ChevronDown className={`h-4 w-4 shrink-0 text-[#6C6580] transition-transform ${isOpen ? "" : "-rotate-90"}`} />
                                            <span className="shrink-0 text-[13px] font-semibold text-[#A39DB3]">{si + 1}.</span>
                                            <span className="truncate font-semibold text-[#221A30]">{section.title || <em className="font-normal text-[#A39DB3]">Untitled section</em>}</span>
                                            <span className="shrink-0 text-[12px] text-[#A39DB3]">· {section.blocks.length} block{section.blocks.length === 1 ? "" : "s"}</span>
                                        </button>
                                        <MoveButtons
                                            index={si}
                                            count={content.sections.length}
                                            noun="section"
                                            onMove={(to) => {
                                                set({ sections: move(content.sections, si, to) });
                                                setOpen(new Set([to]));
                                            }}
                                            onRemove={() => {
                                                if (!window.confirm(`Delete section “${section.title || si + 1}”? You can still discard changes before saving.`)) return;
                                                set({ sections: removeAt(content.sections, si) });
                                                setOpen(new Set());
                                            }}
                                        />
                                    </div>
                                    {isOpen ? (
                                        <div className="space-y-4 border-t border-[#F2EFF6] px-4 py-4">
                                            <label className="block">
                                                <span className="et-label">Section title</span>
                                                <input className="et-input" value={section.title} onChange={(e) => setSection(si, { ...section, title: e.target.value })} />
                                            </label>
                                            {section.blocks.map((block: LegalBlock, bi) => (
                                                <div key={bi} className="et-well p-3">
                                                    <div className="mb-2 flex items-center justify-between gap-2">
                                                        <span className="et-chip">{BLOCK_LABELS[block.type]}</span>
                                                        <MoveButtons
                                                            index={bi}
                                                            count={section.blocks.length}
                                                            noun="block"
                                                            onMove={(to) => setSection(si, { ...section, blocks: move(section.blocks, bi, to) })}
                                                            onRemove={() => setSection(si, { ...section, blocks: removeAt(section.blocks, bi) })}
                                                        />
                                                    </div>
                                                    <BlockFields block={block} onChange={(b) => setSection(si, { ...section, blocks: replaceAt(section.blocks, bi, b) })} />
                                                </div>
                                            ))}
                                            <AddBlockMenu onAdd={(type) => setSection(si, { ...section, blocks: [...section.blocks, emptyBlock(type)] })} />
                                        </div>
                                    ) : null}
                                </div>
                            );
                        })}
                        <button type="button" className="et-btn et-btn-soft" onClick={() => addSection(content.sections.length)}>
                            <Plus className="h-4 w-4" /> Add section
                        </button>
                    </div>
                </Panel>
            </div>
        </DashboardLayout>
    );
}
