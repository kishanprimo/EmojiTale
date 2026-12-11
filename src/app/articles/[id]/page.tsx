import ArticleEditor from "@/screens/Articles/ArticleEditor";

/** /articles/new or /articles/<id> */
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const articleId = id === "new" ? null : Number(id);
    return <ArticleEditor key={id} articleId={Number.isInteger(articleId) && (articleId ?? 0) > 0 ? articleId : null} />;
}
