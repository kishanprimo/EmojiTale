"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "react-hot-toast";
import { Loader2, Bell, AlertTriangle } from "lucide-react";
import { PageHeader } from "@/components/ui/kit";
import DashboardLayout from "@/layouts/DashboardLayout";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { createNotification } from "@/store/slices/NotificationSlices/addNotificationThunk";
import { resetAddNotification } from "@/store/slices/NotificationSlices/addNotificationSlice";

export default function AddNotification() {
    const dispatch = useAppDispatch();
    const router = useRouter();
    const { loading, success } = useAppSelector((state) => state.addNotification);

    const [title, setTitle] = useState("");
    const [message, setMessage] = useState("");
    const [platform, setPlatform] = useState<"ios" | "android" | "all">("all");
    const [important, setImportant] = useState(false);

    useEffect(() => {
        if (!success) return;
        toast.success("Notification broadcast initiated!");
        dispatch(resetAddNotification());
        router.push("/notifications/all");
    }, [success, dispatch, router]);

    const handleSubmit = async () => {
        if (!title.trim()) { toast.error("Please enter a title"); return; }
        if (!message.trim()) { toast.error("Please enter a message"); return; }
        try {
            await dispatch(createNotification({ title, message, platform, important })).unwrap();
        } catch (error: any) {
            toast.error(error || "Something went wrong");
        }
    };

    return (
        <DashboardLayout>
            <div className="et-page">

                <PageHeader
                    title="Send notification"
                    description="Write a push notification and send it to app users on iOS, Android or both."
                />

                <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_340px] xl:items-start">

                    {/* Form */}
                    <section className="et-panel">
                        <div className="et-panel-head">
                            <div>
                                <h2 className="et-section-title">Message</h2>
                                <p className="et-section-sub">Keep it short and friendly; parents read it on their lock screen.</p>
                            </div>
                        </div>

                        <div className="et-panel-body space-y-6">
                            {/* Title */}
                            <div>
                                <label htmlFor="notification-title" className="et-label">
                                    Title <span className="text-[#C8324A]">*</span>
                                </label>
                                <input
                                    id="notification-title"
                                    type="text"
                                    value={title}
                                    onChange={(e) => setTitle(e.target.value.trimStart())}
                                    placeholder="A new story is waiting"
                                    className="et-input"
                                />
                            </div>

                            {/* Message */}
                            <div>
                                <label htmlFor="notification-message" className="et-label">
                                    Message <span className="text-[#C8324A]">*</span>
                                </label>
                                <textarea
                                    id="notification-message"
                                    value={message}
                                    onChange={(e) => setMessage(e.target.value.trimStart())}
                                    placeholder="What should families know?"
                                    rows={6}
                                    className="et-textarea resize-none"
                                />
                            </div>

                            {/* Platform */}
                            <div>
                                <label htmlFor="notification-platform" className="et-label">
                                    Send to <span className="text-[#C8324A]">*</span>
                                </label>
                                <select
                                    id="notification-platform"
                                    value={platform}
                                    onChange={(e) => setPlatform(e.target.value as "ios" | "android" | "all")}
                                    className="et-select sm:max-w-xs"
                                >
                                    <option value="all">All</option>
                                    <option value="ios">iOS</option>
                                    <option value="android">Android</option>
                                </select>
                                <p className="et-help">All sends to every user on both platforms.</p>
                            </div>

                            {/* Important */}
                            <label className="et-well flex cursor-pointer select-none items-start gap-3 p-4">
                                <input
                                    type="checkbox"
                                    checked={important}
                                    onChange={(e) => setImportant(e.target.checked)}
                                    className="mt-0.5 h-5 w-5 shrink-0 rounded accent-[#6A3DB0]"
                                />
                                <span>
                                    <span className="block text-[14.5px] font-medium text-[#221A30]">Important announcement</span>
                                    <span className="et-help mt-0.5 block">
                                        Reaches families even if they already had a notification today or ignored recent ones.
                                        Still waits for daytime outside school hours, and never goes to anyone who turned off offers.
                                        Use rarely.
                                    </span>
                                </span>
                            </label>
                        </div>

                        <div className="et-panel-foot">
                            <button
                                type="button"
                                onClick={() => router.push("/notifications/all")}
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
                                        <Loader2 size={18} className="animate-spin" />
                                        Sending…
                                    </span>
                                ) : "Send notification"}
                            </button>
                        </div>
                    </section>

                    {/* Preview */}
                    <aside className="space-y-4">
                        <div className="et-panel p-[22px]">
                            <h2 className="et-section-title">Preview</h2>
                            <p className="et-section-sub">Roughly how it appears on a phone.</p>
                            <div className="et-well mt-4 p-4">
                                <div className="rounded-[14px] bg-white p-3.5 shadow-[0_1px_2px_rgba(34,26,48,0.08)]">
                                    <div className="flex items-center gap-2 text-[12px] text-[#8A8399]">
                                        <span className="flex h-5 w-5 items-center justify-center rounded-[6px] bg-[#6A3DB0]">
                                            <Bell size={11} className="text-white" />
                                        </span>
                                        <span className="font-medium text-[#544C66]">EmoTales</span>
                                        <span className="ml-auto">now</span>
                                    </div>
                                    <p className="mt-2 break-words text-[14px] font-semibold text-[#221A30]">
                                        {title || <span className="text-[#A6A0B5]">Notification title</span>}
                                    </p>
                                    <p className="mt-0.5 line-clamp-4 whitespace-pre-line break-words text-[13.5px] leading-snug text-[#544C66]">
                                        {message || <span className="text-[#A6A0B5]">Your message shows here.</span>}
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="flex items-start gap-3 rounded-[14px] border border-amber-200 bg-amber-50 px-4 py-3.5 text-[13.5px] leading-relaxed text-amber-900">
                            <AlertTriangle size={17} className="mt-0.5 shrink-0" />
                            <p>
                                <b className="font-semibold">This sends a live push and can&apos;t be recalled.</b> Each family gets it in their own daytime, outside school hours.
                                {important
                                    ? " Marked important: daily limits are skipped."
                                    : " Families who already had a notification today (or recently ignored a few) are skipped."}
                            </p>
                        </div>
                    </aside>

                </div>
            </div>
        </DashboardLayout>
    );
}
