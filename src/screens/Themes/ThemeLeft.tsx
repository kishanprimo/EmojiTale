"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { proxiedImage } from "@/lib/imageProxy";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { getThemes } from "@/store/slices/ThemeSlices/themeThunk";

export default function ThemeLeft() {
    const dispatch = useAppDispatch();
    const { themes } = useAppSelector((state) => state.themes);
    const [selectedId, setSelectedId] = useState<number | null>(null);

    useEffect(() => {
        dispatch(getThemes({ page: 1, limit: 100 }));
    }, [dispatch]);

    return (
        <aside className="et-panel flex h-[calc(100vh-220px)] flex-col overflow-hidden">
            <div className="et-panel-head">
                <div className="min-w-0">
                    <h2 className="et-section-title">Themes</h2>
                    <p className="et-section-sub">{themes.length} on the shelf</p>
                </div>
            </div>

            <div className="flex-1 overflow-y-auto p-2 scrollbar-thin">
                {themes.length > 0 ? (
                    themes.map((theme) => (
                        <button
                            key={theme.theme_id}
                            onClick={() => setSelectedId(theme.theme_id)}
                            className={`flex w-full cursor-pointer items-center gap-3 rounded-[12px] px-3 py-2 text-left transition-colors
                                ${selectedId === theme.theme_id
                                    ? "bg-[#F1ECFA] text-[#552F92]"
                                    : "text-[#3E3650] hover:bg-[#FAF8FC]"
                                }`}
                        >
                            <span className="et-well h-12 w-16 shrink-0 overflow-hidden rounded-[12px]">
                                <Image
                                    src={proxiedImage(theme.theme_image, theme.updatedAt) ?? "/globe.svg"}
                                    alt={theme.theme_name}
                                    width={64}
                                    height={48}
                                    className="h-full w-full object-cover"
                                />
                            </span>
                            <div className="min-w-0">
                                <p className="truncate text-[14px] font-medium">{theme.theme_name}</p>
                                <p className="truncate text-xs text-[#7A7389]">{theme.theme_name_subtitle}</p>
                            </div>
                        </button>
                    ))
                ) : (
                    <div className="px-4 py-10 text-center text-sm text-[#7A7389]">No themes yet.</div>
                )}
            </div>
        </aside>
    );
}
