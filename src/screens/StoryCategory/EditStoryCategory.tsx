"use client";

import DashboardLayout from "@/layouts/DashboardLayout";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { getStoryCategories } from "@/store/slices/StoryCategorySlices/storyCategoryThunk";
import { useEffect } from "react";
import StoryCategoryFormUpdate from "./StoryCategoryFormUpdate";
import { PageHeader } from "@/components/ui/kit";

interface Props {
    id: number;
}

export default function EditStoryCategory({ id }: Props) {
    const dispatch = useAppDispatch();
    const { categories } = useAppSelector((state) => state.storyCategory);

    useEffect(() => {
        dispatch(getStoryCategories({ page: 1, limit: 100 }));
    }, [dispatch]);

    const editItem = categories.find((c) => c.storycategory_id === id);

    return (
        <DashboardLayout>
            <div className="et-page">
                <PageHeader title="Edit story category" description="Change the name, picture or any translation." />
                {editItem ? (
                    <StoryCategoryFormUpdate editItem={editItem} />
                ) : (
                    <div className="et-panel flex h-40 max-w-3xl items-center justify-center">
                        <p className="text-sm text-[#6C6580]">Loading category...</p>
                    </div>
                )}
            </div>
        </DashboardLayout>
    );
}
