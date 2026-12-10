import { Trash } from "lucide-react";

interface DeleteModalProps {
    onClose: () => void;
    onConfirm: () => void;

    title?: string;
    message?: string;
    confirmText?: string;

    loading?: boolean; // ADD
}
export default function CategoriesDeleteModal({
    onClose,
    onConfirm,

    title = "Delete this item?",
    message = "It will be removed for good. This can't be undone.",
    confirmText = "Delete",

    loading = false, // ADD
}: DeleteModalProps) {

    return (
        <div className="et-backdrop !z-[999]" role="dialog" aria-modal="true">

            <div className="et-modal max-w-[420px] overflow-hidden">

                <div className="px-7 pt-7">
                    <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FDF1F3]">
                        <Trash className="h-6 w-6 text-[#C8324A]" strokeWidth={1.8} />
                    </div>
                    <h3 className="font-[family-name:var(--font-display)] text-[19px] font-semibold text-[#221A30]">{title}</h3>
                </div>

                {/* Body */}
                <div className="px-7 pb-7 pt-2">
                    <p className="mb-6 text-[14.5px] leading-relaxed text-[#6C6580]">{message}</p>

                    <div className="flex w-full justify-end gap-2.5">
                        <button
                            onClick={onClose}
                            disabled={loading}
                            type="button"
                            className="et-btn et-btn-secondary"
                        >
                            Cancel
                        </button>
                        <button
                            onClick={onConfirm}
                            disabled={loading}
                            type="button"
                            className="et-btn et-btn-danger-solid"
                        >
                            {loading ? "Deleting…" : confirmText}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}