import axios from "@/lib/axiosConfiguration";
import type { LegalDocumentContent, LegalDocumentRecord, LegalSlug } from "@/types/legal";

/** Website legal pages (backend: /api/admin/legal). The website picks up a save within 5 minutes. */

const data = <T,>(p: Promise<{ data: { data: T } }>) => p.then((r) => r.data.data);

/** Public site the pages are shown on (for "View on website" links). */
export const WEBSITE_URL = (process.env.NEXT_PUBLIC_WEBSITE_URL || "https://emotales.com").replace(/\/+$/, "");

export const legalApi = {
    list: () => data<{ documents: LegalDocumentRecord[] }>(axios.get("/admin/legal")).then((d) => d.documents),
    get: (slug: LegalSlug) =>
        data<{ document: LegalDocumentRecord }>(axios.get(`/admin/legal/${slug}`)).then((d) => d.document),
    save: (slug: LegalSlug, content: LegalDocumentContent) =>
        data<{ document: LegalDocumentRecord }>(axios.put(`/admin/legal/${slug}`, { content })).then((d) => d.document),
};
