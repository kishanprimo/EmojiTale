"use client";

import React, { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import DashboardLayout from "@/layouts/DashboardLayout";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { updateAdminConfig } from "@/store/slices/AdminConfigSlices/updateAdminConfigThunk";
import { resetUpdateAdminConfig } from "@/store/slices/AdminConfigSlices/updateAdminConfigSlice";
import { ArrowLeft, Save, Key } from "lucide-react";
import { FormRow, PageHeader } from "@/components/ui/kit";

interface Props {
    configKey: string;
}

export default function EditAdminConfig({ configKey }: Props) {
    const dispatch = useAppDispatch();
    const router = useRouter();
    const searchParams = useSearchParams();

    const { loading, success, error } = useAppSelector((state) => state.updateAdminConfig);

    const [value, setValue] = useState(searchParams.get("value") ?? "");

    useEffect(() => {
        if (success) {
            dispatch(resetUpdateAdminConfig());
            router.push("/admin-config/all");
        }
    }, [success, dispatch, router]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        dispatch(updateAdminConfig({ key: configKey, value }));
    };

    return (
        <DashboardLayout>
            <div className="et-page">

                <PageHeader
                    title="Edit setting"
                    description="Change the value the server uses for this key. The key itself can't be changed."
                    back={
                        <button
                            onClick={() => router.push("/admin-config/all")}
                            className="flex items-center gap-1.5 text-[13.5px] font-medium text-[#6A3DB0] transition-colors hover:text-[#552F92]"
                        >
                            <ArrowLeft size={16} />
                            Back to admin configuration
                        </button>
                    }
                />

                <div className="et-panel max-w-3xl">
                    <form onSubmit={handleSubmit}>

                        <div className="px-[22px] py-1">

                            {/* Key (read-only) */}
                            <FormRow label="Key" help="Identifies this setting. Read-only.">
                                <div className="et-well flex min-h-[44px] items-center gap-2.5 px-4 py-2.5">
                                    <Key size={15} className="shrink-0 text-[#8A8399]" />
                                    <code className="break-all font-mono text-[13.5px] font-semibold text-[#221A30]">{configKey}</code>
                                    <span className="et-chip ml-auto shrink-0">Read-only</span>
                                </div>
                            </FormRow>

                            {/* Value */}
                            <FormRow label="Value" required htmlFor="admin-config-value" help="Saved exactly as typed.">
                                <input
                                    id="admin-config-value"
                                    type="text"
                                    value={value}
                                    onChange={(e) => setValue(e.target.value)}
                                    required
                                    placeholder="Enter a value"
                                    className="et-input font-mono"
                                />

                                {/* Error */}
                                {error && (
                                    <div role="alert" className="mt-3 rounded-[12px] border border-[#F1C9D0] bg-[#FDF1F3] px-4 py-3 text-[14px] text-[#A9263C]">
                                        {error}
                                    </div>
                                )}
                            </FormRow>

                        </div>

                        {/* Actions */}
                        <div className="et-panel-foot">
                            <button
                                type="button"
                                onClick={() => router.push("/admin-config/all")}
                                className="et-btn et-btn-secondary"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={loading}
                                className="et-btn et-btn-primary"
                            >
                                <Save size={16} />
                                {loading ? "Saving…" : "Save value"}
                            </button>
                        </div>

                    </form>
                </div>
            </div>
        </DashboardLayout>
    );
}
