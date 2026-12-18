"use client";

import { Fragment, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronDown, SearchX } from "lucide-react";
import Pagination from "@/components/common/Pagination";
import TableHeader from "@/components/common/TableHeader";
import TableSkeleton from "@/components/common/TableSkeleton";
import { EmptyState } from "@/components/ui/kit";
import { proxiedImage } from "@/lib/imageProxy";
import { getPopularStories, type PopularStory, type StoryType, type StoryVerdict } from "@/lib/popularStoriesApi";
import { useLoad } from "@/screens/Analytics/parts";
import StoryPagesChart from "./StoryPagesChart";

const TYPES: { key: StoryType | ""; label: string }[] = [
    { key: "", label: "All stories" },
    { key: "library", label: "Library" },
    { key: "emoji", label: "Emoji" },
];
const SHOWN_LANGUAGES = 3;

const VERDICTS: Record<StoryVerdict, { label: string; className: string }> = {
    loved: { label: "Loved to the end", className: "!bg-[#E9F7F0] !text-[#166B43]" },
    steady: { label: "Enjoyed in parts", className: "!bg-[#FFF6E5] !text-[#8A5A00]" },
    weak_start: { label: "Needs a stronger start", className: "!bg-[#FDECEF] !text-[#A82339]" },
    early: { label: "Still collecting readers", className: "!text-[#6C6580]" },
};
const PARTS = [
    { key: "finished", label: "to the end", color: "#1F8A57" },
    { key: "partly", label: "part of it", color: "#E3A21A" },
    { key: "left_early", label: "left at the start", color: "#D9536A" },
] as const;

/** Three-part bar: how many read to the end, part of it, or left on the first page. */
const HowFar = ({ story }: { story: PopularStory }) => {
    if (story.people === 0) return <span className="text-[13px] text-[#8A8399]">Nobody yet</span>;
    return (
        <div className="min-w-[260px]">
            <div className="flex h-2 gap-[2px] overflow-hidden rounded-full" aria-hidden>
                {PARTS.filter((p) => story[p.key] > 0).map((p) => (
                    <div key={p.key} style={{ flexGrow: story[p.key], background: p.color }} />
                ))}
            </div>
            <p className="mt-1.5 flex gap-3 whitespace-nowrap text-[12px] tabular-nums text-[#6C6580]">
                {PARTS.map((p) => (
                    <span key={p.key}>
                        <b className="font-semibold text-[#221A30]">{story[p.key]}</b> {p.label}
                    </span>
                ))}
            </p>
        </div>
    );
};

const Picture = ({ story }: { story: PopularStory }) => {
    const pictures = story.type === "library" ? [story.cover_image] : story.emojis.slice(0, 3);
    return (
        <div className="flex h-11 w-[72px] flex-shrink-0 items-center justify-center -space-x-2 overflow-hidden rounded-[8px] bg-[#F1ECFA]">
            {pictures.map((src, i) => {
                const url = proxiedImage(src);
                if (!url) return null;
                return story.type === "library" ? (
                    <Image key={i} src={url} alt="" width={72} height={44} unoptimized className="h-full w-full object-cover" />
                ) : (
                    <Image key={i} src={url} alt="" width={28} height={28} unoptimized className="h-7 w-7 object-contain" />
                );
            })}
        </div>
    );
};

const Languages = ({ story }: { story: PopularStory }) => {
    if (story.languages.length === 0)
        return story.written_in ? (
            <span className="text-[13px] text-[#6C6580]">
                {story.written_in.flag} Written in {story.written_in.name}
            </span>
        ) : (
            <span className="text-[13px] text-[#8A8399]">No data yet</span>
        );
    const rest = story.languages.slice(SHOWN_LANGUAGES);
    return (
        <div className="flex flex-wrap items-center gap-1.5">
            {story.languages.slice(0, SHOWN_LANGUAGES).map((l) => (
                <span key={l.code} className="et-chip whitespace-nowrap tabular-nums" title={`${l.finished} of ${l.people} people read it to the end in ${l.name}`}>
                    {l.flag} {l.name}{" "}
                    <b className="font-semibold">
                        {l.finished} of {l.people}
                    </b>
                </span>
            ))}
            {rest.length > 0 && (
                <span className="text-[12px] text-[#6C6580]" title={rest.map((l) => `${l.name}: ${l.finished} of ${l.people}`).join(", ")}>
                    +{rest.length} more
                </span>
            )}
        </div>
    );
};

