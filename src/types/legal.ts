/**
 * Website legal pages (backend: /api/admin/legal). Same shape the website
 * renders (Emotales_Web src/app/legal-pages/content.ts) and the backend
 * validates (src/validation/legal.validation.ts). Plain text, never HTML.
 */

export type LegalSlug = "privacy-policy" | "terms-of-service";

export interface LegalListItem {
    label: string;
    text: string;
}

export interface LegalInlineLink {
    label: string;
    href: string;
}

export type LegalBlock =
    | { type: "paragraph"; text: string; link?: LegalInlineLink }
    | { type: "list"; items: (string | LegalListItem)[] }
    | { type: "subheading"; text: string }
    | { type: "table"; headers: string[]; rows: string[][] }
    | { type: "callout"; title: string; text: string }
    | { type: "badges"; items: string[] };

export type LegalBlockType = LegalBlock["type"];

export interface LegalSection {
    id: string;
    title: string;
    blocks: LegalBlock[];
}

export interface LegalDocumentContent {
    title: string;
    introduction: string;
    summaryTitle: string;
    summaryItems: string[];
    sections: LegalSection[];
}

export interface LegalDocumentRecord {
    slug: LegalSlug;
    content: LegalDocumentContent;
    updated_at: string;
    updated_by: number | null;
}

export const LEGAL_PAGES: { slug: LegalSlug; name: string; blurb: string }[] = [
    {
        slug: "privacy-policy",
        name: "Privacy Policy",
        blurb: "What the app collects and how parents stay in control. Linked from the app, the stores and the website footer.",
    },
    {
        slug: "terms-of-service",
        name: "Terms of Service",
        blurb: "The rules for using EmoTales. Linked from sign-up, the app and the website footer.",
    },
];

export const BLOCK_LABELS: Record<LegalBlockType, string> = {
    paragraph: "Paragraph",
    subheading: "Small heading",
    list: "Bullet list",
    table: "Table",
    callout: "Highlighted note",
    badges: "Tags",
};
