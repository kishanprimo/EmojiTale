"use client";

import React, { useEffect, useState, type ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { proxiedImage } from "@/lib/imageProxy";
import { toast } from "react-hot-toast";
import { Loader2, ImagePlus } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { addTheme } from "@/store/slices/ThemeSlices/addThemeThunk";
import { resetAddTheme } from "@/store/slices/ThemeSlices/addThemeSlice";
import { updateTheme } from "@/store/slices/ThemeSlices/updateThemeThunk";
import { resetUpdateTheme } from "@/store/slices/ThemeSlices/updateThemeSlice";
import { clearSelectedTheme } from "@/store/slices/ThemeSlices/selectedThemeSlice";


type ThemeFormProps = {
    mode?: "add" | "edit";
};

export default function ThemeForm({ mode = "add" }: ThemeFormProps) {
    const dispatch = useAppDispatch();
    const router = useRouter();

    const selectedTheme = useAppSelector((state) => state.selectedTheme.theme);
    const addState = useAppSelector((state) => state.addTheme);
    const updateState = useAppSelector((state) => state.updateTheme);

    const loading = mode === "edit" ? updateState.loading : addState.loading;
    const success = mode === "edit" ? updateState.success : addState.success;

    const [name, setName] = useState("");
    const [selectedImage, setSelectedImage] = useState<File | null>(null);
    const [preview, setPreview] = useState("");
    const [fileName, setFileName] = useState("No file chosen");

    // Prefill on edit
    useEffect(() => {
        if (mode !== "edit" || !selectedTheme) return;
        setName(selectedTheme.theme_name);
        setPreview((selectedTheme.theme_image) ?? "");
        setFileName("Current Image");
    }, [mode, selectedTheme]);

    // Handle success
    useEffect(() => {
        if (!success) return;
        toast.success(mode === "edit" ? "Theme updated successfully!" : "Theme created successfully!");
        dispatch(mode === "edit" ? resetUpdateTheme() : resetAddTheme());
        dispatch(clearSelectedTheme());
        router.push("/themes");
    }, [success, dispatch, router, mode]);

    const handleImageChange = (e: ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setSelectedImage(file);
        setFileName(file.name);
        setPreview(URL.createObjectURL(file));
    };

    const handleSubmit = async () => {
        if (!name.trim()) {
            toast.error("Please enter a theme name");
            return;
        }
        if (mode === "add" && !selectedImage) {
            toast.error("Please choose a theme image");
            return;
        }

        const formData = new FormData();
        formData.append("theme_name", name);
        if (selectedImage) formData.append("theme_image", selectedImage);

        try {
            if (mode === "edit") {
                await dispatch(updateTheme({ themeId: selectedTheme!.theme_id, formData })).unwrap();
            } else {
                await dispatch(addTheme(formData)).unwrap();
            }
        } catch (error: any) {
            toast.error(error || "Something went wrong");
        }
    };

    useEffect(() => {
        return () => { if (preview && preview.startsWith("blob:")) URL.revokeObjectURL(preview); };
    }, [preview]);

    return (
        <div className="et-panel flex h-full flex-col">

            {/* Header */}
            <div className="et-panel-head">
                <div className="min-w-0">
                    <h2 className="et-section-title">
                        {mode === "edit" ? "Edit theme" : "Add theme"}
                    </h2>
                    <p className="et-section-sub">
                        {mode === "edit"
                            ? "Rename this theme or give it a new picture."
                            : "Name a new story world and upload its picture."}
                    </p>
                </div>
            </div>

            {/* Body */}
            <div className="et-panel-body flex-1">
                <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_340px]">

                    {/* Theme Name */}
                    <div>
                        <label className="et-label">
                            Theme name <span className="text-[#C8324A]">*</span>
                        </label>
                        <input
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value.trimStart())}
                            placeholder="For example, Under the sea"
                            className="et-input"
                        />
                        <p className="et-help">Shown to children on the theme card in the app.</p>
                    </div>

                    {/* Theme Image */}
                    <div>
                        <span className="et-label">
                            Theme picture <span className="text-[#C8324A]">*</span>
                        </span>
                        <label className="et-dropzone aspect-[4/3] w-full overflow-hidden p-3">
                            {preview ? (
                                <Image
                                    src={proxiedImage(preview)!}
                                    alt="Theme preview"
                                    width={320}
                                    height={240}
                                    unoptimized
                                    className="h-full w-full rounded-[12px] object-cover"
                                />
                            ) : (
                                <>
                                    <span className="flex h-14 w-14 items-center justify-center rounded-[16px] bg-[#F1ECFA] text-[#6A3DB0]">
                                        <ImagePlus size={24} />
                                    </span>
                                    <span className="text-sm font-medium text-[#552F92]">Choose image</span>
                                    <span className="text-xs text-[#7A7389]">PNG or JPG</span>
                                </>
                            )}
                            <input type="file" accept="image/*" className="hidden" onChange={handleImageChange} />
                        </label>
                        <p className="et-help truncate">
                            {fileName}{preview ? " · click the picture to replace it" : ""}
                        </p>
                    </div>
                </div>
            </div>

            {/* Footer */}
            <div className="et-panel-foot">
                <button
                    type="button"
                    onClick={() => {
                        dispatch(clearSelectedTheme());
                        router.push("/themes");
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
                    ) : mode === "edit" ? "Update theme" : "Save theme"}
                </button>
            </div>
        </div>
    );
}
