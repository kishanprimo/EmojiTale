"use client";

import { useEffect, useState } from "react";
import DashboardLayout from "@/layouts/DashboardLayout";
import GenerateStory from "./GenerateStory";
import StudioLink from "./StudioLink";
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
                <div className="et-page">
                    <div className="et-panel flex h-48 items-center justify-center">
                        <p className="text-[15px] text-[#6C6580]">
                            {!loading && !editItem ? "We could not find this story. It may have been deleted." : "Loading story..."}
                        </p>
                    </div>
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
                        <p className="et-well px-4 py-3 text-[14px] text-[#3E3650]">
                            Saved. Next, open the story page to check its languages and make the audio.
                        </p>
                    )}
                    <StudioLink storyId={id} highlight={narrate} />
                </div>
            }
        />
    );

}
