"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import type { JSONContent } from "@tiptap/react";
import { ArrowLeft, ExternalLink, ImageUp } from "lucide-react";
import DashboardLayout from "@/layouts/DashboardLayout";
import PageLoading from "@/components/common/PageLoading";
import { FormRow, PageHeader, Panel } from "@/components/ui/kit";
import { apiError } from "@/lib/costsApi";
import { WEBSITE_URL } from "@/lib/legalApi";
import { apiProblems, siteContentApi } from "@/lib/siteContentApi";
import { articleApi } from "@/lib/articleApi";
import type { ArticleInput } from "@/types/article";
import LegalDocEditor from "@/screens/Legal/LegalDocEditor";
import { articleToDoc, docToArticle } from "./articleDocConvert";

const slugify = (text: string) =>
    text
        .normalize("NFKD")
        .toLowerCase()
        .replace(/[̀-ͯ]/g, "")
        .replace(/['’]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 120);

type Meta = Omit<ArticleInput, "sections">;

const EMPTY: ArticleInput = {
    slug: "",
    title: "",
    description: "",
    category: "",
    image: "",
    image_width: 1536,
    image_height: 839,
    badge: "",
    read_time: "5 min read",
    author_name: "EmoTales",
    author_role: "Writer at EmoTales",
    introduction: "",
    sections: [{ id: "", title: "First section", blocks: [{ type: "paragraph", text: "Start writing here." }] }],
    is_published: false,
    sort_order: 100,
};

const metaOf = (a: ArticleInput): Meta => {
    const meta: Partial<ArticleInput> = { ...a };
    delete meta.sections;
    return meta as Meta;
};

export default function ArticleEditor({ articleId }: { articleId: number | null }) {
    const router = useRouter();
    const [saved, setSaved] = useState<ArticleInput | null>(articleId ? null : EMPTY);
    const [meta, setMeta] = useState<Meta | null>(articleId ? null : metaOf(EMPTY));
    const [initialDoc, setInitialDoc] = useState<JSONContent | null>(articleId ? null : articleToDoc(EMPTY.sections));
    const [doc, setDoc] = useState<JSONContent | null>(initialDoc);
    const [editorKey, setEditorKey] = useState(0);
    const [slugTouched, setSlugTouched] = useState(!!articleId);
    const [saving, setSaving] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [problems, setProblems] = useState<string[]>([]);
    const fileInput = useRef<HTMLInputElement>(null);

    const load = (a: ArticleInput) => {
        const d = articleToDoc(a.sections);
        setSaved(a);
        setMeta(metaOf(a));
        setInitialDoc(d);
        setDoc(d);
        setEditorKey((k) => k + 1);
        setProblems([]);
    };

    useEffect(() => {
        if (!articleId) return;
        articleApi
            .get(articleId)
            .then((a) => load(a))
            .catch((e) => toast.error(apiError(e, "Couldn't load this article")));
    }, [articleId]);

    const dirty = useMemo(
        () => !!saved && !!meta && (JSON.stringify(meta) !== JSON.stringify(metaOf(saved)) || JSON.stringify(doc) !== JSON.stringify(initialDoc)),
        [saved, meta, doc, initialDoc],
    );

    useEffect(() => {
        if (!dirty) return;
        const warn = (e: BeforeUnloadEvent) => e.preventDefault();
        window.addEventListener("beforeunload", warn);
        return () => window.removeEventListener("beforeunload", warn);
    }, [dirty]);

    if (!saved || !meta || !initialDoc || !doc) {
        return (
            <DashboardLayout>
                <PageLoading />
            </DashboardLayout>
        );
    }

    const set = <K extends keyof Meta>(k: K, v: Meta[K]) => setMeta({ ...meta, [k]: v });

    const upload = async (file: File) => {
        setUploading(true);
        try {
            const url = await siteContentApi.upload(file);
            const size = await new Promise<{ w: number; h: number } | null>((resolve) => {
                const img = new window.Image();
                img.onload = () => resolve({ w: img.naturalWidth, h: img.naturalHeight });
                img.onerror = () => resolve(null);
                img.src = URL.createObjectURL(file);
            });
            setMeta({ ...meta, image: url, ...(size ? { image_width: size.w, image_height: size.h } : {}) });
            toast.success("Cover uploaded");
        } catch (e) {
            toast.error(apiError(e, "Upload failed"));
        } finally {
            setUploading(false);
        }
    };

    const save = async () => {
        const converted = docToArticle(doc, saved.sections);
        const used = new Set<string>();
        const sections = converted.sections.map((s, i) => {
            const base = s.id || slugify(s.title) || `section-${i + 1}`;
            let id = base;
            for (let n = 2; used.has(id); n += 1) id = `${base}-${n}`;
            used.add(id);
            return { ...s, id };
        });
        const input: ArticleInput = { ...meta, slug: meta.slug || slugify(meta.title), sections };
        const found = [...converted.problems];
        if (!input.title.trim()) found.push("Title is empty.");
        if (!input.slug) found.push("Web address is empty.");
        if (!input.description.trim()) found.push("Card text is empty.");
        if (!input.category.trim()) found.push("Category is empty.");
        if (!input.image.trim()) found.push("Upload a cover picture.");
        if (!input.introduction.trim()) found.push("Introduction is empty.");
        setProblems(found);
        if (found.length) {
            toast.error(`Fix ${found.length} problem${found.length === 1 ? "" : "s"} before saving`);
            return;
        }
        setSaving(true);
        try {
            if (articleId) {
                load(await articleApi.update(articleId, input));
                toast.success("Saved. The website shows it within 5 minutes.");
            } else {
                const created = await articleApi.create(input);
                toast.success(input.is_published ? "Article published" : "Draft saved");
                router.replace(`/articles/${created.article_id}`);
            }
        } catch (e) {
            setProblems(apiProblems(e));
            toast.error(apiError(e, "Couldn't save"));
        } finally {
            setSaving(false);
        }
    };

    const preview = meta.image.startsWith("/") ? `${WEBSITE_URL}${meta.image}` : meta.image;

    return (
        <DashboardLayout>
            <div className="et-page">
                <PageHeader
                    back={
                        <Link href="/articles" className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#6C6580] hover:text-[#552F92]">
                            <ArrowLeft className="h-3.5 w-3.5" /> Articles
                        </Link>
                    }
                    title={articleId ? meta.title || "Untitled article" : "New article"}
                    description="Card details first, then the article itself as one document."
                    actions={
                        <>
                            {articleId && saved.is_published ? (
                                <a href={`${WEBSITE_URL}/articles/${saved.slug}`} target="_blank" rel="noreferrer" className="et-btn et-btn-secondary">
                                    <ExternalLink className="h-4 w-4" /> View on website
                                </a>
                            ) : null}
                            {articleId ? (
                                <button type="button" className="et-btn et-btn-secondary" disabled={!dirty || saving} onClick={() => load(saved)}>
                                    Discard changes
                                </button>
                            ) : null}
                            <button type="button" className="et-btn et-btn-primary" disabled={(articleId !== null && !dirty) || saving} onClick={save}>
                                {saving ? "Saving…" : articleId ? (dirty ? "Save" : "Saved") : "Create"}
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
                    </div>
                ) : null}

                <Panel title="Card and page details" className="mb-5">
                    <FormRow label="Published" help="Drafts are hidden on the website.">
                        <label className="flex items-center gap-2 text-[14px] font-medium">
                            <input type="checkbox" className="h-4 w-4 accent-[#7C4DBE]" checked={meta.is_published} onChange={(e) => set("is_published", e.target.checked)} />
                            Show on the website
                        </label>
                    </FormRow>
                    <FormRow label="Title" required>
                        <input
                            className="et-input"
                            value={meta.title}
                            onChange={(e) => setMeta({ ...meta, title: e.target.value, ...(slugTouched ? {} : { slug: slugify(e.target.value) }) })}
                        />
                    </FormRow>
                    <FormRow label="Web address" help="emotales.com/articles/… — lowercase words with dashes. Changing it breaks old links." required>
                        <input
                            className="et-input"
                            value={meta.slug}
                            onChange={(e) => {
                                setSlugTouched(true);
                                set("slug", e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"));
                            }}
                        />
                    </FormRow>
                    <FormRow label="Card text" help="The short teaser on the article card." required>
                        <textarea className="et-textarea min-h-[70px]" value={meta.description} onChange={(e) => set("description", e.target.value)} />
                    </FormRow>
                    <FormRow label="Category" required>
                        <input className="et-input" value={meta.category} onChange={(e) => set("category", e.target.value)} />
                    </FormRow>
                    <FormRow label="Cover picture" help="Wide picture, shown on the card and at the top of the article." required>
                        <div className="flex flex-wrap items-start gap-3">
                            <div className="flex h-24 w-40 items-center justify-center overflow-hidden rounded-xl border border-[#E7E1F0] bg-[#FAF8FC]">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                {meta.image ? <img src={preview} alt="" className="h-full w-full object-cover" /> : <span className="text-[12px] text-[#A39DB3]">No picture</span>}
                            </div>
                            <div className="space-y-2">
                                <input ref={fileInput} type="file" accept="image/*" hidden onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
                                <button type="button" className="et-btn et-btn-soft et-btn-sm" disabled={uploading} onClick={() => fileInput.current?.click()}>
                                    <ImageUp className="h-3.5 w-3.5" /> {uploading ? "Uploading…" : "Upload picture"}
                                </button>
                                <p className="et-help">
                                    {meta.image_width} × {meta.image_height} px
                                </p>
                            </div>
                        </div>
                    </FormRow>
                    <FormRow label="Read time" required>
                        <input className="et-input max-w-[220px]" value={meta.read_time} onChange={(e) => set("read_time", e.target.value)} />
                    </FormRow>
                    <FormRow label="Author" required>
                        <div className="grid gap-2 md:grid-cols-2">
                            <input className="et-input" placeholder="Name" value={meta.author_name} onChange={(e) => set("author_name", e.target.value)} />
                            <input className="et-input" placeholder="Role" value={meta.author_role} onChange={(e) => set("author_role", e.target.value)} />
                        </div>
                    </FormRow>
                    <FormRow label="Card label" help="Optional small label on the card (e.g. 20 XP).">
                        <input className="et-input max-w-[220px]" value={meta.badge} onChange={(e) => set("badge", e.target.value)} />
                    </FormRow>
                    <FormRow label="Order" help="Lower numbers show first.">
                        <input type="number" className="et-input max-w-[140px]" value={meta.sort_order} onChange={(e) => set("sort_order", Number(e.target.value) || 0)} />
                    </FormRow>
                    <FormRow label="Introduction" help="The opening paragraph under the title." required>
                        <textarea className="et-textarea min-h-[90px]" value={meta.introduction} onChange={(e) => set("introduction", e.target.value)} />
                    </FormRow>
                </Panel>

                <Panel
                    title="Article"
                    description={
                        <>
                            <b>Section</b> headings start numbered sections (and the contents list). <b>Steps</b>: each step starts with a <b>bold</b> title. <b>FAQ</b>: write the
                            question with the FAQ button, the answer as normal text under it.
                        </>
                    }
                >
                    <LegalDocEditor key={editorKey} variant="article" initial={initialDoc} onChange={setDoc} />
                </Panel>
            </div>
        </DashboardLayout>
    );
}
