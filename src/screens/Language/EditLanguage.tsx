"use client";

import DashboardLayout from "@/layouts/DashboardLayout";
import LanguageForm from "./LanguageForm";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { getLanguages } from "@/store/slices/LanguageSlices/languageThunk";
import { useEffect } from "react";
import { PageHeader } from "@/components/ui/kit";

interface Props {
    id: number;
}

export default function EditLanguage({ id }: Props) {
    const dispatch = useAppDispatch();
    const { languages } = useAppSelector((state) => state.language);

    useEffect(() => {
        dispatch(getLanguages({ page: 1, limit: 100 }));
    }, [dispatch]);

    const editItem = languages.find((l) => l.language_id === id);

    return (
        <DashboardLayout>
            <div className="et-page">
                <PageHeader title="Edit language" description="Change which language this entry points to, or whether it is the original." />
                {editItem ? (
                    <LanguageForm editItem={editItem} />
                ) : (
                    <div className="et-panel flex h-40 max-w-3xl items-center justify-center">
                        <p className="text-[14px] text-[#6C6580]">Loading language…</p>
                    </div>
                )}
            </div>
        </DashboardLayout>
    );
}
