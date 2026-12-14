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
    activeClassName = "border-[#dcfce7] bg-[#f0fdf4] text-[#15803d]",
    inactiveClassName = "border-[var(--color-line)] bg-white text-[var(--color-muted)]",
    showLabel = true,
}: TogglableSwitchProps) {
    return (
        <div className="flex items-center gap-2 whitespace-nowrap">
            <button
                type="button"
                role="switch"
                aria-checked={isActive}
                onClick={onToggle}
                className="et-switch"
            />
            {showLabel && (
                <span
                    className={`rounded-[6px] border px-2 py-0.5 text-[12px] font-medium text-center min-w-[64px] ${isActive ? activeClassName : inactiveClassName
                        }`}
                >
                    {isActive ? activeLabel : inactiveLabel}
                </span>
            )}
        </div>
    );
}
