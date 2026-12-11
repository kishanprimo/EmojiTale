import { notFound } from "next/navigation";
import LegalEditor from "@/screens/Legal/LegalEditor";
import { LEGAL_PAGES } from "@/types/legal";

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
    const { slug } = await params;
    const page = LEGAL_PAGES.find((p) => p.slug === slug);
    if (!page) notFound();
    return <LegalEditor key={page.slug} slug={page.slug} />;
}
