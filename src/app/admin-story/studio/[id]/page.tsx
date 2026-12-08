"use client";

import { useParams } from "next/navigation";
import StoryStudio from "@/screens/AdminStory/StoryStudio";

export default function StoryStudioPage() {
    const params = useParams();
    return <StoryStudio id={Number(params.id)} />;
}
