"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "react-hot-toast";
import { Loader2 } from "lucide-react";
import DashboardLayout from "@/layouts/DashboardLayout";
import { PageHeader } from "@/components/ui/kit";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { createReport } from "@/store/slices/ReportSlices/createReportThunk";
import { resetCreateReport } from "@/store/slices/ReportSlices/createReportSlice";

export default function AddReport() {
    const dispatch = useAppDispatch();
    const router = useRouter();
    const { loading, success } = useAppSelector((state) => state.createReport);

    const [reportText, setReportText] = useState("");

    useEffect(() => {
        if (!success) return;
        toast.success("Report created successfully!");
        dispatch(resetCreateReport());
        router.push("/reports/all");
    }, [success, dispatch, router]);

    const handleSubmit = async () => {
        if (!reportText.trim()) { toast.error("Please enter report text"); return; }
        try {
            await dispatch(createReport({ report_text: reportText.trim() })).unwrap();
        } catch (error: any) {
            toast.error(error || "Something went wrong");
        }
    };

    return (
        <DashboardLayout>
            <div className="et-page">
                <PageHeader
                    title="Add report reason"
                    description="Families pick from these reasons when they report a story in the app."
                />

                <div className="et-panel max-w-3xl">

                    <div className="et-panel-body">
                        <label htmlFor="report-text" className="et-label">
                            Reason <span className="text-[#C8324A]">*</span>
                        </label>
                        <textarea
                            id="report-text"
                            value={reportText}
                            onChange={(e) => setReportText(e.target.value.trimStart())}
                            placeholder="For example: Not suitable for children"
                            rows={6}
                            className="et-textarea resize-none"
                        />
                        <p className="et-help">Keep it short and clear; it is shown to parents as one option in a list.</p>
                    </div>

                    <div className="et-panel-foot">
                        <button
                            type="button"
                            onClick={() => router.push("/reports/all")}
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
                                    <Loader2 size={18} className="animate-spin" /> Saving…
                                </span>
                            ) : "Save reason"}
                        </button>
                    </div>
                </div>
            </div>
        </DashboardLayout>
    );
}
