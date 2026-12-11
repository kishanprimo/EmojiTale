import type { JSONContent } from "@tiptap/react";
import type { LegalBlock, LegalListItem, LegalSection } from "@/types/legal";

/*
  The legal page body is edited as one document (TipTap) and stored as the
  website's sections/blocks. The mapping, both ways:

    Section heading (H2)              ↔ a new section (its title)
    Small heading (H3)                ↔ subheading
    Paragraph                         ↔ paragraph; one link inside it ↔ paragraph.link
    Bullet list, item starting bold   ↔ list item { label: bold part, text: rest }
    Table, first row                  ↔ table headers, other rows ↔ rows
    Note box (quote), bold first line ↔ callout { title, text }
    Paragraph made only of tags       ↔ badges (tags = the "Tag" style)
*/

type Run = { text: string; bold: boolean; tag: boolean; href?: string };

const runsOf = (node: JSONContent | undefined): Run[] =>
    (node?.content ?? []).flatMap((n): Run[] => {
        if (n.type === "hardBreak") return [{ text: " ", bold: false, tag: false }];
        if (n.type !== "text" || !n.text) return [];
        const marks = n.marks ?? [];
        const link = marks.find((m) => m.type === "link");
        return [
            {
                text: n.text,
                bold: marks.some((m) => m.type === "bold"),
                tag: marks.some((m) => m.type === "code"),
                href: link ? String(link.attrs?.href ?? "") : undefined,
            },
        ];
    });

const plain = (runs: Run[]) => runs.map((r) => r.text).join("").replace(/\s+/g, " ").trim();
const textNode = (text: string, marks?: JSONContent["marks"]): JSONContent => ({ type: "text", text, ...(marks ? { marks } : {}) });
const para = (content: JSONContent[]): JSONContent => ({ type: "paragraph", ...(content.length ? { content } : {}) });
const paraText = (text: string): JSONContent => para(text ? [textNode(text)] : []);

/* ---------- website sections → editor document ---------- */

function blockToNodes(block: LegalBlock): JSONContent[] {
    switch (block.type) {
        case "paragraph": {
            const at = block.link ? block.text.indexOf(block.link.label) : -1;
            if (!block.link || at < 0) return [paraText(block.text)];
            const { label, href } = block.link;
            return [
                para([
                    ...(at > 0 ? [textNode(block.text.slice(0, at))] : []),
                    textNode(label, [{ type: "link", attrs: { href } }]),
                    ...(at + label.length < block.text.length ? [textNode(block.text.slice(at + label.length))] : []),
                ]),
            ];
        }
        case "subheading":
            return [{ type: "heading", attrs: { level: 3 }, content: [textNode(block.text)] }];
        case "list":
            return [
                {
                    type: "bulletList",
                    content: block.items.map((item) => ({
                        type: "listItem",
                        content: [
                            typeof item === "string"
                                ? paraText(item)
                                : para([textNode(item.label, [{ type: "bold" }]), textNode(` ${item.text}`)]),
                        ],
                    })),
                },
            ];
        case "table":
            return [
                {
                    type: "table",
                    content: [
                        { type: "tableRow", content: block.headers.map((h) => ({ type: "tableHeader", content: [paraText(h)] })) },
                        ...block.rows.map((row) => ({
                            type: "tableRow",
                            content: block.headers.map((_, c) => ({ type: "tableCell", content: [paraText(row[c] ?? "")] })),
                        })),
                    ],
                },
            ];
        case "callout":
            return [
                {
                    type: "blockquote",
                    content: [para([textNode(block.title, [{ type: "bold" }])]), paraText(block.text)],
                },
            ];
        case "badges":
            return [
                para(
                    block.items.flatMap((item, i) => [
                        ...(i ? [textNode(" ")] : []),
                        textNode(item, [{ type: "code" }]),
                    ]),
                ),
            ];
    }
}

export function sectionsToDoc(sections: LegalSection[]): JSONContent {
    return {
        type: "doc",
        content: sections.flatMap((s) => [
            { type: "heading", attrs: { level: 2 }, content: [textNode(s.title)] },
            ...s.blocks.flatMap(blockToNodes),
        ]),
    };
}

/* ---------- editor document → website sections ---------- */

export interface ConvertResult {
    sections: LegalSection[];
    problems: string[];
}

