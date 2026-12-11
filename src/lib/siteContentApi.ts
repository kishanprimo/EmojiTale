import axios from "@/lib/axiosConfiguration";
import type { SiteSection, SiteValue } from "@/types/siteContent";

/** Website CMS (backend: /api/admin/site-content). The website picks up a save within 5 minutes. */

const data = <T,>(p: Promise<{ data: { data: T } }>) => p.then((r) => r.data.data);

export const siteContentApi = {
    list: () => data<{ sections: SiteSection[] }>(axios.get("/admin/site-content")).then((d) => d.sections),
    save: (key: string, content: SiteValue) =>
        data<{ section: { content: SiteValue; updated_at: string; updated_by: number | null } }>(
            axios.put(`/admin/site-content/${encodeURIComponent(key)}`, { content }),
        ).then((d) => d.section),
    reset: (key: string) =>
        data<{ section: { content: SiteValue; updated_at: string; updated_by: number | null } }>(
            axios.post(`/admin/site-content/${encodeURIComponent(key)}/reset`),
        ).then((d) => d.section),
    upload: (file: File) => {
        const form = new FormData();
        form.append("image", file);
        return data<{ url: string }>(axios.post("/admin/site-content/upload", form)).then((d) => d.url);
    },
};

/** Validation problems the backend lists for a rejected save. */
export const apiProblems = (e: unknown): string[] => {
    const errors = (e as { response?: { data?: { data?: { errors?: unknown } } } })?.response?.data?.data?.errors;
    return Array.isArray(errors) ? errors.filter((x): x is string => typeof x === "string") : [];
};
