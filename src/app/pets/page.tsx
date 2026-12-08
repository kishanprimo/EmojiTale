import { Suspense } from "react";
import PageLoading from "@/components/common/PageLoading";
import PetsHome from "@/screens/Pets/PetsHome";

export default function Page() {
    return (
        <Suspense fallback={<PageLoading />}>
            <PetsHome />
        </Suspense>
    );
}
