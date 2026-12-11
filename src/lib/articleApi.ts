import axios from "@/lib/axiosConfiguration";
import type { Article, ArticleCard, ArticleInput } from "@/types/article";

/** Website articles (backend: /api/admin/articles). The website picks up a save within 5 minutes. */

const data = <T,>(p: Promise<{ data: { data: T } }>) => p.then((r) => r.data.data);

export const articleApi = {
    list: () => data<{ articles: ArticleCard[] }>(axios.get("/admin/articles")).then((d) => d.articles),
    get: (id: number) => data<{ article: Article }>(axios.get(`/admin/articles/${id}`)).then((d) => d.article),
    create: (input: ArticleInput) => data<{ article: Article }>(axios.post("/admin/articles", input)).then((d) => d.article),
    update: (id: number, input: ArticleInput) => data<{ article: Article }>(axios.put(`/admin/articles/${id}`, input)).then((d) => d.article),
    remove: (id: number) => data<null>(axios.delete(`/admin/articles/${id}`)),
};
