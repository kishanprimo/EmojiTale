import { notFound } from "next/navigation";
import EmailEditor from "@/screens/Emails/EmailEditor";
import { ALL_KINDS } from "@/screens/Emails/emailKinds";

export default async function Page({ params, searchParams }: { params: Promise<{ kind: string }>; searchParams: Promise<{ lang?: string | string[] }> }) {
    const { kind } = await params;
    const known = ALL_KINDS.find((k) => k.kind === kind);
    if (!known) notFound();
    const { lang } = await searchParams;
    return <EmailEditor key={known.kind} kind={known.kind} startLang={typeof lang === "string" && /^[a-z]{2}$/.test(lang) ? lang : "en"} />;
}
