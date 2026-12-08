"use client";

import Link from "next/link";
import { AudioLines, ChevronRight } from "lucide-react";

/** Entry to the story page: languages (written natively) and audio (free voice / ElevenLabs). */
export default function StudioLink({ storyId, highlight = false }: { storyId: number; highlight?: boolean }) {
    return (
        <Link
            href={`/admin-story/studio/${storyId}`}
            className={`flex items-center gap-3 rounded-xl border p-4 transition hover:bg-[#F5F8FF] ${
                highlight ? "border-blue-300 bg-[#F8FAFF] ring-2 ring-blue-100" : "border-gray-100 bg-[#F9FAFB]"
            }`}
        >
            <AudioLines size={18} className="text-[#2563EB]" />
            <div className="mr-auto">
                <p className="text-sm font-medium text-[#101828]">Story page: languages & audio</p>
                <p className="text-xs text-[#667085]">See every language (written natively, with its score), fix any line, and choose the free voice or ElevenLabs.</p>
            </div>
            <ChevronRight size={16} className="text-gray-400" />
        </Link>
    );
}
