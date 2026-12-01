import { Suspense } from "react";
import PetsHome from "@/screens/Pets/PetsHome";

export default function Page() {
    return (
        <Suspense>
            <PetsHome />
        </Suspense>
    );
}
