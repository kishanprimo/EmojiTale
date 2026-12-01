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
        <div className="max-w-xl rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
            <h3 className="font-bold text-gray-900">How fast pets grow</h3>
            <p className="mb-5 text-sm text-gray-500">
                A pet is fed once a day when the child finishes or creates a story. The first story hatches the egg into a Baby. Set how many story days it takes to reach each next stage.
            </p>
            {!feeds ? (
                <div className="h-24 animate-pulse rounded-xl bg-gray-100" />
            ) : (
                <div className="grid grid-cols-3 gap-4">
                    {LABELS.map((label, i) => (
                        <label key={label} className="block">
                            <span className="text-sm font-semibold text-gray-700">{label} at</span>
                            <div className="mt-1 flex items-center gap-2">
                                <input
                                    type="number"
                                    min={2}
                                    value={feeds[i]}
                                    onChange={(e) => setFeeds(feeds.map((v, j) => (j === i ? Number(e.target.value) : v)))}
                                    className="w-full rounded-xl border border-gray-200 px-3 py-2.5"
                                />
                                <span className="text-xs text-gray-500">days</span>
                            </div>
                        </label>
                    ))}
                </div>
            )}
            {feeds && !valid && <p className="mt-3 text-sm text-red-500">Each stage must need more days than the one before.</p>}
            <Button className="mt-6" onClick={save} loading={saving} disabled={!valid}>
                Save
            </Button>
        </div>
    );
}
