import { Suspense } from "react";
import PageLoading from "@/components/common/PageLoading";
import SiteContentHome from "@/screens/SiteContent/SiteContentHome";

export default function Page() {
    return (
        <Suspense fallback={<PageLoading />}>
            <SiteContentHome />
        </Suspense>
    );
}
