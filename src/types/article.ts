/**
 * Website articles (backend: /api/admin/articles). Body shape = the website's
 * ArticleContentSection[] (Emotales_Web src/app/articles/content.ts) and the
 * backend's articleSchema (src/validation/article.validation.ts). Plain text only.
 */

export type ArticleBlock =
    | { type: "paragraph"; text: string }
    | { type: "quote"; text: string }
    | { type: "subheading"; text: string }
    | { type: "list"; items: string[] }
    | { type: "steps"; items: { title: string; text: string }[] }
    | { type: "faq"; items: { question: string; answer: string }[] };

export interface ArticleSection {
    id: string;
    title: string;
    blocks: ArticleBlock[];
}

export interface ArticleInput {
    slug: string;
    title: string;
    description: string;
    category: string;
    image: string;
    image_width: number;
    image_height: number;
    badge: string;
    read_time: string;
    author_name: string;
    author_role: string;
    introduction: string;
    sections: ArticleSection[];
    is_published: boolean;
    sort_order: number;
}

export interface Article extends ArticleInput {
    article_id: number;
    updated_at: string;
}

export type ArticleCard = Omit<Article, "author_role" | "introduction" | "sections">;
