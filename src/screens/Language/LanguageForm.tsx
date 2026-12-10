"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "react-hot-toast";
import { Loader2 } from "lucide-react";
import Select, { SingleValue, StylesConfig, FilterOptionOption } from "react-select";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { addLanguage } from "@/store/slices/LanguageSlices/addLanguageThunk";
import { resetAddLanguage } from "@/store/slices/LanguageSlices/addLanguageSlice";
import { updateLanguage } from "@/store/slices/LanguageSlices/updateLanguageThunk";
import { resetUpdateLanguage } from "@/store/slices/LanguageSlices/updateLanguageSlice";
import { LanguageItem } from "@/types/LanguageTypes/languageTypes";
import { languageOptions, LanguageOption } from "@/data/languageOptions";
import { FormRow } from "@/components/ui/kit";

interface Props {
    editItem?: LanguageItem;
}

const selectStyles: StylesConfig<LanguageOption, false> = {
    control: (base, state) => ({
        ...base,
        minHeight: 48,
        borderRadius: 12,
        borderColor: state.isFocused ? "#6A3DB0" : "#DED8E8",
        boxShadow: state.isFocused ? "0 0 0 3px rgba(106, 61, 176, 0.12)" : "none",
        "&:hover": { borderColor: state.isFocused ? "#6A3DB0" : "#C9BFDB" },
    }),
    option: (base, state) => ({
        ...base,
        backgroundColor: state.isSelected ? "#6A3DB0" : state.isFocused ? "#F3EEFB" : "white",
        color: state.isSelected ? "white" : "#221A30",
    }),
    valueContainer: (base) => ({ ...base, padding: "2px 14px" }),
    placeholder: (base) => ({ ...base, color: "#A6A0B5" }),
    menu: (base) => ({ ...base, borderRadius: 12, overflow: "hidden", border: "1px solid #E8E4EF", boxShadow: "0 12px 32px -12px rgba(34, 26, 48, 0.25)" }),
};

function filterByCountry(option: FilterOptionOption<LanguageOption>, input: string) {
    if (!input) return true;
    return option.data.country.toLowerCase().includes(input.toLowerCase());
}

function optionLabel(option: LanguageOption) {
    return (
        <div className="flex items-center gap-3">
            <span className="text-xl leading-none">{option.flag}</span>
            <span className="font-medium text-[#221A30]">{option.country}</span>
            <span className="text-sm text-[#6C6580]">
                {option.name} ({option.native_label})
            </span>
            <span className="ml-auto text-xs uppercase text-[#A39DB3]">{option.code}</span>
        </div>
    );
}

export default function LanguageForm({ editItem }: Props) {
    const dispatch = useAppDispatch();
    const router = useRouter();

    const isEdit = !!editItem;

    const { loading: addLoading, success: addSuccess } = useAppSelector((state) => state.addLanguage);
    const { loading: updateLoading, success: updateSuccess } = useAppSelector((state) => state.updateLanguage);

    const loading = isEdit ? updateLoading : addLoading;
    const success = isEdit ? updateSuccess : addSuccess;

    const [selected, setSelected] = useState<LanguageOption | null>(() => {
        if (!editItem) return null;
        return (
            languageOptions.find(
                (o) => o.code === editItem.code && o.flag === editItem.flag
            ) ??
            languageOptions.find((o) => o.code === editItem.code) ?? {
                country: editItem.name,
                countryCode: editItem.code,
                code: editItem.code,
                name: editItem.name,
                native_label: editItem.native_label,
                flag: editItem.flag ?? "",
            }
        );
    });
    const [isOriginal, setIsOriginal] = useState(editItem?.is_original ?? false);

    useEffect(() => {
        if (!success) return;
        toast.success(isEdit ? "Language updated successfully!" : "Language created successfully!");
        if (isEdit) dispatch(resetUpdateLanguage());
        else dispatch(resetAddLanguage());
        router.push("/language/all");
    }, [success, dispatch, router, isEdit]);

    const handleSubmit = async () => {
        if (!selected) { toast.error("Please select a language"); return; }

        const payload = {
            code: selected.code,
            name: selected.name,
            native_label: selected.native_label,
            flag: selected.flag || null,
            is_original: isOriginal,
        };

        try {
            if (isEdit) {
                await dispatch(updateLanguage({ id: editItem!.language_id, payload })).unwrap();
            } else {
                await dispatch(addLanguage(payload)).unwrap();
            }
        } catch (error) {
            toast.error((error as string) || "Something went wrong");
        }
    };

    return (
        <div className="et-panel max-w-3xl">

            {/* Header */}
            <div className="et-panel-head">
                <div>
                    <h2 className="et-section-title">
                        Language details
                    </h2>
                    <p className="et-section-sub">Search by country; the name, native name and code fill in from your pick.</p>
                </div>
            </div>

            {/* Body */}
            <div className="px-[22px] py-1">

                <FormRow label="Language" required help="Shown to families with its flag and native name.">
                    <Select<LanguageOption, false>
                        aria-label="Language"
                        options={languageOptions}
                        value={selected}
                        onChange={(option: SingleValue<LanguageOption>) => setSelected(option)}
                        getOptionValue={(option) => option.countryCode}
                        getOptionLabel={(option) => option.country}
                        formatOptionLabel={optionLabel}
                        filterOption={filterByCountry}
                        placeholder="Select a country"
                        isSearchable
                        styles={selectStyles}
                    />
                    {selected ? (
                        <div className="et-well mt-3 flex items-center gap-3 px-4 py-3">
                            <span className="text-[28px] leading-none" aria-hidden>{selected.flag || "—"}</span>
                            <div className="min-w-0">
                                <p className="font-semibold text-[#221A30]">{selected.name}</p>
                                <p className="text-[13px] text-[#6C6580]">{selected.native_label}</p>
                            </div>
                            <code className="ml-auto rounded-md bg-white px-2 py-1 font-mono text-[12.5px] uppercase text-[#544C66]">{selected.code}</code>
                        </div>
                    ) : null}
                </FormRow>

                <FormRow label="Original language" help="The language stories are written in before translation.">
                <label className="flex items-center gap-3 cursor-pointer w-fit pt-2.5">
                    <input
                        type="checkbox"
                        checked={isOriginal}
                        onChange={(e) => setIsOriginal(e.target.checked)}
                        className="h-5 w-5 rounded border-[#C9BFDB] accent-[#6A3DB0]"
                    />
                    <span className="text-[15px] font-medium text-[#3E3650]">Mark as original language</span>
                </label>
                </FormRow>

            </div>

            {/* Footer */}
            <div className="et-panel-foot">
                <button
                    type="button"
                    onClick={() => router.push("/language/all")}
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
                            {isEdit ? "Saving…" : "Adding…"}
                        </span>
                    ) : isEdit ? "Save changes" : "Add language"}
                </button>
            </div>
        </div>
    );
}
