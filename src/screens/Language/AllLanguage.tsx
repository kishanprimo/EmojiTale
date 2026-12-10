"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import DashboardLayout from "@/layouts/DashboardLayout";
import TableHeader from "@/components/common/TableHeader";
import Pagination from "@/components/common/Pagination";
import TableSkeleton from "@/components/common/TableSkeleton";
import Action from "@/components/common/Action";
import { SearchX, Plus, Search } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { getLanguages } from "@/store/slices/LanguageSlices/languageThunk";
import { deleteLanguage } from "@/store/slices/LanguageSlices/deleteLanguageThunk";
import { toast } from "react-hot-toast";
import CategoriesDeleteModal from "@/components/common/CategoriesDeleteModal";
import { PageHeader, EmptyState } from "@/components/ui/kit";

export default function AllLanguage() {
    const dispatch = useAppDispatch();
    const router = useRouter();
    const { languages, pagination, loading } = useAppSelector((state) => state.language);

    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(10);
    const [search, setSearch] = useState("");
    const [deleteId, setDeleteId] = useState<number | null>(null);
    const [deleteLoading, setDeleteLoading] = useState(false);

    useEffect(() => {
        const timer = setTimeout(() => {
            dispatch(getLanguages({ page, limit, search: search || undefined }));
        }, 300);
        return () => clearTimeout(timer);
    }, [dispatch, page, limit, search]);

    const handleDeleteConfirm = async () => {
        if (!deleteId) return;
        setDeleteLoading(true);
        try {
            await dispatch(deleteLanguage(deleteId)).unwrap();
            toast.success("Language deleted successfully");
            dispatch(getLanguages({ page, limit, search: search || undefined }));
        } catch (error) {
            toast.error((error as string) || "Failed to delete language");
        } finally {
            setDeleteLoading(false);
            setDeleteId(null);
        }
    };

    return (
        <DashboardLayout>
            <div className="et-page">

                <PageHeader
                    title="Languages"
                    description="The languages stories can be read and translated into in the app."
                    actions={
                        <button
                            onClick={() => router.push("/language/add")}
                            className="et-btn et-btn-primary"
                        >
                            <Plus size={16} /> Add language
                        </button>
                    }
                />

                <div className="mb-4 relative w-full sm:w-80">
                    <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8A8399]" aria-hidden />
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                        placeholder="Search by name or code"
                        aria-label="Search languages"
                        className="et-input pl-10"
                    />
                </div>

                <div className="et-panel overflow-hidden">
                    <div className="w-full overflow-x-auto">
                        <table className="et-table min-w-[800px]">
                            <TableHeader
                                showCheckbox={false}
                                columns={[
                                    { label: "ID" },
                                    { label: "Language" },
                                    { label: "Native name" },
                                    { label: "Code" },
                                    { label: "Original" },
                                    { label: "Actions", className: "text-right" },
                                ]}
                            />
                            <tbody>
                                {loading ? (
                                    <TableSkeleton rows={limit} />
                                ) : languages.length > 0 ? (
                                    languages.map((lang) => (
                                        <tr key={lang.language_id}>
                                            <td>
                                                <span className="et-id">#{lang.language_id}</span>
                                            </td>
                                            <td>
                                                <div className="flex items-center gap-3">
                                                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[#F6F4F9] text-[22px] leading-none" aria-hidden>
                                                        {lang.flag || "—"}
                                                    </span>
                                                    <span className="font-semibold text-[#221A30]">{lang.name}</span>
                                                </div>
                                            </td>
                                            <td className="text-[#544C66]">
                                                {lang.native_label}
                                            </td>
                                            <td>
                                                <code className="rounded-md bg-[#F6F4F9] px-2 py-1 font-mono text-[12.5px] uppercase text-[#544C66]">{lang.code}</code>
                                            </td>
                                            <td>
                                                {lang.is_original ? (
                                                    <span className="et-chip !bg-[#F1ECFA] !text-[#552F92]">
                                                        Original
                                                    </span>
                                                ) : (
                                                    <span className="text-[#A39DB3]">—</span>
                                                )}
                                            </td>
                                            <td>
                                                <div className="flex justify-end">
                                                    <Action
                                                        showView={false}
                                                        showEdit
                                                        showDelete
                                                        onEdit={() => router.push(`/language/edit/${lang.language_id}`)}
                                                        onDelete={() => setDeleteId(lang.language_id)}
                                                    />
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan={6} className="!p-0">
                                            <EmptyState
                                                icon={<SearchX size={24} />}
                                                title="No languages found"
                                                body={search ? `Nothing matches "${search}". Try another name or code.` : "Add a language so families can read stories in it."}
                                            />
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                <div className="mt-4 w-full">
                    <Pagination
                        currentPage={pagination.page}
                        totalPages={pagination.totalPages}
                        rowsPerPage={pagination.limit}
                        onPageChange={(newPage) => setPage(newPage)}
                        onRowsPerPageChange={(rows) => { setLimit(rows); setPage(1); }}
                        rowsPerPageOptions={[5, 10, 20, 50]}
                        showRowsPerPage
                        showPageInfo
                    />
                </div>
            </div>
            {deleteId !== null && (
                <CategoriesDeleteModal
                    onClose={() => setDeleteId(null)}
                    onConfirm={handleDeleteConfirm}
                    loading={deleteLoading}
                    title="Delete this language?"
                />
            )}
        </DashboardLayout>
    );
}
