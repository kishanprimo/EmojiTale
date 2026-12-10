"use client";

import { useEffect, useState } from "react";
import DashboardLayout from "@/layouts/DashboardLayout";
import api from "@/lib/axiosConfiguration";
import GenerateStory from "./GenerateStory";
import { AiDraft } from "@/types/AdminStoryTypes/adminStoryAiTypes";

/** The create form, filled in from an AI draft. */
export default function GenerateFromDraft({ draftId }: { draftId: number }) {
    const [draft, setDraft] = useState<AiDraft | null>(null);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        api.get(`/admin-story/ai/drafts/${draftId}`)
            .then((res) => {
                const d: AiDraft = res.data.data.draft;
                if (!d.story) setError("This draft has no story.");
                else if (d.status === "used") setError("This draft is already saved as a library story.");
                else setDraft(d);
            })
            .catch(() => setError("Draft not found."));
    }, [draftId]);

    if (!draft) {
        return (
            <DashboardLayout>
                <div className="et-page">
                    <div className="et-panel flex h-48 items-center justify-center px-6 text-center">
                        <p className={`text-[15px] ${error ? "text-[#C8324A]" : "text-[#6C6580]"}`}>{error ?? "Loading draft..."}</p>
                    </div>
                </div>
            </DashboardLayout>
        );
    }
    return <GenerateStory draft={draft} />;
}
