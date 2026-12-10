"use client";
import React, { useMemo, useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import type { AppDispatch, RootState } from "@/store/store";
import { addMemberLevelConfig } from "@/store/slices/MemberConfigSlices/add_member_level_config_thunk";
import { useRouter } from "next/navigation";
import DashboardLayout from "@/layouts/DashboardLayout";
import { ArrowLeft, ImagePlus, Save, X } from "lucide-react";
import { PageHeader } from "@/components/ui/kit";

export default function AddMemberConfig() {
    const router = useRouter();
    const dispatch = useDispatch<AppDispatch>();

    const { loading } = useSelector(
        (state: RootState) => state.addMemberLevelConfig
    );
    const [form, setForm] = useState({
        level: "",
        title: "",
        stories_required: "",
        display_order: "",
        description: "",
        is_active: true,
        level_image: null as File | null,
    });
    const previewImage = useMemo(() => {
        if (!form.level_image) return null;
        return URL.createObjectURL(form.level_image);
    }, [form.level_image]);
    const handleChange = (
        e: React.ChangeEvent<
            HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
        >
    ) => {
        const { name, value, type } = e.target;

        if (type === "file") {
            const file = (e.target as HTMLInputElement).files?.[0] ?? null;

            if (file && !file.type.startsWith("image/")) {
                alert("Please select a valid image.");
                return;
            }

            setForm((prev) => ({
                ...prev,
                level_image: file,
            }));

            return;
        }

        setForm((prev) => ({
            ...prev,
            [name]:
                type === "checkbox"
                    ? (e.target as HTMLInputElement).checked
                    : value,
        }));
    };
    const handleSubmit = async (
        e: React.FormEvent
    ) => {
        e.preventDefault();

        if (!form.level_image) {
            alert("Please select an image");
            return;
        }

        const result = await dispatch(
            addMemberLevelConfig({
                level: Number(form.level),
                stories_required: Number(
                    form.stories_required
                ),
                title: form.title,
                description: form.description,
                display_order: Number(
                    form.display_order
                ),
                is_active: form.is_active,
                level_image: form.level_image,
            })
        );

        if (addMemberLevelConfig.fulfilled.match(result)) {
            router.push("/member-config/all");
        }
    };
    return (
        <DashboardLayout>
            <div className="et-page">
                <PageHeader
                    back={
                        <button
                            onClick={() => router.push("/member-config/all")}
                            className="et-btn et-btn-secondary et-btn-sm"
                        >
                            <ArrowLeft size={16} />
                            Badges
                        </button>
                    }
                    title="Add badge"
                    description="Create a new member level: how many stories it takes, where it sits in the list, and its picture."
                />

                <form onSubmit={handleSubmit} className="et-panel">
                    <div className="et-panel-head">
                        <div>
                            <h2 className="et-section-title">Level details</h2>
                            <p className="et-section-sub">Fill in the details for the new member level.</p>
                        </div>
                    </div>
                    <div className="et-panel-body grid grid-cols-1 gap-8 lg:grid-cols-[240px_1fr]">

                        {/* Level Image */}
                        <div>
                            <span className="et-label">Level image <span className="text-[#C8324A]">*</span></span>
                            <label htmlFor="level_image" className="et-dropzone aspect-square w-full max-w-[240px] overflow-hidden">
                                {previewImage ? (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img
                                        src={previewImage}
                                        alt="Preview"
                                        className="h-full w-full object-contain p-3"
                                    />
                                ) : (
                                    <>
                                        <ImagePlus size={28} className="text-[#6A3DB0]" />
                                        <span className="text-[14px] font-medium text-[#552F92]">Choose image</span>
                                    </>
                                )}
                            </label>
                            <p className="et-help truncate">
                                {form.level_image
                                        ? form.level_image.name
                                        : "PNG, JPG or WebP"}
                            </p>
                            <input
                                id="level_image"
                                type="file"
                                name="level_image"
                                accept="image/*"
                                onChange={handleChange}
                                className="hidden"
                            />
                        </div>

                        <div className="space-y-5">
                        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                            <div>
                                <label htmlFor="level" className="et-label">
                                    Level <span className="text-[#C8324A]">*</span>
                                </label>
                                <input
                                    id="level"
                                    type="number"
                                    name="level"
                                    value={form.level}
                                    onChange={handleChange}
                                    required
                                    min={1}
                                    placeholder="e.g. 1"
                                    className="et-input"
                                />
                            </div>
                            <div>
                                <label htmlFor="display_order" className="et-label">
                                    Display order <span className="text-[#C8324A]">*</span>
                                </label>
                                <input
                                    id="display_order"
                                    type="number"
                                    name="display_order"
                                    value={form.display_order}
                                    onChange={handleChange}
                                    required
                                    min={1}
                                    placeholder="e.g. 1"
                                    className="et-input"
                                />
                            </div>
                            <div>
                                <label htmlFor="title" className="et-label">
                                    Title <span className="text-[#C8324A]">*</span>
                                </label>
                                <input
                                    id="title"
                                    type="text"
                                    name="title"
                                    value={form.title}
                                    onChange={handleChange}
                                    required
                                    placeholder="e.g. Story Starter"
                                    className="et-input"
                                />
                            </div>
                            <div>
                                <label htmlFor="stories_required" className="et-label">
                                    Stories required <span className="text-[#C8324A]">*</span>
                                </label>
                                <input
                                    id="stories_required"
                                    type="number"
                                    name="stories_required"
                                    value={form.stories_required}
                                    onChange={handleChange}
                                    required
                                    min={1}
                                    placeholder="e.g. 10"
                                    className="et-input"
                                />
                            </div>
                        </div>

                        {/* Description */}
                        <div>
                            <label htmlFor="description" className="et-label">
                                Description <span className="text-[#C8324A]">*</span>
                            </label>
                            <textarea
                                id="description"
                                maxLength={1000}
                                name="description"
                                value={form.description}
                                onChange={handleChange}
                                required
                                rows={3}
                                placeholder="Enter level description..."
                                className="et-textarea"
                            />
                            <div className="mt-1 text-right text-[12.5px] tabular-nums text-[#8A8399]">
                                {form.description.length}/1000
                            </div>
                        </div>

                        {/* Is Active */}
                        <div className="et-well flex items-center gap-3 px-4 py-3">
                            <input
                                type="checkbox"
                                id="is_active"
                                name="is_active"
                                checked={form.is_active}
                                onChange={handleChange}
                                className="h-4 w-4 rounded accent-[#6A3DB0]"
                            />
                            <label htmlFor="is_active" className="text-[14px] font-medium text-[#3E3650]">
                                Active
                            </label>
                        </div>
                        </div>
                    </div>

                    {/* Actions */}
                    <div className="et-panel-foot">
                        <button
                            type="button"
                            onClick={() => router.push("/member-config/all")}
                            className="et-btn et-btn-secondary"
                        >
                            <X size={16} />
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={loading}
                            className="et-btn et-btn-primary"
                        >
                            <Save size={16} />
                            {loading ? "Saving..." : "Save config"}
                        </button>
                    </div>
                </form>
            </div>
        </DashboardLayout>
    );
}
