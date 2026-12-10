"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { proxiedImage } from "@/lib/imageProxy";
import { toast } from "react-hot-toast";
import { ImagePlus, Loader2 } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { addStoryCategory } from "@/store/slices/StoryCategorySlices/addStoryCategoryThunk";
import { resetAddStoryCategory } from "@/store/slices/StoryCategorySlices/addStoryCategorySlice";
import { updateStoryCategory } from "@/store/slices/StoryCategorySlices/updateStoryCategoryThunk";
import { resetUpdateStoryCategory } from "@/store/slices/StoryCategorySlices/updateStoryCategorySlice";
import { StoryCategoryItem } from "@/types/StoryCategoryTypes/storyCategoryTypes";

interface Props {
    editItem?: StoryCategoryItem;
}

export default function StoryCategoryForm({ editItem }: Props) {
    const dispatch = useAppDispatch();
    const router = useRouter();

    const isEdit = !!editItem;

    const { loading: addLoading, success: addSuccess } = useAppSelector((state) => state.addStoryCategory);
    const { loading: updateLoading, success: updateSuccess } = useAppSelector((state) => state.updateStoryCategory);

    const loading = isEdit ? updateLoading : addLoading;
    const success = isEdit ? updateSuccess : addSuccess;

    const [name, setName] = useState(editItem?.storycategory_name ?? "");
    const [image, setImage] = useState<File | null>(null);
    const [fileName, setFileName] = useState("No file chosen");
    const [preview, setPreview] = useState<string | null>(
        editItem?.storycategory_image
            ? proxiedImage(editItem.storycategory_image) ?? null
            : null
    );
    const fileRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (!success) return;
        toast.success(isEdit ? "Story category updated successfully!" : "Story category created successfully!");
        if (isEdit) dispatch(resetUpdateStoryCategory());
        else dispatch(resetAddStoryCategory());
        router.push("/story-category/all");
    }, [success, dispatch, router, isEdit]);

    const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setImage(file);
        setFileName(file.name);
        setPreview(URL.createObjectURL(file));
    };

    const handleSubmit = async () => {
        if (!name.trim()) { toast.error("Please enter a category name"); return; }
        if (!isEdit && !image) { toast.error("Please select an image"); return; }

        const formData = new FormData();
        formData.append("storycategory_name", name);
        if (image) formData.append("storycategory_image", image);
        if (isEdit) formData.append("storycategory_id", String(editItem!.storycategory_id));

        try {
            if (isEdit) {
                await dispatch(updateStoryCategory({ id: editItem!.storycategory_id, formData })).unwrap();
            } else {
                await dispatch(addStoryCategory(formData)).unwrap();
            }
        } catch (error: any) {
            toast.error(error || "Something went wrong");
        }
    };

    return (
        <div className="et-panel flex max-w-3xl flex-col">

            {/* Header */}
            <div className="et-panel-head">
                <div>
                    <h2 className="et-section-title">
                        {isEdit ? "Category details" : "New category"}
                    </h2>
                    <p className="et-section-sub">The name and picture children see when they browse stories.</p>
                </div>
            </div>

            {/* Body */}
            <div className="et-panel-body space-y-7">

                {/* Category Name */}
                <div>
                    <label className="et-label">
                        Category name <span className="text-[#C8324A]">*</span>
                    </label>
                    <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value.trimStart())}
                        placeholder="Enter category name"
                        className="et-input"
                    />
                </div>

                {/* Category Image */}
                <div>
                    <span className="et-label">
                        Category image {!isEdit && <span className="text-[#C8324A]">*</span>}
                    </span>
                    <div className="flex flex-wrap items-center gap-5">
                        {preview && (
                            <div className="et-well h-40 w-40 shrink-0 overflow-hidden p-2">
                                <Image
                                    src={proxiedImage(preview)!}
                                    alt="preview"
                                    width={160}
                                    height={160}
                                    unoptimized
                                    className="h-full w-full rounded-[10px] object-cover"
                                />
                            </div>
                        )}
                        <label className="et-dropzone h-40 min-w-[200px] flex-1 px-6">
                            <ImagePlus size={26} className="text-[#6A3DB0]" />
                            <span className="text-[14px] font-medium text-[#552F92]">{preview ? "Choose another image" : "Choose image"}</span>
                            <span className="max-w-full truncate text-[13px] text-[#7A7389]">{fileName}</span>
                            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleImageChange} />
                        </label>
                    </div>
                </div>

            </div>

            {/* Footer */}
            <div className="et-panel-foot">
                <button
                    type="button"
                    onClick={() => router.push("/story-category/all")}
                    className="et-btn et-btn-secondary"
                >
                    Cancel
                </button>
                <button
                    type="button"
                    onClick={handleSubmit}
                    disabled={loading}
                    className="et-btn et-btn-primary"
                >
                    {loading ? (
                        <span className="flex items-center gap-2">
                            <Loader2 size={18} className="animate-spin" />
                            {isEdit ? "Updating..." : "Saving..."}
                        </span>
                    ) : isEdit ? "Update category" : "Save category"}
                </button>
            </div>
        </div>
    );
}
