import { Suspense } from "react";
import PageLoading from "@/components/common/PageLoading";
import CostsHome from "@/screens/Costs/CostsHome";

export default function Page() {
    return (
        <Suspense fallback={<PageLoading />}>
            <CostsHome />
        </Suspense>
    );
}
