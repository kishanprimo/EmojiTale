"use client";

import { useEffect, useState } from "react";
import DashboardLayout from "@/layouts/DashboardLayout";
import GenerateStory from "./GenerateStory";
import ElevenLabsPanel from "./ElevenLabsPanel";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { getAdminStories } from "@/store/slices/AdminStorySlices/adminStoryThunk";

interface Props {
    id: number;
}

export default function EditAdminStory({ id }: Props) {
    const dispatch = useAppDispatch();
    const { stories, loading } = useAppSelector((state) => state.adminStory);

    // ?narrate=1: just saved from an AI draft, so the audio step is the next thing to do.
    const [narrate, setNarrate] = useState(false);

    useEffect(() => {
        dispatch(getAdminStories({ page: 1, limit: 100 }));
        const first = setTimeout(() => setNarrate(new URLSearchParams(window.location.search).get("narrate") === "1"), 0);
        return () => clearTimeout(first);
    }, [dispatch]);

    const editItem = stories.find((s) => s.adminstory_id === id);

    if (loading || !editItem) {
        return (
            <DashboardLayout>
                <div className="flex items-center justify-center h-40">
                    <p className="text-sm text-[#667085]">
                        {!loading && !editItem ? "Story not found." : "Loading story..."}
                    </p>
                </div>
            </DashboardLayout>
        );
    }

    return (
        <GenerateStory
            editItem={editItem}
            extraSection={
                <div className="mt-6 space-y-3">
                    {narrate && (
                        <p className="text-sm text-[#667085]">
                            Saved. Translations are being made now. Read the story once more, then confirm the audio below.
                        </p>
                    )}
                    <ElevenLabsPanel storyId={id} highlight={narrate} />
                </div>
            }
        />
    );

}
