"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import { ExternalLink, Scale } from "lucide-react";
import DashboardLayout from "@/layouts/DashboardLayout";
import { PageHeader, Panel } from "@/components/ui/kit";
import { apiError } from "@/lib/costsApi";
import { WEBSITE_URL, legalApi } from "@/lib/legalApi";
import { LEGAL_PAGES, type LegalDocumentRecord } from "@/types/legal";

const formatDate = (iso: string) =>
    new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });

export default function LegalPagesList() {
    const [docs, setDocs] = useState<LegalDocumentRecord[] | null>(null);

    useEffect(() => {
        legalApi
            .list()
            .then(setDocs)
            .catch((e) => toast.error(apiError(e, "Couldn't load the legal pages")));
    }, []);

    return (
        <DashboardLayout>
            <div className="et-page">
                <PageHeader
                    title="Legal pages"
                    description="The Privacy Policy and Terms of Service shown on emotales.com. The app and the store listings link to these pages, so a change here reaches everyone within 5 minutes."
                />
                <div className="grid gap-5 md:grid-cols-2">
                    {LEGAL_PAGES.map((page) => {
                        const doc = docs?.find((d) => d.slug === page.slug);
                        return (
                            <Panel
                                key={page.slug}
                                title={
                                    <span className="inline-flex items-center gap-2">
                                        <Scale className="h-4 w-4 text-[#7C4DBE]" aria-hidden="true" />
                                        {page.name}
                                    </span>
                                }
                                description={page.blurb}
                                footer={
                                    <div className="flex flex-wrap items-center justify-between gap-3">
                                        <span className="text-[13px] text-[#6C6580]">
                                            {docs === null
                                                ? "Loading…"
                                                : doc
                                                  ? doc.updated_by
                                                      ? `Last saved ${formatDate(doc.updated_at)}`
                                                      : "Original text, not edited yet"
                                                  : "Not available"}
                                        </span>
                                        <div className="flex gap-2">
                                            <a
                                                href={`${WEBSITE_URL}/${page.slug}`}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="et-btn et-btn-secondary et-btn-sm"
                                            >
                                                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" /> View on website
                                            </a>
                                            <Link href={`/legal-pages/${page.slug}`} className="et-btn et-btn-primary et-btn-sm">
                                                Edit
                                            </Link>
                                        </div>
                                    </div>
                                }
                            >
                                {doc ? (
                                    <p className="text-[14px] text-[#4A4458]">
                                        {doc.content.sections.length} sections ·{" "}
                                        {doc.content.sections.reduce((n, s) => n + s.blocks.length, 0)} blocks of text
                                    </p>
                                ) : (
                                    <p className="text-[14px] text-[#A39DB3]">{docs === null ? "Loading…" : "—"}</p>
                                )}
                            </Panel>
                        );
                    })}
                </div>
            </div>
        </DashboardLayout>
    );
}
