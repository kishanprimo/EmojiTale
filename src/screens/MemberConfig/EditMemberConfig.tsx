"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import DashboardLayout from "@/layouts/DashboardLayout";
import { ArrowLeft, ImagePlus, Save, SearchX, X } from "lucide-react";
import { EmptyState, PageHeader } from "@/components/ui/kit";
import { useDispatch, useSelector } from "react-redux";
import type { RootState, AppDispatch } from "@/store/store";
import { updateMemberLevelConfig } from "@/store/slices/MemberConfigSlices/update_member_level_config_thunk";
import { getMemberLevelConfigs } from "@/store/slices/MemberConfigSlices/member_level_config_thunk";
import { UpdateMemberLevelConfigPayload } from "@/types/MemberConfigTypes/update_member_level_config_types";
import { proxiedImage } from "@/lib/imageProxy";

interface Props {
    configId: number;
}

export default function EditMemberConfig({ configId }: Props) {
    const router = useRouter();
    const dispatch = useDispatch<AppDispatch>();

    const { configs, loading: fetchLoading } = useSelector(
        (state: RootState) => state.memberLevelConfig
    );
    const { loading } = useSelector(
        (state: RootState) => state.updateMemberLevelConfig
    );

    useEffect(() => {
        if (configs.length === 0) {
            dispatch(getMemberLevelConfigs());
        }
    }, [dispatch, configs.length]);

    const existing = useMemo(
        () => configs.find((item) => item.config_id === configId),
        [configs, configId]
    );

    const [currentImage, setCurrentImage] = useState("");
    const [form, setForm] = useState({
        level: "",
        title: "",
        stories_required: "",
        display_order: "",
        description: "",
        is_active: true,
        level_image: null as File | null,
    });

    useEffect(() => {
        if (!existing) return;
        setForm({
            level: String(existing.level),
            title: existing.title,
            stories_required: String(existing.stories_required),
            display_order: String(existing.display_order),
            description: existing.description,
            is_active: existing.is_active,
            level_image: null,
        });
        setCurrentImage(existing.level_image);
    }, [existing]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value, type } = e.target;
        if (type === "file") {
            const file = (e.target as HTMLInputElement).files?.[0] ?? null;
            setForm((prev) => ({ ...prev, level_image: file }));
            return;
        }
        setForm((prev) => ({
            ...prev,
            [name]: type === "checkbox" ? (e.target as HTMLInputElement).checked : value,
        }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!existing) return;

        // Only include fields that changed
        const payload: UpdateMemberLevelConfigPayload = { configId };

        if (Number(form.level) !== existing.level)
            payload.level = Number(form.level);

        if (form.title !== existing.title)
            payload.title = form.title;

        if (Number(form.stories_required) !== existing.stories_required)
            payload.stories_required = Number(form.stories_required);

        if (Number(form.display_order) !== existing.display_order)
            payload.display_order = Number(form.display_order);

        if (form.description !== existing.description)
            payload.description = form.description;

        if (form.is_active !== existing.is_active)
            payload.is_active = form.is_active;

        if (form.level_image)
            payload.level_image = form.level_image;

        const result = await dispatch(updateMemberLevelConfig(payload));
        if (updateMemberLevelConfig.fulfilled.match(result)) {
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
                    title="Edit badge"
                    description="Update the member level. Only the fields you change are sent to the server."
                />

                {fetchLoading && !existing ? (
                    <div className="h-96 animate-pulse rounded-[20px] bg-[#EFEBF5]" />
                ) : !existing && !fetchLoading ? (
                    <div className="et-panel">
                        <EmptyState icon={<SearchX size={24} />} title="Config not found." body="It may have been deleted. Go back to the list and pick another one." />
                    </div>
                ) : (
                    <>
                    <form onSubmit={handleSubmit} className="et-panel">
                        <div className="et-panel-head">
                            <div>
                                <h2 className="et-section-title">Update level details</h2>
                                <p className="et-section-sub">Change the fields below and click Update to save.</p>
                            </div>
                        </div>
                        <div className="et-panel-body grid grid-cols-1 gap-8 lg:grid-cols-[240px_1fr]">

                            {/* Level Image */}
                            <div>
                                <span className="et-label">Level image</span>
                                <label htmlFor="level_image" className="et-dropzone aspect-square w-full max-w-[240px] overflow-hidden">
                                    {(form.level_image || currentImage) ? (
                                        // eslint-disable-next-line @next/next/no-img-element
                                        <img
                                            src={form.level_image ? URL.createObjectURL(form.level_image) : proxiedImage(currentImage)}
                                            alt=""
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
                                    {form.level_image ? form.level_image.name : "Current image"}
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
                                {loading ? "Updating..." : "Update"}
                            </button>
                        </div>
                    </form>
                    </>
                )}
            </div>
        </DashboardLayout>
    );
}
