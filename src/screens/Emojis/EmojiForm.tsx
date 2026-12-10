"use client";

import React, { useEffect, useState, type ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { proxiedImage } from "@/lib/imageProxy";
import { toast } from "react-hot-toast";
import { Loader2, ImagePlus } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { addEmoji } from "@/store/slices/EmojiSlices/addEmojiThunk";
import { resetAddEmoji } from "@/store/slices/EmojiSlices/addEmojiSlice";
import { updateEmoji } from "@/store/slices/EmojiSlices/updateEmojiThunk";
import { resetUpdateEmoji } from "@/store/slices/EmojiSlices/updateEmojiSlice";
import { clearSelectedEmoji } from "@/store/slices/EmojiSlices/selectedEmojiSlice";
import { getEmojiCategories } from "@/store/slices/EmojiCategorySlices/emojiCategoryThunk";

type EmojiFormProps = {
    mode?: "add" | "edit";
};

export default function EmojiForm({ mode = "add" }: EmojiFormProps) {
    const dispatch = useAppDispatch();
    const router = useRouter();

    const selectedEmoji = useAppSelector((state) => state.selectedEmoji.emoji);


     console.log("Selected Emoji:", selectedEmoji); // Debugging line to check the selected emoji


    const { categories } = useAppSelector((state) => state.emojiCategories);
    const addState = useAppSelector((state) => state.addEmoji);
    const updateState = useAppSelector((state) => state.updateEmoji);

    const loading = mode === "edit" ? updateState.loading : addState.loading;
    const success = mode === "edit" ? updateState.success : addState.success;

    const [categoryId, setCategoryId] = useState<number | "">("");
    const [emojiName, setEmojiName] = useState("");
    const [selectedImage, setSelectedImage] = useState<File | null>(null);
    const [preview, setPreview] = useState("");
    const [fileName, setFileName] = useState("No file chosen");

    useEffect(() => {
        dispatch(getEmojiCategories({ page: 1, limit: 100 }));
    }, [dispatch]);

    useEffect(() => {
        if (mode !== "edit" || !selectedEmoji) return;
        setCategoryId(selectedEmoji.emoji_category_id);
        setEmojiName(selectedEmoji.emoji_name ?? "");
        setPreview(selectedEmoji.emoji_url ?? "");
        setFileName("Current Image");
    }, [mode, selectedEmoji]);

    useEffect(() => {
        if (!success) return;
        toast.success(mode === "edit" ? "Emoji updated successfully!" : "Emoji created successfully!");
        dispatch(mode === "edit" ? resetUpdateEmoji() : resetAddEmoji());
        dispatch(clearSelectedEmoji());
        router.push("/emojis");
    }, [success, dispatch, router, mode]);

    const handleImageChange = (e: ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setSelectedImage(file);
        setFileName(file.name);
        setPreview(URL.createObjectURL(file));
    };

    const handleSubmit = async () => {
        if (!categoryId) { toast.error("Please select a category"); return; }
        if (!emojiName.trim()) { toast.error("Please enter an emoji name"); return; }
        if (mode === "add" && !selectedImage) { toast.error("Please choose an emoji image"); return; }

        const formData = new FormData();
        formData.append("emoji_category_id", String(categoryId));
        formData.append("emoji_name", emojiName.trim());
        if (selectedImage) formData.append("emoji", selectedImage);

        try {
            if (mode === "edit") {
                await dispatch(updateEmoji({ emojiId: selectedEmoji!.emoji_id, formData })).unwrap();
            } else {
                await dispatch(addEmoji(formData)).unwrap();
            }
        } catch (error: any) {
            toast.error(error || "Something went wrong");
        }
    };

    useEffect(() => {
        return () => { if (preview && preview.startsWith("blob:")) URL.revokeObjectURL(preview); };
    }, [preview]);

    console.log("preview", preview)


    return (
        <div className="et-panel flex flex-col">

            {/* Header */}
            <div className="et-panel-head">
                <div className="min-w-0">
                    <h2 className="et-section-title">
                        {mode === "edit" ? "Edit emoji" : "Add emoji"}
                    </h2>
                    <p className="et-section-sub">
                        {mode === "edit"
                            ? "Change the name, category or picture of this emoji."
                            : "Upload a new emoji picture and choose where it appears."}
                    </p>
                </div>
            </div>

            {/* Body */}
            <div className="et-panel-body">
                <div className="grid grid-cols-1 gap-8 lg:grid-cols-[260px_1fr]">

                    {/* Emoji Image */}
                    <div>
                        <span className="et-label">
                            Emoji image <span className="text-[#C8324A]">*</span>
                        </span>
                        <label className="et-dropzone aspect-square w-full max-w-[260px] p-5">
                            {preview ? (
                                <Image
                                    src={proxiedImage(preview)!}
                                    alt="Emoji preview"
                                    width={160}
                                    height={160}
                                    unoptimized
                                    className="h-40 w-40 object-contain"
                                />
                            ) : (
                                <span className="flex h-16 w-16 items-center justify-center rounded-[16px] bg-[#F1ECFA] text-[#6A3DB0]">
                                    <ImagePlus size={26} />
                                </span>
                            )}
                            <span className="text-sm font-medium text-[#552F92]">
                                {preview ? "Replace image" : "Choose image"}
                            </span>
                            <input type="file" accept="image/*" className="hidden" onChange={handleImageChange} />
                        </label>
                        <p className="et-help max-w-[260px] truncate">{fileName}</p>
                    </div>

                    <div className="flex flex-col gap-5">
                        {/* Category */}
                        <div>
                            <label className="et-label">
                                Emoji category <span className="text-[#C8324A]">*</span>
                            </label>
                            <select
                                value={categoryId}
                                onChange={(e) => setCategoryId(Number(e.target.value))}
                                className="et-select"
                            >
                                <option value="">Select a category</option>
                                {categories.map((cat) => (
                                    <option key={cat.emoji_category_id} value={cat.emoji_category_id}>
                                        {cat.name}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* Emoji Name */}
                        <div>
                            <label className="et-label">
                                Emoji name <span className="text-[#C8324A]">*</span>
                            </label>
                            <input
                                type="text"
                                value={emojiName}
                                onChange={(e) => setEmojiName(e.target.value.trimStart())}
                                placeholder="For example, Happy cat"
                                className="et-input"
                            />
                            <p className="et-help">A short name the team can search for.</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Footer */}
            <div className="et-panel-foot">
                <button
                    type="button"
                    onClick={() => { dispatch(clearSelectedEmoji()); router.push("/emojis"); }}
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
                    ) : mode === "edit" ? "Update emoji" : "Save emoji"}
                </button>
            </div>
        </div>
    );
}
