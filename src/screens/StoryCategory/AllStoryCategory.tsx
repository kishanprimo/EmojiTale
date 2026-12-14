"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import { proxiedImage } from "@/lib/imageProxy";
import { useRouter } from "next/navigation";
import DashboardLayout from "@/layouts/DashboardLayout";
import TableHeader from "@/components/common/TableHeader";
import Pagination from "@/components/common/Pagination";
import TableSkeleton from "@/components/common/TableSkeleton";
import Action from "@/components/common/Action";
import TogglableSwitch from "@/components/common/TogglableSwitch";
import { SearchX, Plus } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { getStoryCategories } from "@/store/slices/StoryCategorySlices/storyCategoryThunk";
import { updateStoryCategory } from "@/store/slices/StoryCategorySlices/updateStoryCategoryThunk";
import { deleteStoryCategory } from "@/store/slices/StoryCategorySlices/deleteStoryCategoryThunk";
import { toggleCategoryStatus } from "@/store/slices/StoryCategorySlices/storyCategorySlice";
import { toast } from "react-hot-toast";
import CategoriesDeleteModal from "@/components/common/CategoriesDeleteModal";
import { EmptyState, PageHeader } from "@/components/ui/kit";

export default function AllStoryCategory() {
    const dispatch = useAppDispatch();
    const router = useRouter();
    const { categories, pagination, loading } = useAppSelector((state) => state.storyCategory);

    const [cacheBust] = useState(() => Date.now());
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(10);
    const [deleteId, setDeleteId] = useState<number | null>(null);
    const [deleteLoading, setDeleteLoading] = useState(false);

    useEffect(() => {
        dispatch(getStoryCategories({ page, limit }));
    }, [dispatch, page, limit]);

    const handleToggle = async (id: number, currentActive: boolean) => {
        dispatch(toggleCategoryStatus(id));
        const formData = new FormData();
        formData.append("is_active", String(!currentActive));
        try {
            await dispatch(updateStoryCategory({ id, formData })).unwrap();
        } catch {
            dispatch(toggleCategoryStatus(id));
            toast.error("Failed to update status");
        }
    };

    const handleDeleteConfirm = async () => {
        if (!deleteId) return;
        setDeleteLoading(true);
        try {
            await dispatch(deleteStoryCategory(deleteId)).unwrap();
            toast.success("Category deleted successfully");
            dispatch(getStoryCategories({ page, limit }));
        } catch {
            toast.error("Failed to delete category");
        } finally {
            setDeleteLoading(false);
            setDeleteId(null);
        }
    };

    return (
        <DashboardLayout>
            <div className="et-page">

                <PageHeader
                    title="Story categories"
                    description="The groups stories are sorted into in the app. Turn one off to hide it from children."
                    actions={
                        <button
                            onClick={() => router.push("/story-category/add")}
                            className="et-btn et-btn-primary"
                        >
                            <Plus size={18} /> Add category
                        </button>
                    }
                />

                <div className="et-panel overflow-hidden">
                    <div className="w-full overflow-x-auto">
                        <table className="et-table min-w-[800px]">
                            <TableHeader
                                showCheckbox={false}
                                columns={[
                                    { label: "ID" },
                                    { label: "Image" },
                                    { label: "Name" },
                                    { label: "Status" },
                                    { label: "Action" },
                                ]}
                            />
                            <tbody>
                                {loading ? (
                                    <TableSkeleton rows={limit} />
                                ) : categories.length > 0 ? (
                                    categories.map((cat) => (
                                        <tr key={cat.storycategory_id}>
                                            <td className="et-id">
                                                #{cat.storycategory_id}
                                            </td>
                                            <td>
                                                <div className="et-well h-11 w-11 overflow-hidden rounded-[8px] p-0.5">
                                                    <Image
                                                        src={proxiedImage(cat.storycategory_image, cacheBust) ?? "/globe.svg"}
                                                        alt={cat.storycategory_name}
                                                        width={64}
                                                        height={64}
                                                        className="h-full w-full rounded-[10px] object-cover"
                                                    />
                                                </div>
                                            </td>
                                            <td className="font-medium">
                                                {cat.storycategory_name}
                                            </td>
                                            <td>
                                                <TogglableSwitch
                                                    isActive={cat.is_active}
                                                    onToggle={() => handleToggle(cat.storycategory_id, cat.is_active)}
                                                />
                                            </td>
                                            <td>
                                                <Action
                                                    showView={false}
                                                    showEdit
                                                    showDelete
                                                    onEdit={() => router.push(`/story-category/edit/${cat.storycategory_id}`)}
                                                    onDelete={() => setDeleteId(cat.storycategory_id)}
                                                />
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan={5} className="!p-0">
                                            <EmptyState
                                                icon={<SearchX size={24} />}
                                                title="No categories found"
                                                body="No story categories have been added yet. Add the first one with Add category."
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
                />
            )}
        </DashboardLayout>
    );
}
