"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { proxiedImage } from "@/lib/imageProxy";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { getEmojis } from "@/store/slices/EmojiSlices/emojiThunk";


export default function EmojiLeft() {
    const dispatch = useAppDispatch();
    const { emojis } = useAppSelector((state) => state.emojis);
    const [selectedId, setSelectedId] = useState<number | null>(null);

    useEffect(() => {
        dispatch(getEmojis({ page: 1, limit: 100 }));
    }, [dispatch]);

    return (
        <aside className="et-panel flex h-[calc(100vh-220px)] flex-col overflow-hidden">
            <div className="et-panel-head">
                <div className="min-w-0">
                    <h2 className="et-section-title">Emojis</h2>
                    <p className="et-section-sub">{emojis.length} on the shelf</p>
                </div>
            </div>

            <div className="flex-1 overflow-y-auto p-2 scrollbar-thin">
                {emojis.length > 0 ? (
                    emojis.map((emoji) => (
                        <button
                            key={emoji.emoji_id}
                            onClick={() => setSelectedId(emoji.emoji_id)}
                            className={`flex w-full cursor-pointer items-center gap-3 rounded-[12px] px-3 py-2 text-left transition-colors
                                ${selectedId === emoji.emoji_id
                                    ? "bg-[#F1ECFA] text-[#552F92]"
                                    : "text-[#3E3650] hover:bg-[#FAF8FC]"
                                }`}
                        >
                            <span className="et-well flex h-12 w-12 shrink-0 items-center justify-center p-1">
                                <Image
                                    src={proxiedImage(emoji.emoji_url, emoji.updatedAt) ?? "/globe.svg"}
                                    alt={`emoji-${emoji.emoji_id}`}
                                    width={40}
                                    height={40}
                                    className="h-10 w-10 object-contain"
                                />
                            </span>
                            <p className="text-[14px] font-medium tabular-nums">#{emoji.emoji_id}</p>
                        </button>
                    ))
                ) : (
                    <div className="px-4 py-10 text-center text-sm text-[#7A7389]">No emojis yet.</div>
                )}
            </div>
        </aside>
    );
}
