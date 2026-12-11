import { Suspense } from "react";
import PageLoading from "@/components/common/PageLoading";
import AnalyticsHome from "@/screens/Analytics/AnalyticsHome";

export default function Page() {
    return (
        <Suspense fallback={<PageLoading />}>
            <AnalyticsHome />
        </Suspense>
    );
}
