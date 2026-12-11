/**
 * Website CMS (backend: /api/admin/site-content). The field list for each
 * section comes from the backend (src/service/site-content/registry.ts), so the
 * admin form never needs code changes when a field is added there.
 */

interface Base {
    name: string;
    label: string;
    help?: string;
}

export type SiteField =
    | (Base & { type: "text" | "textarea"; required?: boolean; max?: number })
    | (Base & { type: "url"; required?: boolean })
    | (Base & { type: "color" })
    | (Base & { type: "number"; min?: number; max?: number })
    | (Base & { type: "boolean" })
    | (Base & { type: "image"; required?: boolean; widthField?: string; heightField?: string })
    | (Base & { type: "group"; fields: SiteField[] })
    | (Base & { type: "list"; fields?: SiteField[]; of?: "text" | "textarea"; itemLabel: string; min?: number; max?: number });

export type SiteValue = Record<string, unknown>;

export interface SiteSection {
    key: string;
    group: string;
    label: string;
    description: string;
    path: string;
    fields: SiteField[];
    content: SiteValue;
    updated_at: string;
    updated_by: number | null;
}
