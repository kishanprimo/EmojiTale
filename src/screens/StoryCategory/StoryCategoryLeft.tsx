"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { proxiedImage } from "@/lib/imageProxy";
import Search from "@/components/common/Search";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { getStoryCategories } from "@/store/slices/StoryCategorySlices/storyCategoryThunk";


export default function StoryCategoryLeft() {
    const dispatch = useAppDispatch();
    const { categories } = useAppSelector((state) => state.storyCategory);

    const [searchTerm, setSearchTerm] = useState("");
    const [selectedId, setSelectedId] = useState<number | null>(null);

    useEffect(() => {
        dispatch(getStoryCategories({ page: 1, limit: 100 }));
    }, [dispatch]);

    const filtered = useMemo(
        () => categories.filter((c) => c.storycategory_name.toLowerCase().includes(searchTerm.toLowerCase())),
        [categories, searchTerm]
    );

    return (
        <aside className="et-panel flex h-[calc(100vh-220px)] flex-col overflow-hidden">
            <div className="et-panel-head">
                <h2 className="et-section-title">Story categories</h2>
            </div>

            <div className="border-b border-[#EFEBF4] p-4">
                <Search
                    searchTerm={searchTerm}
                    setSearchTerm={setSearchTerm}
                    placeholder="Search category..."
                />
            </div>

            <div className="flex-1 overflow-y-auto py-2 scrollbar-thin">
                {filtered.length > 0 ? (
                    filtered.map((cat) => (
                        <button
                            key={cat.storycategory_id}
                            onClick={() => setSelectedId(cat.storycategory_id)}
                            className={`w-full flex items-center gap-3 px-5 py-3 text-left transition-colors cursor-pointer
                                ${selectedId === cat.storycategory_id
                                    ? "bg-[#F6F2FC] text-[#552F92] border-r-4 border-[#6A3DB0]"
                                    : "hover:bg-[#FAF8FC] text-[#3E3650]"
                                }`}
                        >
                            {cat.storycategory_image ? (
                                <Image
                                    src={proxiedImage(cat.storycategory_image, cat.updatedAt) ?? "/globe.svg"}
                                    alt={cat.storycategory_name}
                                    width={40}
                                    height={40}
                                    className="h-10 w-10 shrink-0 rounded-[12px] border border-[#EFEBF4] object-cover"
                                />
                            ) : (
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[#F1ECFA] font-semibold text-[#6A3DB0]">
                                    {cat.storycategory_name.charAt(0).toUpperCase()}
                                </div>
                            )}
                            <p className="text-[15px] font-medium truncate">{cat.storycategory_name}</p>
                        </button>
                    ))
                ) : (
                    <div className="py-10 text-center text-[14px] text-[#8A8399]">No categories found.</div>
                )}
            </div>
        </aside>
    );
}
