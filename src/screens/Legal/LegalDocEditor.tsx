"use client";

import { EditorContent, useEditor, useEditorState, type Editor, type JSONContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { TableKit } from "@tiptap/extension-table";
import {
    Bold,
    Columns3,
    Heading2,
    Heading3,
    Heading4,
    Link2,
    Link2Off,
    List,
    ListOrdered,
    Pilcrow,
    Quote,
    Redo2,
    Rows3,
    Table as TableIcon,
    Tag,
    Trash2,
    Undo2,
} from "lucide-react";
import type { ReactNode } from "react";

export type DocVariant = "legal" | "article";

/** Editor setup per variant: only formats the website can show for that page type. */
export const docExtensions = (variant: DocVariant) =>
    variant === "legal"
        ? [
              StarterKit.configure({
                  heading: { levels: [2, 3] },
                  italic: false,
                  strike: false,
                  underline: false,
                  codeBlock: false,
                  orderedList: false,
                  horizontalRule: false,
                  link: { openOnClick: false, autolink: true, defaultProtocol: "https" },
              }),
              TableKit.configure({ table: { resizable: false } }),
          ]
        : [
              StarterKit.configure({
                  heading: { levels: [2, 3, 4] },
                  italic: false,
                  strike: false,
                  underline: false,
                  code: false,
                  codeBlock: false,
                  horizontalRule: false,
                  link: false,
              }),
          ];

/**
 * A page body as one Word-style document. Legal pages: legalDocConvert.ts;
 * articles: Articles/articleDocConvert.ts turn the result back into sections.
 */
export default function LegalDocEditor({
    initial,
    onChange,
    variant = "legal",
}: {
    initial: JSONContent;
    onChange: (doc: JSONContent) => void;
    variant?: DocVariant;
}) {
    const editor = useEditor({
        immediatelyRender: false,
        extensions: docExtensions(variant),
        content: initial,
        editorProps: { attributes: { class: "legal-doc", "aria-label": "Page text" } },
        onUpdate: ({ editor }) => onChange(editor.getJSON()),
    });

    if (!editor) return <div className="legal-doc min-h-[400px] text-[#A39DB3]">Loading editor…</div>;

    return (
        <div className="overflow-hidden rounded-[14px] border border-[#E7E1F0] bg-white">
            <Toolbar editor={editor} variant={variant} />
            <div className="max-h-[70vh] overflow-y-auto px-6 py-5">
                <EditorContent editor={editor} />
            </div>
            <style>{STYLES}</style>
        </div>
    );
}

function Toolbar({ editor, variant }: { editor: Editor; variant: DocVariant }) {
    const s = useEditorState({
        editor,
        selector: ({ editor: e }) => ({
            h2: e.isActive("heading", { level: 2 }),
            h3: e.isActive("heading", { level: 3 }),
            h4: e.isActive("heading", { level: 4 }),
            steps: e.isActive("orderedList"),
            para: e.isActive("paragraph") && !e.isActive("blockquote"),
            bold: e.isActive("bold"),
            list: e.isActive("bulletList"),
            quote: e.isActive("blockquote"),
            tag: e.isActive("code"),
            link: e.isActive("link"),
            table: e.isActive("table"),
            undo: e.can().undo(),
            redo: e.can().redo(),
        }),
    });
    const c = () => editor.chain().focus();

    const setLink = () => {
        const previous = editor.getAttributes("link").href as string | undefined;
        const href = window.prompt("Link address (https://…, mailto:… or a site page like /contact)", previous ?? "https://");
        if (href === null) return;
        if (!href.trim()) {
            c().extendMarkRange("link").unsetLink().run();
            return;
        }
        c().extendMarkRange("link").setLink({ href: href.trim() }).run();
    };

    return (
        <div className="sticky top-0 z-10 flex flex-wrap items-center gap-1 border-b border-[#EFEBF4] bg-[#FAF8FC] px-2 py-1.5">
            <Btn label="Section heading (starts a new section)" active={s.h2} onClick={() => c().toggleHeading({ level: 2 }).run()}>
                <Heading2 className="h-4 w-4" /> Section
            </Btn>
            <Btn label="Small heading" active={s.h3} onClick={() => c().toggleHeading({ level: 3 }).run()}>
                <Heading3 className="h-4 w-4" />
            </Btn>
            <Btn label="Normal text" active={s.para} onClick={() => c().setParagraph().run()}>
                <Pilcrow className="h-4 w-4" />
            </Btn>
            <Sep />
            <Btn label="Bold (in a bullet: the bold start)" active={s.bold} onClick={() => c().toggleBold().run()}>
                <Bold className="h-4 w-4" />
            </Btn>
            <Btn label="Bullet list" active={s.list} onClick={() => c().toggleBulletList().run()}>
                <List className="h-4 w-4" />
            </Btn>
            {variant === "article" ? (
                <>
                    <Btn label="Numbered steps (each step starts with a bold title)" active={s.steps} onClick={() => c().toggleOrderedList().run()}>
                        <ListOrdered className="h-4 w-4" /> Steps
                    </Btn>
                    <Btn label="Quote" active={s.quote} onClick={() => c().toggleBlockquote().run()}>
                        <Quote className="h-4 w-4" /> Quote
                    </Btn>
                    <Btn label="FAQ question (the paragraph under it is the answer)" active={s.h4} onClick={() => c().toggleHeading({ level: 4 }).run()}>
                        <Heading4 className="h-4 w-4" /> FAQ
                    </Btn>
                </>
            ) : (
                <>
                    <Btn label="Note box (first line bold = its title)" active={s.quote} onClick={() => c().toggleBlockquote().run()}>
                        <Quote className="h-4 w-4" /> Note
                    </Btn>
                    <Btn label="Tag (a line made only of tags shows as tag chips)" active={s.tag} onClick={() => c().toggleCode().run()}>
                        <Tag className="h-4 w-4" /> Tag
                    </Btn>
                </>
            )}
            <Sep />
            {variant === "legal" ? (
            <>
            <Btn label="Add or change link" active={s.link} onClick={setLink}>
                <Link2 className="h-4 w-4" />
            </Btn>
            {s.link ? (
                <Btn label="Remove link" onClick={() => c().extendMarkRange("link").unsetLink().run()}>
                    <Link2Off className="h-4 w-4" />
                </Btn>
            ) : null}
            <Sep />
            {s.table ? (
                <>
                    <Btn label="Add row below" onClick={() => c().addRowAfter().run()}>
                        <Rows3 className="h-4 w-4" /> +Row
                    </Btn>
                    <Btn label="Add column right" onClick={() => c().addColumnAfter().run()}>
                        <Columns3 className="h-4 w-4" /> +Col
                    </Btn>
                    <Btn label="Delete this row" onClick={() => c().deleteRow().run()}>
                        −Row
                    </Btn>
                    <Btn label="Delete this column" onClick={() => c().deleteColumn().run()}>
                        −Col
                    </Btn>
                    <Btn label="Delete table" onClick={() => c().deleteTable().run()}>
                        <Trash2 className="h-4 w-4" />
                    </Btn>
                </>
            ) : (
                <Btn label="Insert table" onClick={() => c().insertTable({ rows: 3, cols: 2, withHeaderRow: true }).run()}>
                    <TableIcon className="h-4 w-4" /> Table
                </Btn>
            )}
            </>
            ) : null}
            <span className="flex-1" />
            <Btn label="Undo" disabled={!s.undo} onClick={() => c().undo().run()}>
                <Undo2 className="h-4 w-4" />
            </Btn>
            <Btn label="Redo" disabled={!s.redo} onClick={() => c().redo().run()}>
                <Redo2 className="h-4 w-4" />
            </Btn>
        </div>
    );
}

function Btn({ label, active, disabled, onClick, children }: { label: string; active?: boolean; disabled?: boolean; onClick: () => void; children: ReactNode }) {
    return (
        <button
            type="button"
            title={label}
            aria-label={label}
            aria-pressed={active}
            disabled={disabled}
            onMouseDown={(e) => e.preventDefault()}
            onClick={onClick}
            className={`inline-flex h-8 items-center gap-1 rounded-lg px-2 text-[13px] font-medium transition-colors disabled:opacity-40 ${
                active ? "bg-[#E7DCF7] text-[#552F92]" : "text-[#4A4458] hover:bg-[#F1ECFA] hover:text-[#552F92]"
            }`}
        >
            {children}
        </button>
    );
}

const Sep = () => <span aria-hidden="true" className="mx-1 h-5 w-px bg-[#E7E1F0]" />;

/* Looks close to the website page so editors see roughly what visitors see. */
const STYLES = `
.legal-doc { outline: none; min-height: 400px; color: #334155; font-size: 15px; line-height: 1.75; counter-reset: legal-section; }
.legal-doc > * + * { margin-top: 12px; }
.legal-doc h2 { counter-increment: legal-section; margin-top: 30px; font-size: 21px; line-height: 1.3; font-weight: 700; color: #140F3A; }
.legal-doc h2::before { content: counter(legal-section) ". "; color: #7C4DBE; }
.legal-doc h2:first-child { margin-top: 0; }
.legal-doc h3 { margin-top: 18px; font-size: 16px; font-weight: 700; color: #211547; }
.legal-doc strong { color: #30205F; font-weight: 600; }
.legal-doc a { color: #7C4DBE; font-weight: 600; text-decoration: underline; text-underline-offset: 3px; }
.legal-doc ul { list-style: disc; padding-left: 22px; }
.legal-doc ul li { margin-top: 6px; }
.legal-doc ul li::marker { color: #7C4DBE; }
.legal-doc ol { list-style: decimal; padding-left: 24px; }
.legal-doc ol li { margin-top: 6px; }
.legal-doc ol li::marker { color: #7C4DBE; font-weight: 700; }
.legal-doc h4 { margin-top: 16px; font-size: 15px; font-weight: 700; color: #552F92; }
.legal-doc h4::before { content: "Q: "; color: #A39DB3; }
.legal-doc li p { margin: 0; }
.legal-doc blockquote { border: 1px solid #E4D7F7; background: #F8F4FE; border-radius: 14px; padding: 12px 16px; }
.legal-doc blockquote p + p { margin-top: 4px; }
.legal-doc code { display: inline-block; margin: 2px 2px; border: 1px solid rgba(124,77,190,0.25); background: rgba(124,77,190,0.06); color: #552F92; border-radius: 999px; padding: 1px 10px; font-family: inherit; font-size: 13px; font-weight: 600; }
.legal-doc table { width: 100%; border-collapse: collapse; table-layout: fixed; margin: 6px 0; }
.legal-doc th, .legal-doc td { border: 1px solid #E7E1F0; padding: 8px 10px; vertical-align: top; text-align: left; }
.legal-doc th { background: #F6F1FD; color: #211547; font-weight: 600; }
.legal-doc th p, .legal-doc td p { margin: 0; }
.legal-doc .selectedCell { background: #EFE7FB; }
.legal-doc p.is-editor-empty:first-child::before { content: attr(data-placeholder); color: #A39DB3; float: left; height: 0; pointer-events: none; }
`;
