"use client";
import { toast } from "react-hot-toast";
import Image from "next/image";
import { proxiedImage } from "@/lib/imageProxy";
import { useEffect, useState, type ChangeEvent } from "react";
import TogglableSwitch from "@/components/common/TogglableSwitch";
import {
    useRouter,
    useParams,
} from "next/navigation";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { Loader2, ImagePlus } from "lucide-react";

import { resetAddAvatar } from "@/store/slices/AvatarSlices/addAvatarSlice";
import { addAvatar } from "@/store/slices/AvatarSlices/addAvatarThunk";
import { updateAvatar } from "@/store/slices/AvatarSlices/updateAvatarThunk";
import { resetUpdateAvatar } from "@/store/slices/AvatarSlices/updateAvatarSlice";
import { clearSelectedAvatar } from "@/store/slices/AvatarSlices/selectedAvatarSlice";


type AvatarFormProps = {
    mode?: "add" | "edit";
};
export default function AvatarForm({
    mode = "add",
}: AvatarFormProps) {

    const dispatch = useAppDispatch();
    const router = useRouter();

    const selectedAvatar = useAppSelector(
        (state) => state.selectedAvatar.avatar
    );

    const addAvatarState = useAppSelector(
        (state) => state.addAvatar
    );

    const updateAvatarState = useAppSelector(
        (state) => state.updateAvatar
    );
    const loading =
        mode === "edit"
            ? updateAvatarState.loading
            : addAvatarState.loading;
    const success =
        mode === "edit"
            ? updateAvatarState.success
            : addAvatarState.success;
    const [name, setName] =
        useState("");

    const [gender, setGender] =
        useState<"male" | "female">(
            "male"
        );

    const [status, setStatus] =
        useState(true);

    const [selectedImage, setSelectedImage] =
        useState<File | null>(null);

    const [preview, setPreview] =
        useState("");

    const [fileName, setFileName] =
        useState("No file chosen");
    useEffect(() => {

        if (
            mode !== "edit" ||
            !selectedAvatar
        )
            return;

        setName(
            selectedAvatar.name
        );

        setGender(
            selectedAvatar.avatar_gender
        );

        setStatus(
            selectedAvatar.status
        );

        setPreview(
            (selectedAvatar.avatar_media ?? "") ?? ""
        );

        setFileName(
            "Current Image"
        );

    }, [
        mode,
        selectedAvatar,
    ]);
    // -------------------------------
    // Image
    // -------------------------------

    const handleImageChange = (
        e: ChangeEvent<HTMLInputElement>
    ) => {

        const file =
            e.target.files?.[0];

        if (!file) return;

        setSelectedImage(file);

        setFileName(file.name);

        setPreview(
            URL.createObjectURL(file)
        );

    };

    // -------------------------------
    // Submit
    // -------------------------------

    const handleSubmit = async () => {

        if (!name.trim()) {

            toast.error("Please enter Avatar Name");

            return;

        }
        if (
            mode === "add" &&
            !selectedImage
        ) {

            toast.error(
                "Please choose an Avatar Image"
            );

            return;

        }

        const formData = new FormData();

        formData.append("name", name);

        formData.append("avatar_gender", gender);

        formData.append("status", String(status));

        if (selectedImage) {

            formData.append(
                "avatar_media",
                selectedImage
            );

        }

        try {

            if (mode === "edit") {

                await dispatch(
                    updateAvatar({
                        avatarId:
                            selectedAvatar!.avatar_id,
                        formData,
                    })
                ).unwrap();

            } else {

                await dispatch(
                    addAvatar(formData)
                ).unwrap();

            }
        } catch (error: any) {

            toast.error(
                error || "Something went wrong"
            );

        }

    };

    // -------------------------------
    // Reset Form
    // -------------------------------

    useEffect(() => {

        if (!success) return;

        toast.success(
            mode === "edit"
                ? "Avatar updated successfully!"
                : "Avatar created successfully!"
        );

        if (mode === "edit") {

            dispatch(resetUpdateAvatar());

        } else {

            dispatch(resetAddAvatar());

        }
        dispatch(
            clearSelectedAvatar()
        );
        router.push("/avatar");

    }, [
        success,
        dispatch,
        router,
    ]);
    useEffect(() => {

        return () => {

            if (preview) {

                URL.revokeObjectURL(preview);

            }

        };

    }, [preview]);
    return (
        <div className="et-panel flex h-full flex-col">

            {/* Header */}

            <div className="et-panel-head">

                <div className="min-w-0">

                    <h2 className="et-section-title">
                        {mode === "edit"
                            ? "Edit avatar"
                            : "Add avatar"}
                    </h2>

                    <p className="et-section-sub">
                        {mode === "edit"
                            ? "Change this avatar's picture, name or availability."
                            : "Upload a character families can choose for a child's profile."}
                    </p>

                </div>

            </div>

            {/* Body */}

            <div className="et-panel-body flex-1">

                <div className="grid grid-cols-1 gap-8 lg:grid-cols-[240px_1fr]">

                    {/* Avatar Image */}

                    <div>

                        <span className="et-label">

                            Avatar picture

                            <span className="text-[#C8324A]">
                                {" "}*
                            </span>

                        </span>

                        <label
                            className="et-dropzone aspect-square w-full max-w-[240px] overflow-hidden p-3"
                        >

                            {preview ? (
                                <Image
                                    src={proxiedImage(preview)!}
                                    alt="Avatar"
                                    width={216}
                                    height={216}
                                    unoptimized
                                    className="h-full w-full rounded-[12px] object-cover"
                                />
                            ) : (
                                <>
                                    <span className="flex h-14 w-14 items-center justify-center rounded-[16px] bg-[#F1ECFA] text-[#6A3DB0]">
                                        <ImagePlus size={24} />
                                    </span>
                                    <span className="text-sm font-medium text-[#552F92]">Choose image</span>
                                    <span className="text-xs text-[#7A7389]">Square works best</span>
                                </>
                            )}

                            <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={handleImageChange}

                            />

                        </label>

                        <p className="et-help max-w-[240px] truncate">

                            {fileName}{preview ? " · click to replace" : ""}

                        </p>

                    </div>

                    <div className="flex min-w-0 flex-col gap-6">

                        {/* Avatar Name */}

                        <div>

                            <label className="et-label">

                                Avatar name

                                <span className="text-[#C8324A]">
                                    {" "}*
                                </span>

                            </label>

                            <input
                                type="text"
                                value={name}
                                onChange={(e) =>
                                    setName(e.target.value.trimStart())
                                }
                                placeholder="For example, Little explorer"
                                className="et-input"
                            />

                        </div>

                        {/* Gender */}

                        <div>

                            <label className="et-label">

                                Gender

                                <span className="text-[#C8324A]">
                                    {" "}*
                                </span>

                            </label>

                            <select
                                value={gender}
                                onChange={(e) =>
                                    setGender(e.target.value as "male" | "female")
                                }
                                className="et-select"
                            >
                                <option value="male">Male</option>
                                <option value="female">Female</option>
                            </select>

                        </div>

                        {/* Status */}

                        <div className="et-well flex items-center justify-between gap-4 p-4">

                            <div>

                                <span className="block text-[14.5px] font-medium text-[#221A30]">

                                    Status

                                </span>

                                <span className="et-help mt-0.5 block">

                                    Only active avatars can be picked in the app.

                                </span>

                            </div>

                            <div className="flex shrink-0 items-center gap-3">

                                <span
                                    className={`text-sm font-medium ${status
                                        ? "text-[#12B76A]"
                                        : "text-[#C8324A]"
                                        }`}
                                >

                                    {status
                                        ? "Active"
                                        : "Inactive"}

                                </span>

                                <TogglableSwitch
                                    isActive={status}
                                    onToggle={() =>
                                        setStatus(!status)
                                    }
                                    showLabel={false}
                                />

                            </div>

                        </div>

                    </div>

                </div>

            </div>

            {/* Footer */}

            <div className="et-panel-foot">

                <button
                    type="button"
                    onClick={() => {
                        setName("");

                        setGender("male");

                        setStatus(true);

                        setSelectedImage(null);

                        setPreview("");

                        setFileName("No file chosen");

                        router.push("/avatar");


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
                            <Loader2
                                size={18}
                                className="animate-spin"
                            />
                            Saving...
                        </span>
                    ) : (
                        mode === "edit"
                            ? "Update avatar"
                            : "Save avatar"
                    )}

                </button>

            </div>

        </div>

    );

}
