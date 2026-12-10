"use client";

import { useEffect, useMemo, useState } from "react";
import Search from "@/components/common/Search";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { getEmojiCategories } from "@/store/slices/EmojiCategorySlices/emojiCategoryThunk";

export default function EmojiCategoryLeft() {
    const dispatch = useAppDispatch();
    const { categories } = useAppSelector((state) => state.emojiCategories);

    const [searchTerm, setSearchTerm] = useState("");
    const [selectedId, setSelectedId] = useState<number | null>(null);

    useEffect(() => {
        dispatch(getEmojiCategories({ page: 1, limit: 100 }));
    }, [dispatch]);

    const filtered = useMemo(
        () => categories.filter((c) => c.name.toLowerCase().includes(searchTerm.toLowerCase())),
        [categories, searchTerm]
    );

    return (
        <aside className="et-panel flex h-[calc(100vh-220px)] flex-col overflow-hidden">
            <div className="et-panel-head">
                <div className="min-w-0">
                    <h2 className="et-section-title">Categories</h2>
                    <p className="et-section-sub">{categories.length} on the shelf</p>
                </div>
            </div>

            <div className="border-b border-[#EFEBF4] p-3">
                <Search
                    searchTerm={searchTerm}
                    setSearchTerm={setSearchTerm}
                    placeholder="Search categories"
                />
            </div>

            <div className="flex-1 overflow-y-auto p-2 scrollbar-thin">
                {filtered.length > 0 ? (
                    filtered.map((cat) => (
                        <button
                            key={cat.emoji_category_id}
                            onClick={() => setSelectedId(cat.emoji_category_id)}
                            className={`flex w-full cursor-pointer items-center gap-3 rounded-[12px] px-3 py-2 text-left transition-colors
                                ${selectedId === cat.emoji_category_id
                                    ? "bg-[#F1ECFA] text-[#552F92]"
                                    : "text-[#3E3650] hover:bg-[#FAF8FC]"
                                }`}
                        >
                            <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] font-[family-name:var(--font-display)] font-semibold ${selectedId === cat.emoji_category_id ? "bg-white text-[#6A3DB0]" : "bg-[#F1ECFA] text-[#6A3DB0]"}`}>
                                {cat.name.charAt(0).toUpperCase()}
                            </span>
                            <p className="truncate text-[14px] font-medium">{cat.name}</p>
                        </button>
                    ))
                ) : (
                    <div className="px-4 py-10 text-center text-sm text-[#7A7389]">No categories match that search.</div>
                )}
            </div>
        </aside>
    );
}
