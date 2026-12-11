import type { JSONContent } from "@tiptap/react";
import type { ArticleBlock, ArticleSection } from "@/types/article";

/*
  Article body, edited as one document (TipTap) and stored as the website's
  sections/blocks. Mapping, both ways:

    Section heading (H2)                 ↔ a new section
    Small heading (H3)                   ↔ subheading
    Paragraph                            ↔ paragraph
    Quote                                ↔ quote
    Bullet list                          ↔ list
    Numbered list, each item bold start  ↔ steps { title: bold part, text: rest }
    FAQ question (H4) + paragraph(s)     ↔ faq item { question, answer }; consecutive ones form one FAQ
*/

type Run = { text: string; bold: boolean };

const runsOf = (node: JSONContent | undefined): Run[] =>
    (node?.content ?? []).flatMap((n): Run[] => {
        if (n.type === "hardBreak") return [{ text: " ", bold: false }];
        if (n.type !== "text" || !n.text) return [];
        return [{ text: n.text, bold: (n.marks ?? []).some((m) => m.type === "bold") }];
    });

const plain = (runs: Run[]) => runs.map((r) => r.text).join("").replace(/\s+/g, " ").trim();
const deepText = (node: JSONContent): string =>
    node.type === "text" ? node.text ?? "" : (node.content ?? []).map(deepText).join(node.type === "paragraph" ? " " : " ");
const textNode = (text: string, bold = false): JSONContent => ({ type: "text", text, ...(bold ? { marks: [{ type: "bold" }] } : {}) });
const paraText = (text: string): JSONContent => ({ type: "paragraph", ...(text ? { content: [textNode(text)] } : {}) });
const heading = (level: number, text: string): JSONContent => ({ type: "heading", attrs: { level }, content: [textNode(text)] });

function blockToNodes(b: ArticleBlock): JSONContent[] {
    switch (b.type) {
        case "paragraph":
            return [paraText(b.text)];
        case "quote":
            return [{ type: "blockquote", content: [paraText(b.text)] }];
        case "subheading":
            return [heading(3, b.text)];
        case "list":
            return [{ type: "bulletList", content: b.items.map((t) => ({ type: "listItem", content: [paraText(t)] })) }];
        case "steps":
            return [
                {
                    type: "orderedList",
                    attrs: { start: 1 },
                    content: b.items.map((s) => ({
                        type: "listItem",
                        content: [{ type: "paragraph", content: [textNode(s.title, true), textNode(` ${s.text}`)] }],
                    })),
                },
            ];
        case "faq":
            return b.items.flatMap((q) => [heading(4, q.question), paraText(q.answer)]);
    }
}

export function articleToDoc(sections: ArticleSection[]): JSONContent {
    return {
        type: "doc",
        content: sections.flatMap((s) => [heading(2, s.title), ...s.blocks.flatMap(blockToNodes)]),
    };
}

export function docToArticle(doc: JSONContent, previous: ArticleSection[]): { sections: ArticleSection[]; problems: string[] } {
    const sections: ArticleSection[] = [];
    const problems: string[] = [];
    const idByTitle = new Map(previous.map((s) => [s.title.trim().toLowerCase(), s.id]));
    let current: ArticleSection | null = null;
    /** The FAQ item waiting for its answer paragraphs. */
    let openQuestion: { question: string; answer: string[] } | null = null;

    const where = () => (current ? `In “${current.title || "untitled section"}”` : "Above the first section heading");
    const add = (block: ArticleBlock) => {
        if (!current) {
            problems.push("Text above the first section heading: start the article body with a Section heading.");
            return;
        }
        current.blocks.push(block);
    };
    const closeQuestion = () => {
        if (!openQuestion) return;
        const answer = openQuestion.answer.join(" ").trim();
        if (!answer) problems.push(`${where()}: the FAQ question “${openQuestion.question}” has no answer under it.`);
        const item = { question: openQuestion.question, answer };
        const last = current?.blocks[current.blocks.length - 1];
        if (last?.type === "faq") last.items.push(item);
        else add({ type: "faq", items: [item] });
        openQuestion = null;
    };

    for (const node of doc.content ?? []) {
        if (node.type === "paragraph" && openQuestion) {
            const t = plain(runsOf(node));
            if (t) openQuestion.answer.push(t);
            continue;
        }
        closeQuestion();
        switch (node.type) {
            case "heading": {
                const text = plain(runsOf(node));
                const level = Number(node.attrs?.level ?? 2);
                if (level <= 2) {
                    current = { id: idByTitle.get(text.toLowerCase()) ?? "", title: text, blocks: [] };
                    sections.push(current);
                } else if (level === 3) {
                    if (text) add({ type: "subheading", text });
                } else if (text) {
                    if (!current) problems.push("Text above the first section heading: start the article body with a Section heading.");
                    else openQuestion = { question: text, answer: [] };
                }
                break;
            }
            case "paragraph": {
                const text = plain(runsOf(node));
                if (text) add({ type: "paragraph", text });
                break;
            }
            case "blockquote": {
                const text = (node.content ?? []).map((p) => plain(runsOf(p))).filter(Boolean).join(" ");
                if (text) add({ type: "quote", text });
                break;
            }
            case "bulletList": {
                const items = (node.content ?? []).map((li) => deepText(li).replace(/\s+/g, " ").trim()).filter(Boolean);
                if (items.length) add({ type: "list", items });
                break;
            }
            case "orderedList": {
                const items = (node.content ?? []).flatMap((li) => {
                    const first = (li.content ?? []).find((c) => c.type === "paragraph");
                    const runs = runsOf(first).filter((r) => r.text.length);
                    let i = 0;
                    while (i < runs.length && runs[i].bold) i += 1;
                    const title = plain(runs.slice(0, i));
                    const text = plain(runs.slice(i));
                    if (!title && !text) return [];
                    if (!title || !text) {
                        problems.push(`${where()}: each numbered step needs a bold title at the start and text after it (“${title || text}”).`);
                        return [];
                    }
                    return [{ title, text }];
                });
                if (items.length) add({ type: "steps", items });
                break;
            }
            default:
                problems.push(`${where()}: “${node.type}” isn't supported in articles. Use the toolbar options only.`);
        }
    }
    closeQuestion();

    sections.forEach((s) => {
        if (!s.title) problems.push("A section heading is empty.");
        else if (!s.blocks.length) problems.push(`“${s.title}” has a heading but no text under it.`);
    });
    if (!sections.length) problems.push("Add at least one section heading with text under it.");
    return { sections, problems };
}
