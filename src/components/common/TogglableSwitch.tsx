interface TogglableSwitchProps {
    isActive: boolean;
    onToggle: () => void;
    activeLabel?: string;
    inactiveLabel?: string;
    activeClassName?: string;
    inactiveClassName?: string;
    badgeClassName?: string;
    showLabel?: boolean;
}

export default function TogglableSwitch({
    isActive,
    onToggle,
    activeLabel = "Active",
    inactiveLabel = "Inactive",
    activeClassName = "text-[#12805F] bg-[#E8F6F0]",
    inactiveClassName = "text-[#7A7389] bg-[#F3F1F7]",
    showLabel = true,
}: TogglableSwitchProps) {
    return (
        <div className="flex items-center gap-3">
            <button
                type="button"
                role="switch"
                aria-checked={isActive}
                onClick={onToggle}
                className={`relative inline-flex h-5.5 w-11 shrink-0 cursor-pointer rounded-full transition-colors ${isActive ? "bg-[#6A3DB0]" : "bg-[#DCD6E6]"
                    }`}
            >
                <span
                    className={`pointer-events-none inline-block h-4.5 w-4.5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out mt-0.5 ml-0.5 ${isActive ? "translate-x-5.5" : "translate-x-0"
                        }`}
                />
            </button>
            {showLabel && (
                <span
                    className={`px-2.5 py-0.5 rounded-full text-[12.5px] font-semibold text-center min-w-[72px] ${isActive ? activeClassName : inactiveClassName
                        }`}
                >
                    {isActive ? activeLabel : inactiveLabel}
                </span>
            )}
        </div>
    );
}
