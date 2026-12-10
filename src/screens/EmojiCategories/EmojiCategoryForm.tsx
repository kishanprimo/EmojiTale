"use client";

import React, { useEffect, useState, type ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { proxiedImage } from "@/lib/imageProxy";
import { toast } from "react-hot-toast";
import { Loader2, ImagePlus } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { addEmojiCategory } from "@/store/slices/EmojiCategorySlices/addEmojiCategoryThunk";
import { resetAddEmojiCategory } from "@/store/slices/EmojiCategorySlices/addEmojiCategorySlice";
import { updateEmojiCategory } from "@/store/slices/EmojiCategorySlices/updateEmojiCategoryThunk";
import { resetUpdateEmojiCategory } from "@/store/slices/EmojiCategorySlices/updateEmojiCategorySlice";
import { clearSelectedEmojiCategory } from "@/store/slices/EmojiCategorySlices/selectedEmojiCategorySlice";

type EmojiCategoryFormProps = {
    mode?: "add" | "edit";
};

export default function EmojiCategoryForm({ mode = "add" }: EmojiCategoryFormProps) {
    const dispatch = useAppDispatch();
    const router = useRouter();

    const selectedCategory = useAppSelector((state) => state.selectedEmojiCategory.category);
    const addState = useAppSelector((state) => state.addEmojiCategory);
    const updateState = useAppSelector((state) => state.updateEmojiCategory);

    const loading = mode === "edit" ? updateState.loading : addState.loading;
    const success = mode === "edit" ? updateState.success : addState.success;

    const [name, setName] = useState("");
    const [isPremium, setIsPremium] = useState(false);
    const [selectedImage, setSelectedImage] = useState<File | null>(null);
    const [preview, setPreview] = useState("");
    const [fileName, setFileName] = useState("No file chosen");

    // Prefill on edit
    useEffect(() => {
        if (mode !== "edit" || !selectedCategory) return;
        setName(selectedCategory.name);
        setIsPremium(selectedCategory.is_premium ?? false);
        if (selectedCategory.emoji_category_image) {
            setPreview(selectedCategory.emoji_category_image);
            setFileName("Current Image");
        }
    }, [mode, selectedCategory]);

    // Handle success
    useEffect(() => {
        if (!success) return;
        toast.success(mode === "edit" ? "Category updated successfully!" : "Category created successfully!");
        if (mode === "edit") {
            dispatch(resetUpdateEmojiCategory());
        } else {
            dispatch(resetAddEmojiCategory());
        }
        dispatch(clearSelectedEmojiCategory());
        router.push("/emoji-categories");
    }, [success, dispatch, router, mode]);

    useEffect(() => {
        return () => { if (preview && preview.startsWith("blob:")) URL.revokeObjectURL(preview); };
    }, [preview]);

    const handleImageChange = (e: ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setSelectedImage(file);
        setFileName(file.name);
        setPreview(URL.createObjectURL(file));
    };

    const handleSubmit = async () => {
        if (!name.trim()) {
            toast.error("Please enter a category name");
            return;
        }
        if (mode === "add" && !selectedImage) {
            toast.error("Please choose a category image");
            return;
        }

        const formData = new FormData();
        formData.append("name", name.trim());
        formData.append("is_premium", String(isPremium));
        if (selectedImage) formData.append("emoji_category_image", selectedImage);

        try {
            if (mode === "edit") {
                await dispatch(updateEmojiCategory({
                    categoryId: selectedCategory!.emoji_category_id,
                    formData,
                })).unwrap();
            } else {
                await dispatch(addEmojiCategory(formData)).unwrap();
            }
        } catch (error: any) {
            toast.error(error || "Something went wrong");
        }
    };

    return (
        <div className="et-panel flex h-full flex-col">

            {/* Header */}
            <div className="et-panel-head">
                <div className="min-w-0">
                    <h2 className="et-section-title">
                        {mode === "edit" ? "Edit category" : "Add category"}
                    </h2>
                    <p className="et-section-sub">
                        {mode === "edit"
                            ? "Rename this category, change its picture or its access."
                            : "Create a new shelf for emojis in the story builder."}
                    </p>
                </div>
            </div>

            {/* Body */}
            <div className="et-panel-body flex-1">
                <div className="grid grid-cols-1 gap-8 lg:grid-cols-[220px_1fr]">

                    {/* Category Image */}
                    <div>
                        <span className="et-label">
                            Category picture
                            {mode === "add" && <span className="text-[#C8324A]"> *</span>}
                        </span>
                        <label className="et-dropzone aspect-square w-full max-w-[220px] p-5">
                            {preview ? (
                                <Image
                                    src={proxiedImage(preview)!}
                                    alt="Category preview"
                                    width={136}
                                    height={136}
                                    unoptimized
                                    className="h-[136px] w-[136px] object-contain"
                                />
                            ) : (
                                <span className="flex h-14 w-14 items-center justify-center rounded-[16px] bg-[#F1ECFA] text-[#6A3DB0]">
                                    <ImagePlus size={24} />
                                </span>
                            )}
                            <span className="text-sm font-medium text-[#552F92]">
                                {preview ? "Replace image" : "Choose image"}
                            </span>
                            <input type="file" accept="image/*" className="hidden" onChange={handleImageChange} />
                        </label>
                        <p className="et-help max-w-[220px] truncate">{fileName}</p>
                    </div>

                    <div className="flex min-w-0 flex-col gap-6">
                        <div>
                            <label className="et-label">
                                Category name
                                <span className="text-[#C8324A]"> *</span>
                            </label>
                            <input
                                type="text"
                                value={name}
                                onChange={(e) => setName(e.target.value.trimStart())}
                                placeholder="For example, Animals"
                                className="et-input"
                            />
                        </div>

                        <label className="et-well flex cursor-pointer select-none items-start gap-3 p-4">
                            <input
                                type="checkbox"
                                checked={isPremium}
                                onChange={(e) => setIsPremium(e.target.checked)}
                                className="mt-0.5 h-5 w-5 shrink-0 rounded accent-[#6A3DB0]"
                            />
                            <span>
                                <span className="block text-[14.5px] font-medium text-[#221A30]">Premium</span>
                                <span className="et-help mt-0.5 block">Mark this category as paid content in the app.</span>
                            </span>
                        </label>
                    </div>
                </div>
            </div>

            {/* Footer */}
            <div className="et-panel-foot">
                <button
                    type="button"
                    onClick={() => {
                        setName("");
                        dispatch(clearSelectedEmojiCategory());
                        router.push("/emoji-categories");
                    }}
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
                            Saving...
                        </span>
                    ) : mode === "edit" ? "Update category" : "Save category"}
                </button>
            </div>
        </div>
    );
}
