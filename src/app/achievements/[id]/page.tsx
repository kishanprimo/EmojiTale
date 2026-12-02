"use client";

import { useParams } from "next/navigation";
import AchievementForm from "@/screens/Achievements/AchievementForm";

export default function Page() {
    const { id } = useParams<{ id: string }>();
    return <AchievementForm id={Number(id)} />;
}