export function docToSections(doc: JSONContent, previous: LegalSection[]): ConvertResult {
    const sections: LegalSection[] = [];
    const problems: string[] = [];
    const idByTitle = new Map(previous.map((s) => [s.title.trim().toLowerCase(), s.id]));
    let current: LegalSection | null = null;

    const where = () => (current ? `In “${current.title || "untitled section"}”` : "Above the first section heading");
    const add = (block: LegalBlock) => {
        if (!current) {
            problems.push("Text above the first section heading: start the page body with a Section heading.");
            return;
        }
        current.blocks.push(block);
    };

    for (const node of doc.content ?? []) {
        switch (node.type) {
            case "heading": {
                const text = plain(runsOf(node));
                const level = Number(node.attrs?.level ?? 2);
                if (level <= 2) {
                    current = { id: idByTitle.get(text.toLowerCase()) ?? "", title: text, blocks: [] };
                    sections.push(current);
                } else if (text) {
                    add({ type: "subheading", text });
                }
                break;
            }
            case "paragraph": {
                const runs = runsOf(node).filter((r) => r.text.length);
                const text = plain(runs);
                if (!text) break;
                const nonSpace = runs.filter((r) => r.text.trim());
                if (nonSpace.length && nonSpace.every((r) => r.tag)) {
                    add({ type: "badges", items: nonSpace.map((r) => r.text.trim()) });
                    break;
                }
                const linkRuns = runs.filter((r) => r.href);
                const hrefs = new Set(linkRuns.map((r) => r.href));
                if (hrefs.size > 1) {
                    problems.push(`${where()}: a paragraph has more than one link. The website shows one link per paragraph.`);
                }
                if (hrefs.size === 1) {
                    const label = linkRuns.map((r) => r.text).join("").trim();
                    add({ type: "paragraph", text, link: { label, href: linkRuns[0].href!.trim() } });
                } else {
                    add({ type: "paragraph", text });
                }
                break;
            }
            case "bulletList":
            case "orderedList": {
                const items: (string | LegalListItem)[] = [];
                for (const li of node.content ?? []) {
                    const first = (li.content ?? []).find((c) => c.type === "paragraph");
                    const runs = runsOf(first).filter((r) => r.text.length);
                    let i = 0;
                    while (i < runs.length && runs[i].bold) i += 1;
                    const label = plain(runs.slice(0, i));
                    const rest = plain(runs.slice(i));
                    if (!label && !rest) continue;
                    items.push(label && rest ? { label, text: rest } : label || rest);
                    if ((li.content ?? []).some((c) => c.type === "bulletList" || c.type === "orderedList")) {
                        problems.push(`${where()}: a list has a sub-list. The website shows one level of bullets only.`);
                    }
                }
                if (items.length) add({ type: "list", items });
                break;
            }
            case "table": {
                const rows = (node.content ?? []).map((row) => (row.content ?? []).map((cell) => plain((cell.content ?? []).flatMap((p) => runsOf(p)))));
                if (!rows.length) break;
                const [headers, ...body] = rows;
                if (!body.length) {
                    problems.push(`${where()}: a table needs at least one row under its heading row.`);
                    break;
                }
                add({ type: "table", headers, rows: body.map((r) => headers.map((_, c) => r[c] ?? "")) });
                break;
            }
            case "blockquote": {
                const paras = (node.content ?? []).filter((c) => c.type === "paragraph").map((p) => runsOf(p).filter((r) => r.text.length));
                const firstRuns = paras[0] ?? [];
                let i = 0;
                while (i < firstRuns.length && firstRuns[i].bold) i += 1;
                const title = plain(firstRuns.slice(0, i));
                const text = [plain(firstRuns.slice(i)), ...paras.slice(1).map(plain)].filter(Boolean).join(" ");
                if (!title || !text) {
                    problems.push(`${where()}: a note box needs a bold title at the start and some text after it.`);
                    break;
                }
                add({ type: "callout", title, text });
                break;
            }
            case "horizontalRule":
                break;
            default:
                problems.push(`${where()}: “${node.type}” isn't supported on the website. Use the toolbar options only.`);
        }
    }

    sections.forEach((s) => {
        if (!s.title) problems.push("A section heading is empty.");
        else if (!s.blocks.length) problems.push(`“${s.title}” has a heading but no text under it.`);
    });
    if (!sections.length) problems.push("Add at least one section heading with text under it.");
    return { sections, problems };
}