/** The stories people really read, library and emoji together, and the languages they finish them in. */
export default function PopularStories() {
    const [type, setType] = useState<StoryType | "">("");
    const [language, setLanguage] = useState("");
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(5);
    const [open, setOpen] = useState<string | null>(null);
    const result = useLoad(`popular-stories|${type}|${language}|${page}|${limit}`, () =>
        getPopularStories({ page, limit, type: type || undefined, language: language || undefined })
    );
    // The choices stay while the next page loads, so the dropdown never empties under the pointer.
    const options = useLoad(`popular-languages|${type}`, () => getPopularStories({ page: 1, limit: 1, type: type || undefined }))?.data.languages ?? [];
    const stories = result?.data.stories ?? [];
    const chosen = options.find((l) => l.code === language);

    return (
        <div className="mt-6">
            <div className="mb-3.5 flex flex-wrap items-end justify-between gap-3">
                <div>
                    <h2 className="et-section-title">Popular stories</h2>
                    <p className="et-section-sub">
                        Ranked by how far people read{language ? ` in ${chosen?.name ?? language}` : ""}, not by how many opened it
                    </p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                    <div className="et-tabs" role="group" aria-label="Story type">
                        {TYPES.map((t) => (
                            <button
                                key={t.key}
                                aria-pressed={type === t.key}
                                data-active={type === t.key}
                                onClick={() => {
                                    setType(t.key);
                                    setLanguage("");
                                    setPage(1);
                                }}
                                className="et-tab whitespace-nowrap"
                            >
                                {t.label}
                            </button>
                        ))}
                    </div>
                    <select
                        value={language}
                        onChange={(e) => {
                            setLanguage(e.target.value);
                            setPage(1);
                        }}
                        aria-label="Language"
                        className="et-select w-auto min-w-[170px]"
                    >
                        <option value="">All languages</option>
                        {options.map((l) => (
                            <option key={l.code} value={l.code}>
                                {l.flag} {l.name} ({l.people} people)
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            <div className="et-panel overflow-hidden">
                <div className="w-full overflow-x-auto">
                    <table className="et-table min-w-[1260px]">
                        <TableHeader
                            showCheckbox={false}
                            columns={[
                                { label: "Story" },
                                { label: "Type" },
                                { label: "Result" },
                                { label: "How far people read" },
                                { label: "Read to the end, by language" },
                                { label: "Likes" },
                                { label: "" },
                            ]}
                        />
                        <tbody>
                            {!result ? (
                                <TableSkeleton rows={limit} />
                            ) : stories.length > 0 ? (
                                stories.map((s, i) => (
                                    <Fragment key={`${s.type}-${s.id}`}>
                                    <tr>
                                        <td>
                                            <div className="flex items-center gap-3">
                                                <span className="et-id w-5 text-right">{(page - 1) * limit + i + 1}</span>
                                                <Picture story={s} />
                                                <div className="min-w-0">
                                                    <Link
                                                        href={s.type === "library" ? `/admin-story/studio/${s.id}` : `/users/view/${s.user_id}`}
                                                        className="font-medium text-[#221A30] hover:underline"
                                                    >
                                                        {s.title}
                                                    </Link>
                                                    {s.author && <p className="text-xs text-[#6C6580]">by {s.author}</p>}
                                                </div>
                                            </div>
                                        </td>
                                        <td>{s.type === "library" ? "Library" : "Emoji"}</td>
                                        <td>
                                            <span className={`et-chip ${VERDICTS[s.verdict].className}`}>{VERDICTS[s.verdict].label}</span>
                                            {s.verdict !== "early" && <p className="mt-1 text-[12px] tabular-nums text-[#6C6580]">{s.score} out of 100</p>}
                                        </td>
                                        <td>
                                            <HowFar story={s} />
                                        </td>
                                        <td>
                                            <Languages story={s} />
                                        </td>
                                        <td className="tabular-nums">{s.likes.toLocaleString()}</td>
                                        <td>
                                            {s.people > 0 && (
                                                <button
                                                    onClick={() => setOpen(open === `${s.type}-${s.id}` ? null : `${s.type}-${s.id}`)}
                                                    aria-expanded={open === `${s.type}-${s.id}`}
                                                    className="inline-flex items-center gap-1 whitespace-nowrap text-[13px] font-medium text-[#6A3DB0] hover:underline"
                                                >
                                                    Pages
                                                    <ChevronDown size={15} className={`transition-transform ${open === `${s.type}-${s.id}` ? "rotate-180" : ""}`} />
                                                </button>
                                            )}
                                        </td>
                                    </tr>
                                    {open === `${s.type}-${s.id}` && (
                                        <tr>
                                            <td colSpan={7} className="!whitespace-normal bg-[#FCFBFE] !px-6 !py-5">
                                                <StoryPagesChart type={s.type} id={s.id} />
                                            </td>
                                        </tr>
                                    )}
                                    </Fragment>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan={7} className="!p-0">
                                        <EmptyState icon={<SearchX size={24} />} title="No stories to rank yet" body="Stories appear here once families start reading them." />
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
            <p className="mt-2 text-[12.5px] text-[#6C6580]">
                Each person counts once per story, by their best read: to the end = 1, part of it = ½, left on the first page = 0. Fewer than 5 readers is too
                early to judge. Counted since December 11, 2026. Likes are hearts and 😍 ratings, and don&apos;t change the rank.
            </p>

            <div className="mt-4">
                <Pagination
                    currentPage={page}
                    totalPages={result?.meta.totalPages ?? page}
                    rowsPerPage={limit}
                    onPageChange={setPage}
                    onRowsPerPageChange={(rows) => {
                        setLimit(rows);
                        setPage(1);
                    }}
                    rowsPerPageOptions={[5, 10, 20, 50]}
                    showRowsPerPage
                    showPageInfo
                />
            </div>
        </div>
    );
}
