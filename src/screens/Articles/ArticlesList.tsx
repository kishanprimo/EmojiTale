"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import { ExternalLink, Pencil, Plus, Trash2 } from "lucide-react";
import DashboardLayout from "@/layouts/DashboardLayout";
import { EmptyState, PageHeader, Panel } from "@/components/ui/kit";
import { apiError } from "@/lib/costsApi";
import { WEBSITE_URL } from "@/lib/legalApi";
import { articleApi } from "@/lib/articleApi";
import type { ArticleCard } from "@/types/article";

const formatDate = (iso: string) => new Date(iso).toLocaleDateString(undefined, { dateStyle: "medium" });

export default function ArticlesList() {
    const [articles, setArticles] = useState<ArticleCard[] | null>(null);

    const load = () =>
        articleApi
            .list()
            .then(setArticles)
            .catch((e) => toast.error(apiError(e, "Couldn't load articles")));

    useEffect(() => {
        load();
    }, []);

    const remove = async (a: ArticleCard) => {
        if (!window.confirm(`Delete “${a.title}”? It disappears from the website, and this can't be undone.`)) return;
        try {
            await articleApi.remove(a.article_id);
            toast.success("Article deleted");
            setArticles((prev) => prev?.filter((x) => x.article_id !== a.article_id) ?? prev);
        } catch (e) {
            toast.error(apiError(e, "Couldn't delete"));
        }
    };

    return (
        <DashboardLayout>
            <div className="et-page">
                <PageHeader
                    title="Articles"
                    description="Articles on emotales.com/articles and the home page. Drafts stay hidden until published; the website shows changes within 5 minutes."
                    actions={
                        <Link href="/articles/new" className="et-btn et-btn-primary">
                            <Plus className="h-4 w-4" /> New article
                        </Link>
                    }
                />
                <Panel bodyClassName="">
                    {articles === null ? (
                        <p className="p-6 text-[14px] text-[#A39DB3]">Loading…</p>
                    ) : articles.length === 0 ? (
                        <EmptyState title="No articles yet" body="Write the first one." action={<Link href="/articles/new" className="et-btn et-btn-primary">New article</Link>} />
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="et-table w-full">
                                <thead>
                                    <tr>
                                        <th className="w-16">Order</th>
                                        <th>Article</th>
                                        <th>Category</th>
                                        <th>Status</th>
                                        <th>Updated</th>
                                        <th className="w-40" />
                                    </tr>
                                </thead>
                                <tbody>
                                    {articles.map((a) => (
                                        <tr key={a.article_id}>
                                            <td className="text-[#6C6580]">{a.sort_order}</td>
                                            <td>
                                                <div className="flex items-center gap-3">
                                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                                    <img
                                                        src={a.image.startsWith("/") ? `${WEBSITE_URL}${a.image}` : a.image}
                                                        alt=""
                                                        className="h-10 w-16 shrink-0 rounded-md bg-[#F6F1FD] object-cover"
                                                    />
                                                    <div className="min-w-0">
                                                        <p className="truncate font-semibold text-[#221A30]">{a.title}</p>
                                                        <p className="truncate text-[12px] text-[#A39DB3]">/articles/{a.slug}</p>
                                                    </div>
                                                </div>
                                            </td>
                                            <td>{a.category}</td>
                                            <td>
                                                <span className={`et-chip ${a.is_published ? "!bg-[#E8F6EE] !text-[#1F8A57]" : ""}`}>{a.is_published ? "Published" : "Draft"}</span>
                                            </td>
                                            <td className="whitespace-nowrap text-[#6C6580]">{formatDate(a.updated_at)}</td>
                                            <td>
                                                <div className="flex justify-end gap-1">
                                                    {a.is_published ? (
                                                        <a href={`${WEBSITE_URL}/articles/${a.slug}`} target="_blank" rel="noreferrer" className="et-icon-btn" aria-label={`View ${a.title} on website`}>
                                                            <ExternalLink className="h-4 w-4" />
                                                        </a>
                                                    ) : null}
                                                    <Link href={`/articles/${a.article_id}`} className="et-icon-btn" aria-label={`Edit ${a.title}`}>
                                                        <Pencil className="h-4 w-4" />
                                                    </Link>
                                                    <button type="button" className="et-icon-btn danger" aria-label={`Delete ${a.title}`} onClick={() => remove(a)}>
                                                        <Trash2 className="h-4 w-4" />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </Panel>
            </div>
        </DashboardLayout>
    );
}
