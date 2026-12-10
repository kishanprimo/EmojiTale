"use client";

import { useEffect, useMemo, useState } from "react";

import Image from "next/image";

import { proxiedImage } from "@/lib/imageProxy";

import Search from "@/components/common/Search";

import { useAppDispatch, useAppSelector } from "@/store/hooks";

import { getAvatars } from "@/store/slices/AvatarSlices/avatarThunk";


export default function AvatarLeft() {

    const dispatch = useAppDispatch();

    const { avatars } = useAppSelector(
        (state) => state.avatars
    );

    const [searchTerm, setSearchTerm] =
        useState("");

    const [selectedAvatar, setSelectedAvatar] =
        useState<number | null>(null);

    useEffect(() => {

        dispatch(

            getAvatars({

                page: 1,

                limit: 100,

            })

        );

    }, [dispatch]);

    const filteredAvatars = useMemo(() => {

        return avatars.filter((avatar) =>

            avatar.name
                .toLowerCase()
                .includes(
                    searchTerm.toLowerCase()
                )

        );

    }, [

        avatars,

        searchTerm,

    ]);

    return (

        <aside className="et-panel flex h-[calc(100vh-220px)] flex-col overflow-hidden">

            {/* Header */}

            <div className="et-panel-head">

                <div className="min-w-0">

                    <h2 className="et-section-title">

                        Avatars

                    </h2>

                    <p className="et-section-sub">

                        {avatars.length} on the shelf

                    </p>

                </div>

            </div>

            {/* Search */}

            <div className="border-b border-[#EFEBF4] p-3">

                <Search
                    searchTerm={searchTerm}
                    setSearchTerm={setSearchTerm}
                    placeholder="Search avatars"
                />

            </div>

            {/* Avatar List */}

            <div className="flex-1 overflow-y-auto p-2 scrollbar-thin">

                {filteredAvatars.length > 0 ? (

                    filteredAvatars.map((avatar) => (

                        <button
                            key={avatar.avatar_id}
                            onClick={() =>
                                setSelectedAvatar(
                                    avatar.avatar_id
                                )
                            }
                            className={`flex w-full cursor-pointer items-center gap-3 rounded-[12px] px-3 py-2 text-left transition-colors

                                ${
                                    selectedAvatar ===
                                    avatar.avatar_id
                                        ? "bg-[#F1ECFA] text-[#552F92]"
                                        : "text-[#3E3650] hover:bg-[#FAF8FC]"
                                }`}
                        >

                            {avatar.avatar_media ? (
                                <span className="et-well h-12 w-12 shrink-0 overflow-hidden rounded-[12px]">
                                    <Image
                                        src={proxiedImage(avatar.avatar_media, avatar.updatedAt) ?? "/globe.svg"}
                                        alt={avatar.name}
                                        width={48}
                                        height={48}
                                        className="h-full w-full object-cover"
                                    />
                                </span>
                            ) : (
                                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[12px] bg-[#F1ECFA] font-[family-name:var(--font-display)] font-semibold text-[#6A3DB0]">
                                    {avatar.name.charAt(0).toUpperCase()}
                                </div>
                            )}

                            <div className="min-w-0">

                                <p className="truncate text-[14px] font-medium">

                                    {avatar.name}

                                </p>

                                <p className="text-xs capitalize text-[#7A7389]">

                                    {avatar.avatar_gender}

                                </p>

                            </div>

                        </button>

                    ))

                ) : (

                    <div className="px-4 py-10 text-center text-sm text-[#7A7389]">

                        No avatars match that search.

                    </div>

                )}

            </div>

        </aside>

    );

}
