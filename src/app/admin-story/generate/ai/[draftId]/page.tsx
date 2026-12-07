"use client";

import { useParams } from "next/navigation";
import GenerateFromDraft from "@/screens/AdminStory/GenerateFromDraft";

export default function GenerateFromDraftPage() {
    const params = useParams();
    return <GenerateFromDraft draftId={Number(params.draftId)} />;
}
