"use client";

import Link from "next/link";
import { AudioLines, ChevronRight } from "lucide-react";

/** Entry to the story page: languages (written natively) and audio (free voice / ElevenLabs). */
export default function StudioLink({ storyId, highlight = false }: { storyId: number; highlight?: boolean }) {
    return (
        <Link
            href={`/admin-story/studio/${storyId}`}
            className={`group flex items-center gap-4 rounded-[16px] border p-4 transition-colors hover:border-[#C9BFDB] hover:bg-[#F6F2FC] ${
                highlight ? "border-[#6A3DB0] bg-[#F6F2FC] ring-4 ring-[#EDE5F8]" : "border-[#EFEBF4] bg-[#FAF8FC]"
            }`}
        >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-white text-[#6A3DB0] ring-1 ring-[#E8E4EF]">
                <AudioLines size={18} />
            </span>
            <div className="mr-auto min-w-0">
                <p className="font-[family-name:var(--font-display)] text-[14.5px] font-semibold text-[#221A30]">Open the story studio</p>
                <p className="mt-0.5 text-[13px] leading-snug text-[#6C6580]">Read every language with its score, fix any line, and choose the free voice or ElevenLabs.</p>
            </div>
            <ChevronRight size={18} className="shrink-0 text-[#A6A0B5] transition-transform group-hover:translate-x-0.5" />
        </Link>
    );
}
