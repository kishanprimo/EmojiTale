"use client";

import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import Button from "@/components/common/Button";
import { apiError, petsApi } from "@/lib/petsApi";

const LABELS = ["Kid", "Big", "Hero"];

export default function SettingsTab() {
    const [feeds, setFeeds] = useState<number[] | null>(null);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        petsApi.getSettings().then((s) => setFeeds(s.stage_feeds)).catch((e) => toast.error(apiError(e)));
    }, []);

    const valid = !!feeds && feeds.every((n) => Number.isInteger(n) && n > 1) && feeds[0] < feeds[1] && feeds[1] < feeds[2];

    const save = async () => {
        if (!feeds || !valid) return toast.error("Use three increasing numbers above 1");
        setSaving(true);
        try {
            const s = await petsApi.saveSettings(feeds);
            setFeeds(s.stage_feeds);
            toast.success("Growth settings saved");
        } catch (e) {
            toast.error(apiError(e));
        } finally {
            setSaving(false);
        }
    };

    return (
        <section className="et-panel max-w-2xl">
            <div className="et-panel-head">
                <div>
                    <h2 className="et-section-title">How fast pets grow</h2>
                    <p className="et-section-sub max-w-[60ch]">
                        A pet is fed once a day when the child finishes or creates a story. The first story hatches the egg into a Baby. Set how many story days it takes to reach each next stage.
                    </p>
                </div>
            </div>
            <div className="et-panel-body">
                {!feeds ? (
                    <div className="h-24 animate-pulse rounded-[14px] bg-[#EFEBF5]" />
                ) : (
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                        {LABELS.map((label, i) => (
                            <label key={label} className="et-well block p-4">
                                <span className="et-label">{label} at</span>
                                <div className="flex items-center gap-2">
                                    <input
                                        type="number"
                                        min={2}
                                        value={feeds[i]}
                                        onChange={(e) => setFeeds(feeds.map((v, j) => (j === i ? Number(e.target.value) : v)))}
                                        className="et-input"
                                    />
                                    <span className="text-[13px] text-[#6C6580]">days</span>
                                </div>
                            </label>
                        ))}
                    </div>
                )}
                {feeds && !valid && <p className="et-error mt-3">Each stage must need more days than the one before.</p>}
            </div>
            <div className="et-panel-foot">
                <Button onClick={save} loading={saving} disabled={!valid} className="!w-auto px-6">
                    Save
                </Button>
            </div>
        </section>
    );
}
