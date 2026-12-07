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
                <div className="flex items-center justify-center h-40">
                    <p className="text-sm text-[#667085]">{error ?? "Loading draft..."}</p>
                </div>
            </DashboardLayout>
        );
    }
    return <GenerateStory draft={draft} />;
}
