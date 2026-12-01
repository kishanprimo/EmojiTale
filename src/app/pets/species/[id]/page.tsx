"use client";

import { useParams } from "next/navigation";
import SpeciesForm from "@/screens/Pets/SpeciesForm";

export default function Page() {
    const { id } = useParams<{ id: string }>();
    return <SpeciesForm id={Number(id)} />;
}
